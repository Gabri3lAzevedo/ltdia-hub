// assets/js/guide-planner.js — Motor puro de Pomodoro Multi-Dia + Autoprevisão EWMA (v5.1.0)
// Zero dependências externas. Incorpora todos os fixes A1 (DST, splits reais, slots futuros, fallback véspera).
(function () {
  'use strict';

  const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];

  const DEFAULT_SCHEDULE_CONFIG = {
    focusMin: 50,
    shortBreakMin: 10,
    longBreakMin: 20,
    blocksBeforeLongBreak: 3,
    weeklySlots: {
      mon: [{ start: '19:00', end: '21:30' }],
      tue: [{ start: '19:00', end: '21:30' }],
      wed: [{ start: '19:00', end: '21:30' }],
      thu: [{ start: '19:00', end: '21:30' }],
      fri: [{ start: '19:00', end: '21:30' }],
      sat: [{ start: '10:00', end: '13:00' }, { start: '15:00', end: '18:00' }],
      sun: [{ start: '10:00', end: '13:00' }, { start: '15:00', end: '17:30' }],
    },
    dateOverrides: {},
  };

  function parseHHMM(hhmm) {
    const parts = String(hhmm || '00:00').split(':').map(Number);
    const h = Number.isFinite(parts[0]) ? parts[0] : 0;
    const m = Number.isFinite(parts[1]) ? parts[1] : 0;
    return h * 60 + m;
  }

  function formatHHMM(totalMin) {
    const safe = Math.max(0, Math.round(totalMin));
    const h = Math.floor(safe / 60) % 24;
    const m = safe % 60;
    return String(h).padStart(2, '0') + ':' + String(m).padStart(2, '0');
  }

  function toISODate(d) {
    return (
      d.getFullYear() +
      '-' +
      String(d.getMonth() + 1).padStart(2, '0') +
      '-' +
      String(d.getDate()).padStart(2, '0')
    );
  }

  function cloneDefaultSchedule(pomodoroDefaults) {
    const def = pomodoroDefaults || {};
    return {
      focusMin: Number(def.focusMin) || DEFAULT_SCHEDULE_CONFIG.focusMin,
      shortBreakMin: Number(def.shortBreakMin ?? def.breakMin) || DEFAULT_SCHEDULE_CONFIG.shortBreakMin,
      longBreakMin: Number(def.longBreakMin) || DEFAULT_SCHEDULE_CONFIG.longBreakMin,
      blocksBeforeLongBreak: Number(def.blocksBeforeLongBreak) || DEFAULT_SCHEDULE_CONFIG.blocksBeforeLongBreak,
      weeklySlots: JSON.parse(JSON.stringify(DEFAULT_SCHEDULE_CONFIG.weeklySlots)),
      dateOverrides: {},
    };
  }

  // 1. AUTOPREVISÃO ADAPTATIVA (EWMA alpha=0.45 + Damping Bayesiano priorWeight=2.0 por categoria)
  function computePaceModel(steps, telemetry) {
    const byCat = {};
    const allRatios = [];

    const completedEntries = Object.values(telemetry || {})
      .filter(function (t) {
        return t && Number(t.actualSec) >= 120 && Number(t.estMin) > 0;
      })
      .sort(function (a, b) {
        return (Number(a.completedAt) || 0) - (Number(b.completedAt) || 0);
      });

    completedEntries.forEach(function (t) {
      const rawRatio = (Number(t.actualSec) / 60) / Number(t.estMin);
      const ratio = Math.max(0.45, Math.min(2.4, rawRatio));
      allRatios.push(ratio);
      const cat = t.cat || 'geral';
      if (!byCat[cat]) byCat[cat] = [];
      byCat[cat].push(ratio);
    });

    function dampedEwma(arr, priorMean, priorWeight) {
      if (!arr || !arr.length) return priorMean;
      let ewma = arr[0];
      for (let i = 1; i < arr.length; i++) {
        ewma = 0.45 * arr[i] + 0.55 * ewma;
      }
      const n = arr.length;
      return (priorWeight * priorMean + n * ewma) / (priorWeight + n);
    }

    const globalFactor = dampedEwma(allRatios, 1.0, 2.0);
    const catFactors = {};
    Object.keys(byCat).forEach(function (cat) {
      catFactors[cat] = dampedEwma(byCat[cat], globalFactor, 2.0);
    });

    return {
      samples: allRatios.length,
      globalFactor: Number(globalFactor.toFixed(2)),
      catFactors: catFactors,
      predictStepMinutes: function (step) {
        const base = Number(step && step.estMinutes) || 25;
        const cat = (step && step.cat) || 'geral';
        const factor = catFactors[cat] || globalFactor;
        return Math.max(10, Math.round(base * factor));
      },
    };
  }

  // 2. EXPANSÃO DE BLOCOS POMODORO (imune a DST, ignora horas passadas hoje)
  function expandDailyBlocks(scheduleConfig, startDate, examDateStr, pomodoroDefaults) {
    const baseCfg = cloneDefaultSchedule(pomodoroDefaults);
    const cfg = Object.assign({}, baseCfg, scheduleConfig || {});
    if (!cfg.weeklySlots || typeof cfg.weeklySlots !== 'object') {
      cfg.weeklySlots = baseCfg.weeklySlots;
    }
    if (!cfg.dateOverrides || typeof cfg.dateOverrides !== 'object') {
      cfg.dateOverrides = {};
    }

    const focusMin = Math.max(15, Number(cfg.focusMin) || 50);
    const shortBreak = Math.max(0, Number(cfg.shortBreakMin ?? cfg.breakMin) || 10);
    const longBreak = Math.max(shortBreak, Number(cfg.longBreakMin) || 20);
    const everyLong = Math.max(1, Number(cfg.blocksBeforeLongBreak) || 3);

    const cleanExam = String(examDateStr || '').split('T')[0];
    const parts = cleanExam.split('-').map(Number);
    const ey = parts[0], em = parts[1], ed = parts[2];
    if (!ey || !em || !ed) return [];

    const start = startDate instanceof Date ? startDate : new Date();
    const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    // Imune a DST: aritmética de calendário local (nunca - 86400000)
    const lastStudyDay = new Date(ey, em - 1, ed - 1);
    const lastStudyIso = toISODate(lastStudyDay);
    const todayIso = toISODate(start);
    const nowMin = start.getHours() * 60 + start.getMinutes();

    const blocks = [];
    while (cur <= lastStudyDay) {
      const iso = toISODate(cur);
      const isVespera = iso === lastStudyIso;
      const dayKey = DAY_KEYS[cur.getDay()];
      const windows = Array.isArray(cfg.dateOverrides[iso])
        ? cfg.dateOverrides[iso]
        : (Array.isArray(cfg.weeklySlots[dayKey]) ? cfg.weeklySlots[dayKey] : []);

      let dayBlockIdx = 0;
      windows.forEach(function (win) {
        if (!win || !win.start || !win.end) return;
        let t = parseHHMM(win.start);
        const end = parseHHMM(win.end);
        while (t + focusMin <= end) {
          if (iso === todayIso && t < nowMin) {
            dayBlockIdx += 1;
            const skippedBrk = (dayBlockIdx % everyLong === 0) ? longBreak : shortBreak;
            t += focusMin + skippedBrk;
            continue;
          }
          dayBlockIdx += 1;
          blocks.push({
            id: iso + '_b' + dayBlockIdx,
            date: iso,
            isVespera: isVespera || win.mode === 'review_only',
            startMin: t,
            endMin: t + focusMin,
            startLabel: formatHHMM(t),
            endLabel: formatHHMM(t + focusMin),
            capacityMin: focusMin,
            remainingMin: focusMin,
            assigned: [],
          });
          const brk = (dayBlockIdx % everyLong === 0) ? longBreak : shortBreak;
          t += focusMin + brk;
        }
      });
      cur.setDate(cur.getDate() + 1);
    }
    return blocks;
  }

  // 3. EMPACOTAMENTO PEDAGÓGICO (1–3 passos/bloco, respeita splittable:false, Parte X/Y real em pós-passagem)
  function buildStudyPlan(guide, state, nowDate) {
    const now = nowDate instanceof Date ? nowDate : new Date();
    const st = state || {};
    const pDefaults = (guide && guide.pomodoroDefaults) || {};
    const maxStepsPerBlock = Math.max(1, Number(pDefaults.maxStepsPerBlock) || 3);
    const steps = Array.isArray(guide && guide.steps) ? guide.steps : [];

    const pace = computePaceModel(steps, st.stepTelemetry);
    const doneMap = st.doneSteps || {};
    const pendingSteps = steps.filter(function (s) {
      return s && !doneMap[String(s.id)];
    });

    const mainSteps = pendingSteps.filter(function (s) { return !s.isVespera; });
    const vesperaSteps = pendingSteps.filter(function (s) { return Boolean(s.isVespera); });

    const allBlocks = expandDailyBlocks(st.scheduleConfig, now, guide && guide.examDate, pDefaults);
    const mainBlocks = allBlocks.filter(function (b) { return !b.isVespera; });
    const vesperaBlocks = allBlocks.filter(function (b) { return b.isVespera; });

    const unscheduled = [];

    function placeSteps(stepList, targetBlocks) {
      let bIdx = 0;
      stepList.forEach(function (step) {
        let minsLeft = pace.predictStepMinutes(step);
        const canSplitStep = step.splittable !== false;
        while (minsLeft > 0) {
          while (bIdx < targetBlocks.length) {
            const blk = targetBlocks[bIdx];
            const fitsWhole = minsLeft <= blk.remainingMin;
            const canStartSplit =
              canSplitStep &&
              (minsLeft > blk.capacityMin || (minsLeft > blk.remainingMin && blk.remainingMin >= 25)) &&
              blk.remainingMin >= 25;
            if (blk.assigned.length < maxStepsPerBlock && (fitsWhole || canStartSplit)) break;
            bIdx += 1;
          }
          if (bIdx >= targetBlocks.length) {
            unscheduled.push({ stepId: step.id, title: step.title, missingMin: minsLeft });
            break;
          }
          const blk = targetBlocks[bIdx];
          const alloc = Math.min(minsLeft, blk.remainingMin);
          blk.assigned.push({
            stepId: step.id,
            phase: step.phase,
            cat: step.cat,
            title: step.title,
            allocatedMin: alloc,
            partLabel: null,
          });
          blk.remainingMin -= alloc;
          minsLeft -= alloc;
          if (blk.remainingMin < 10 || blk.assigned.length >= maxStepsPerBlock) {
            bIdx += 1;
          }
        }
      });
    }

    const effectiveMainBlocks = mainBlocks.length > 0 ? mainBlocks : vesperaBlocks;
    placeSteps(mainSteps, effectiveMainBlocks);
    placeSteps(vesperaSteps, vesperaBlocks.length > 0 ? vesperaBlocks : mainBlocks.slice(-1));

    const partTotals = {};
    allBlocks.forEach(function (blk) {
      blk.assigned.forEach(function (a) {
        const key = String(a.stepId);
        partTotals[key] = (partTotals[key] || 0) + 1;
      });
    });
    const partSeen = {};
    allBlocks.forEach(function (blk) {
      blk.assigned.forEach(function (a) {
        const key = String(a.stepId);
        if (partTotals[key] > 1) {
          partSeen[key] = (partSeen[key] || 0) + 1;
          a.partLabel = 'Parte ' + partSeen[key] + '/' + partTotals[key];
        }
      });
    });

    const totalRemainingMin = pendingSteps.reduce(function (acc, s) {
      return acc + pace.predictStepMinutes(s);
    }, 0);
    const totalAvailableMin = allBlocks.reduce(function (acc, b) {
      return acc + b.capacityMin;
    }, 0);
    const lastUsedBlock = allBlocks.slice().reverse().find(function (b) {
      return b.assigned.length > 0;
    });

    return {
      pace: pace,
      totalRemainingMin: totalRemainingMin,
      totalAvailableMin: totalAvailableMin,
      deficitMin: Math.max(0, totalRemainingMin - totalAvailableMin),
      estimatedFinishDate: lastUsedBlock ? lastUsedBlock.date : null,
      blocks: allBlocks,
      unscheduled: unscheduled,
    };
  }

  window.GuidePlanner = {
    DEFAULT_SCHEDULE_CONFIG: DEFAULT_SCHEDULE_CONFIG,
    cloneDefaultSchedule: cloneDefaultSchedule,
    computePaceModel: computePaceModel,
    expandDailyBlocks: expandDailyBlocks,
    buildStudyPlan: buildStudyPlan,
    formatHHMM: formatHHMM,
    toISODate: toISODate,
  };
})();
