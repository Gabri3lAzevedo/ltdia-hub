// assets/js/guide-planner.js — Motor Ultimate Guia v2 (Blocos inteiros 50-10 + Sobras + EWMA)
// Zero dependências externas. Imune a DST (Europe/Lisbon).
(function () {
  'use strict';

  const DAY_KEYS = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
  const DEFAULT_QUICK_REVIEWS = [
    'Reler o resumo completo da fase atual em modo claro',
    'Rever os itens pendentes na Folha de Erros',
    'Reler o Resumo-Chave / Fórmulas-Chave de memória',
    'Refazer 5–10 perguntas rápidas dos quizzes onde erraste mais',
  ];

  const DEFAULT_SCHEDULE_CONFIG = {
    focusMin: 50,
    shortBreakMin: 10,
    longBreakMin: 20,
    blocksBeforeLongBreak: 3,
    weeklySlots: {
      mon: [{ start: '19:00', end: '21:00' }],
      tue: [{ start: '19:00', end: '21:00' }],
      wed: [{ start: '19:00', end: '21:00' }],
      thu: [{ start: '19:00', end: '21:00' }],
      fri: [{ start: '19:00', end: '21:00' }],
      sat: [{ start: '10:00', end: '13:00' }, { start: '15:00', end: '18:00' }],
      sun: [{ start: '10:00', end: '13:00' }, { start: '15:00', end: '17:00' }],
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

  function listStudyDates(startDate, examDateStr) {
    const cleanExam = String(examDateStr || '').split('T')[0];
    const parts = cleanExam.split('-').map(Number);
    const ey = parts[0], em = parts[1], ed = parts[2];
    if (!ey || !em || !ed) return [];

    const start = startDate instanceof Date ? startDate : new Date();
    const cur = new Date(start.getFullYear(), start.getMonth(), start.getDate());
    const lastStudyDay = new Date(ey, em - 1, ed - 1);
    const lastIso = toISODate(lastStudyDay);
    const out = [];

    if (cur > lastStudyDay) {
      for (let i = 0; i < 5; i++) {
        const d = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i);
        out.push({
          iso: toISODate(d),
          dayKey: DAY_KEYS[d.getDay()],
          dateObj: d,
          isVespera: i === 4,
          isSyntheticHorizon: true,
        });
      }
      return out;
    }

    while (cur <= lastStudyDay) {
      const iso = toISODate(cur);
      out.push({
        iso: iso,
        dayKey: DAY_KEYS[cur.getDay()],
        dateObj: new Date(cur.getFullYear(), cur.getMonth(), cur.getDate()),
        isVespera: iso === lastIso,
        isSyntheticHorizon: false,
      });
      cur.setDate(cur.getDate() + 1);
    }
    return out;
  }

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
      const ratio = Math.max(0.5, Math.min(2.2, rawRatio));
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
        const base = Number(step && step.estMinutes) || 35;
        const cat = (step && step.cat) || 'geral';
        const factor = catFactors[cat] || globalFactor;
        return Math.max(10, Math.round(base * factor));
      },
    };
  }

  function expandDailySchedule(scheduleConfig, startDate, examDateStr, pomodoroDefaults, quickReviews) {
    const baseCfg = cloneDefaultSchedule(pomodoroDefaults);
    const cfg = Object.assign({}, baseCfg, scheduleConfig || {});
    if (!cfg.weeklySlots || typeof cfg.weeklySlots !== 'object') cfg.weeklySlots = baseCfg.weeklySlots;
    if (!cfg.dateOverrides || typeof cfg.dateOverrides !== 'object') cfg.dateOverrides = {};

    const focusMin = Math.max(20, Number(cfg.focusMin) || 50);
    const shortBreak = Math.max(0, Number(cfg.shortBreakMin ?? cfg.breakMin) || 10);
    const longBreak = Math.max(shortBreak, Number(cfg.longBreakMin) || 20);
    const everyLong = Math.max(1, Number(cfg.blocksBeforeLongBreak) || 3);

    const start = startDate instanceof Date ? startDate : new Date();
    const todayIso = toISODate(start);
    const nowMin = start.getHours() * 60 + start.getMinutes();

    const suggestions = Array.isArray(quickReviews) && quickReviews.length ? quickReviews : DEFAULT_QUICK_REVIEWS;
    let suggestionCursor = 0;

    const days = listStudyDates(start, examDateStr);
    const blocks = [];
    const leftovers = [];

    days.forEach(function (dayInfo) {
      const iso = dayInfo.iso;
      const ov = cfg.dateOverrides[iso];

      if (ov && !Array.isArray(ov) && ov.mode === 'count') {
        const count = Math.max(0, Math.min(10, Math.round(Number(ov.blocks) || 0)));
        for (let b = 1; b <= count; b++) {
          blocks.push({
            id: iso + '_c' + b,
            date: iso,
            isVespera: dayInfo.isVespera,
            isFlexible: true,
            startMin: null,
            endMin: null,
            startLabel: 'Bloco ' + b,
            endLabel: focusMin + 'm + ' + (b % everyLong === 0 ? longBreak : shortBreak) + 'm',
            capacityMin: focusMin,
            remainingMin: focusMin,
            assigned: [],
          });
        }
        return;
      }

      const windows = Array.isArray(ov)
        ? ov
        : (ov && Array.isArray(ov.windows) ? ov.windows : (Array.isArray(cfg.weeklySlots[dayInfo.dayKey]) ? cfg.weeklySlots[dayInfo.dayKey] : []));

      let dayBlockIdx = 0;
      windows.forEach(function (win) {
        if (!win || !win.start || !win.end) return;
        let t = parseHHMM(win.start);
        const end = parseHHMM(win.end);
        if (end <= t) return;

        let createdInWindow = 0;
        let lastBlockEndWithBreak = t;

        while (t + focusMin <= end) {
          if (iso === todayIso && t < nowMin) {
            dayBlockIdx += 1;
            const skipBrk = (dayBlockIdx % everyLong === 0) ? longBreak : shortBreak;
            t += focusMin + skipBrk;
            continue;
          }
          dayBlockIdx += 1;
          createdInWindow += 1;
          const brk = (dayBlockIdx % everyLong === 0) ? longBreak : shortBreak;
          blocks.push({
            id: iso + '_b' + dayBlockIdx,
            date: iso,
            isVespera: dayInfo.isVespera || win.mode === 'review_only',
            isFlexible: false,
            startMin: t,
            endMin: t + focusMin,
            startLabel: formatHHMM(t),
            endLabel: formatHHMM(t + focusMin),
            breakMin: brk,
            capacityMin: focusMin,
            remainingMin: focusMin,
            assigned: [],
          });
          lastBlockEndWithBreak = Math.min(end, t + focusMin + brk);
          t += focusMin + brk;
        }

        const leftoverStart = createdInWindow > 0 ? lastBlockEndWithBreak : (iso === todayIso ? Math.max(t, nowMin) : t);
        const residualMin = end - leftoverStart;
        if (residualMin >= 15 && residualMin < focusMin) {
          leftovers.push({
            date: iso,
            startLabel: formatHHMM(leftoverStart),
            endLabel: formatHHMM(end),
            minutes: residualMin,
            suggestion: suggestions[suggestionCursor % suggestions.length],
          });
          suggestionCursor += 1;
        }
      });
    });

    return { days: days, blocks: blocks, leftovers: leftovers };
  }

  function expandDailyBlocks(scheduleConfig, startDate, examDateStr, pomodoroDefaults) {
    return expandDailySchedule(scheduleConfig, startDate, examDateStr, pomodoroDefaults, null).blocks;
  }

  function buildStudyPlan(guide, state, nowDate) {
    const now = nowDate instanceof Date ? nowDate : new Date();
    const st = state || {};
    const pDefaults = (guide && guide.pomodoroDefaults) || {};
    const maxStepsPerBlock = Math.max(1, Number(pDefaults.maxStepsPerBlock) || 2);
    const steps = Array.isArray(guide && guide.steps) ? guide.steps : [];

    const pace = computePaceModel(steps, st.stepTelemetry);
    const doneMap = st.doneSteps || {};
    const pendingSteps = steps.filter(function (s) {
      return s && !doneMap[String(s.id)];
    });

    const mainSteps = pendingSteps.filter(function (s) { return !s.isVespera; });
    const vesperaSteps = pendingSteps.filter(function (s) { return Boolean(s.isVespera); });

    const expanded = expandDailySchedule(
      st.scheduleConfig,
      now,
      guide && guide.examDate,
      pDefaults,
      guide && guide.quickReviews
    );
    const allBlocks = expanded.blocks;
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
            shortLabel: step.shortLabel || step.title,
            allocatedMin: alloc,
            partLabel: null,
          });
          blk.remainingMin -= alloc;
          minsLeft -= alloc;
          if (blk.remainingMin < 15 || blk.assigned.length >= maxStepsPerBlock) {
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
    const focusMin = Math.max(20, Number((st.scheduleConfig && st.scheduleConfig.focusMin) || pDefaults.focusMin) || 50);
    const deficitMin = unscheduled.reduce(function (acc, u) { return acc + u.missingMin; }, 0);
    const deficitBlocks = deficitMin > 0 ? Math.ceil(deficitMin / focusMin) : 0;
    const lastUsedBlock = allBlocks.slice().reverse().find(function (b) {
      return b.assigned.length > 0;
    });

    return {
      pace: pace,
      days: expanded.days,
      blocks: allBlocks,
      leftovers: expanded.leftovers,
      unscheduled: unscheduled,
      totalRemainingMin: totalRemainingMin,
      totalAvailableMin: totalAvailableMin,
      deficitMin: deficitMin,
      deficitBlocks: deficitBlocks,
      estimatedFinishDate: lastUsedBlock ? lastUsedBlock.date : null,
    };
  }

  function addExtraBlocksToDate(scheduleConfig, isoDate, deltaBlocks, currentDayBlocks) {
    const cfg = scheduleConfig || cloneDefaultSchedule();
    if (!cfg.dateOverrides) cfg.dateOverrides = {};
    const targetCount = Math.max(1, (Number(currentDayBlocks) || 0) + Math.max(1, Number(deltaBlocks) || 1));
    cfg.dateOverrides[isoDate] = { mode: 'count', blocks: Math.min(8, targetCount) };
    return cfg;
  }

  function spreadExtraBlocksAcrossDays(scheduleConfig, daysList, blocksByDate, neededBlocks, excludeIso) {
    const cfg = scheduleConfig || cloneDefaultSchedule();
    if (!cfg.dateOverrides) cfg.dateOverrides = {};
    const eligible = (daysList || []).filter(function (d) {
      return d && d.iso !== excludeIso && !d.isVespera;
    });
    const targets = eligible.length ? eligible : (daysList || []).filter(function (d) { return d && d.iso !== excludeIso; });
    if (!targets.length || neededBlocks <= 0) return cfg;

    const counts = {};
    targets.forEach(function (d) {
      counts[d.iso] = Number(blocksByDate[d.iso] || 0);
    });
    for (let i = 0; i < neededBlocks; i++) {
      targets.sort(function (a, b) {
        return (counts[a.iso] - counts[b.iso]) || a.iso.localeCompare(b.iso);
      });
      const pick = targets[0].iso;
      counts[pick] += 1;
      cfg.dateOverrides[pick] = { mode: 'count', blocks: Math.min(8, counts[pick]) };
    }
    return cfg;
  }

  window.GuidePlanner = {
    DEFAULT_SCHEDULE_CONFIG: DEFAULT_SCHEDULE_CONFIG,
    DEFAULT_QUICK_REVIEWS: DEFAULT_QUICK_REVIEWS,
    cloneDefaultSchedule: cloneDefaultSchedule,
    listStudyDates: listStudyDates,
    computePaceModel: computePaceModel,
    expandDailySchedule: expandDailySchedule,
    expandDailyBlocks: expandDailyBlocks,
    buildStudyPlan: buildStudyPlan,
    addExtraBlocksToDate: addExtraBlocksToDate,
    spreadExtraBlocksAcrossDays: spreadExtraBlocksAcrossDays,
    formatHHMM: formatHHMM,
    toISODate: toISODate,
  };
})();
