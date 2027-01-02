// assets/js/focus-audio.js — Sintetizador Web Audio API v5.9.4-cs24 (Melódico, 1 Convolver Global, Max 16 Oscs · 0 KB)
(function () {
  'use strict';

  const EPS = 0.0001;
  const MIN_ATTACK = 0.004;
  const MIN_RELEASE = 0.014;
  const DUCK_FACTOR = 0.14;
  const MAKEUP_GAIN = 0.95;
  const COMPRESSOR_PARAMS = { threshold: -10, knee: 10, ratio: 6, attack: 0.004, release: 0.14 };

  const BELLS = [
    { id: 'soft', label: 'Sino Suave', desc: 'Tom puro 528 Hz (padrão)', unlock: 'free' },
    { id: 'piano', label: 'Acorde Piano', desc: 'Arpejo caloroso de piano elétrico (Dó Maj7)', unlock: 'm25_or_top3' },
    { id: 'zen', label: 'Acorde Zen', desc: 'Tríade calma de 3 notas em fade suave', unlock: 'm55_or_top2' },
    { id: 'classic', label: 'Campainha Clássica', desc: 'Toque duplo brilhante estilo biblioteca', unlock: 'm105_or_top1' },
  ];

  const AMBIENTS = [
    { id: 'off', label: 'Sem som ambiente', desc: 'Silêncio total durante o foco', unlock: 'free' },
    { id: 'rain', label: 'Chuva em Sintra', desc: 'Ruído rosa filtrado de chuva constante', unlock: 'm15_or_top3' },
    { id: 'ocean', label: 'Ondas em Sintra (Praia Grande)', desc: 'Ondulação lenta do Atlântico com espuma suave', unlock: 'm15_or_top3' },
    { id: 'cp_train', label: 'Comboio da CP (Lo-Fi)', desc: 'Ritmo grave suave de carruagem na Linha de Sintra', unlock: 'm25_or_top3' },
    { id: 'cafe', label: 'Café Ambiente', desc: 'Ruído castanho quente e acolhedor', unlock: 'm40_or_top3' },
    { id: 'binaural14', label: 'Binaural 14 Hz (Foco)', desc: 'Ondas Beta suaves (usar auscultadores)', unlock: 'm40_or_top3' },
    { id: 'fireplace', label: 'Lareira / Fogueira', desc: 'Calor grave contínuo com estalos subtis de lenha', unlock: 'm55_or_top2' },
    { id: 'binaural40', label: 'Binaural 40 Hz (Gamma)', desc: 'Concentração profunda (auscultadores)', unlock: 'm67_or_top2' },
  ];

  let ctx = null;
  let activeAmbient = null;
  let currentAmbientId = 'off';
  let currentVolume = 0.35;
  let ambientDucked = false;

  // Bus global ÚNICO por AudioContext: 1 único ConvolverNode + buffers cacheados + Compressor + Limiter
  let cutsceneBus = null;
  let cutsceneSessionToken = 0;
  let activeCutsceneSession = null;

  const noiseBufferCache = Object.create(null);
  const reverbIrCache = Object.create(null);
  let glitchCurveCache = null;
  let softClipCurveCache = null;
  let warmSatCurveCache = null;

  function getGlitchCurve() {
    if (glitchCurveCache || typeof Float32Array === 'undefined') return glitchCurveCache;
    const c = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      const x = (i * 2) / 255 - 1;
      c[i] = Math.max(-1, Math.min(1, (Math.round(x * 4) / 4) * 1.35));
    }
    return (glitchCurveCache = c);
  }

  function getWarmSatCurve() {
    if (warmSatCurveCache || typeof Float32Array === 'undefined') return warmSatCurveCache;
    const c = new Float32Array(256);
    for (let i = 0; i < 256; i++) {
      c[i] = Math.tanh(((i * 2) / 255 - 1) * 2.25) * 0.92;
    }
    return (warmSatCurveCache = c);
  }

  function getSoftClipCurve() {
    if (softClipCurveCache || typeof Float32Array === 'undefined') return softClipCurveCache;
    const c = new Float32Array(1024);
    const knee = 0.82, ceil = 0.985;
    for (let i = 0; i < 1024; i++) {
      const x = (i * 2) / 1023 - 1;
      const ax = Math.abs(x);
      c[i] = ax <= knee ? x : (x < 0 ? -1 : 1) * Math.min(ceil, knee + (ceil - knee) * Math.tanh(((ax - knee) / (1 - knee)) * 1.25));
    }
    return (softClipCurveCache = c);
  }

  function getCtx(skipResume) {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (!skipResume && ctx.state === 'suspended' && typeof ctx.resume === 'function') {
      ctx.resume().catch(function () {});
    }
    return ctx;
  }

  function createNoiseBuffer(ac, type) {
    const sr = Math.max(8000, Math.round(ac.sampleRate || 44100));
    const len = sr * 4;
    const buf = ac.createBuffer(1, len, sr);
    const d = buf.getChannelData(0);
    if (type === 'white') {
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * 0.44;
    } else if (type === 'brown') {
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last + 0.02 * (Math.random() * 2 - 1)) / 1.02;
        d[i] = Math.max(-1, Math.min(1, last * 3.2));
      }
    } else if (type === 'fire') {
      let last = 0;
      for (let i = 0; i < len; i++) {
        last = (last + 0.018 * (Math.random() * 2 - 1)) / 1.018;
        let s = last * 3.0;
        if (Math.random() < 0.00045) s += (Math.random() * 2 - 1) * 0.72;
        d[i] = Math.max(-1, Math.min(1, s));
      }
    } else {
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < len; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        d[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.048));
        b6 = w * 0.115926;
      }
    }
    return buf;
  }

  function getNoiseBuffer(ac, type) {
    const t = (type === 'white' || type === 'brown' || type === 'fire') ? type : 'pink';
    const sr = Math.max(8000, Math.round(ac.sampleRate || 44100));
    if (!noiseBufferCache[sr]) noiseBufferCache[sr] = Object.create(null);
    if (!noiseBufferCache[sr][t]) noiseBufferCache[sr][t] = createNoiseBuffer(ac, t);
    return noiseBufferCache[sr][t];
  }

  function getReverbImpulse(ac) {
    const sr = Math.max(8000, Math.round(ac.sampleRate || 44100));
    if (reverbIrCache[sr]) return reverbIrCache[sr];
    const len = Math.floor(sr * 2.4);
    const buf = ac.createBuffer(2, len, sr);
    const er = [11, 19, 29, 41, 56];
    for (let ch = 0; ch < 2; ch++) {
      const d = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < len; i++) {
        const u = i / len;
        const env = (i < sr * 0.008 ? i / (sr * 0.008) : 1) * Math.pow(1 - u, 2.8);
        lp += (0.22 + (1 - u) * 0.54) * ((Math.random() * 2 - 1) - lp);
        d[i] = lp * env * 0.55;
      }
      for (let r = 0; r < er.length; r++) {
        const off = Math.floor(((er[r] + (ch ? 4 : 0)) / 1000) * sr);
        if (off < len) d[off] += (0.3 - r * 0.04) * (r % 2 ? -0.75 : 1);
      }
    }
    return (reverbIrCache[sr] = buf);
  }

  // Bus global: 1 único globalConvolver -> globalReverbGain -> globalCompressor -> globalMakeup -> globalLimiter -> destination
  function ensureCutsceneBus(ac) {
    if (cutsceneBus && cutsceneBus.ctx === ac) return cutsceneBus;
    const compressor = ac.createDynamicsCompressor();
    if (compressor.threshold) compressor.threshold.value = COMPRESSOR_PARAMS.threshold;
    if (compressor.knee) compressor.knee.value = COMPRESSOR_PARAMS.knee;
    if (compressor.ratio) compressor.ratio.value = COMPRESSOR_PARAMS.ratio;
    if (compressor.attack) compressor.attack.value = COMPRESSOR_PARAMS.attack;
    if (compressor.release) compressor.release.value = COMPRESSOR_PARAMS.release;

    const makeup = ac.createGain();
    makeup.gain.value = MAKEUP_GAIN;
    compressor.connect(makeup);

    let out = makeup;
    if (typeof ac.createWaveShaper === 'function') {
      const limiter = ac.createWaveShaper();
      const curve = getSoftClipCurve();
      if (curve) limiter.curve = curve;
      limiter.oversample = '2x';
      makeup.connect(limiter);
      out = limiter;
    }
    out.connect(ac.destination);

    let convolver = null;
    let reverbGain = null;
    if (typeof ac.createConvolver === 'function') {
      convolver = ac.createConvolver();
      convolver.buffer = getReverbImpulse(ac);
      reverbGain = ac.createGain();
      reverbGain.gain.value = EPS;
      convolver.connect(reverbGain);
      reverbGain.connect(compressor);
    }

    cutsceneBus = {
      ctx: ac,
      compressor: compressor,
      makeup: makeup,
      output: out,
      convolver: convolver,
      reverbGain: reverbGain,
    };
    return cutsceneBus;
  }

  function applyAmbientGain(immediate) {
    if (!activeAmbient || !activeAmbient.master || !ctx) return;
    const target = Math.max(EPS, currentVolume * 0.45 * (ambientDucked ? DUCK_FACTOR : 1));
    const gp = activeAmbient.master.gain;
    const now = ctx.currentTime;
    try {
      if (typeof gp.cancelScheduledValues === 'function') gp.cancelScheduledValues(now);
      if (immediate) {
        if (typeof gp.setValueAtTime === 'function') gp.setValueAtTime(target, now);
        else gp.value = target;
      } else {
        const tc = ambientDucked ? 0.06 : 0.22;
        if (typeof gp.setTargetAtTime === 'function') gp.setTargetAtTime(target, now, tc);
        else { gp.setValueAtTime(Math.max(EPS, gp.value || EPS), now); gp.linearRampToValueAtTime(target, now + tc); }
      }
    } catch (e) {}
  }

  function duckAmbient(active) {
    const next = Boolean(active);
    if (ambientDucked === next) return;
    ambientDucked = next;
    applyAmbientGain(false);
  }

  function teardownSession(session, fadeSec) {
    if (!session || session.stopped) return;
    session.stopped = true;
    for (let i = 0; i < session.timers.length; i++) {
      try { clearTimeout(session.timers[i]); } catch (e) {}
    }
    session.timers.length = 0;

    const ac = session.ctx;
    const now = ac ? (ac.currentTime || 0) : 0;
    const fade = Math.max(0.02, Math.min(0.032, fadeSec || 0.025));

    // Fecha globalReverbGain em 25ms (corta imediatamente qualquer cauda do Convolver único)
    if (cutsceneBus && cutsceneBus.ctx === ac && cutsceneBus.reverbGain) {
      try {
        const rg = cutsceneBus.reverbGain.gain;
        const rCur = Number.isFinite(rg.value) ? Math.max(EPS, rg.value) : 0.3;
        if (typeof rg.cancelScheduledValues === 'function') rg.cancelScheduledValues(now);
        rg.setValueAtTime(rCur, now);
        rg.linearRampToValueAtTime(EPS, now + fade);
      } catch (e) {}
    }

    for (let i = 0; i < session.feedbackGains.length; i++) {
      try {
        const fg = session.feedbackGains[i].gain;
        if (typeof fg.cancelScheduledValues === 'function') fg.cancelScheduledValues(now);
        fg.setValueAtTime(EPS, now);
      } catch (e) {}
    }
    session.feedbackGains.length = 0;

    if (session.masterGain && session.masterGain.gain) {
      try {
        const gp = session.masterGain.gain;
        const cur = Number.isFinite(gp.value) ? Math.max(EPS, gp.value) : 1.0;
        if (typeof gp.cancelScheduledValues === 'function') gp.cancelScheduledValues(now);
        gp.setValueAtTime(cur, now);
        gp.linearRampToValueAtTime(EPS, now + fade);
      } catch (e) {}
    }

    const stopAt = now + fade + 0.004;
    const sources = session.sources;
    session.sources = [];
    for (let i = 0; i < sources.length; i++) {
      try { if (typeof sources[i].stop === 'function') sources[i].stop(stopAt); } catch (e) {}
    }

    const nodes = session.nodes;
    session.nodes = [];
    const disconnectAll = function () {
      for (let i = 0; i < nodes.length; i++) {
        try { if (typeof nodes[i].disconnect === 'function') nodes[i].disconnect(); } catch (e) {}
      }
      if (session.masterGain) try { session.masterGain.disconnect(); } catch (e) {}
      session.masterGain = null;
      session.ctx = null;
    };
    if (fadeSec === 0) disconnectAll();
    else session.cleanupTimer = setTimeout(disconnectAll, 65);
  }

  function stopCutsceneAudioInternal(restoreDuck) {
    cutsceneSessionToken += 1;
    const prev = activeCutsceneSession;
    activeCutsceneSession = null;
    if (prev) teardownSession(prev, 0.025);
    if (restoreDuck) duckAmbient(false);
  }

  function stopCutsceneAudio() {
    stopCutsceneAudioInternal(true);
  }

  function createStereoDelay(ac, session, outBus, wetAmt, fbAmt) {
    if (typeof ac.createDelay !== 'function') return null;
    const input = ac.createGain();
    input.gain.value = 1.0;
    const wet = ac.createGain();
    wet.gain.value = wetAmt || 0.24;
    wet.connect(outBus);

    const dL = ac.createDelay(1.0);
    const dR = ac.createDelay(1.0);
    if (dL.delayTime) dL.delayTime.value = 0.21;
    if (dR.delayTime) dR.delayTime.value = 0.31;

    const flt = ac.createBiquadFilter();
    flt.type = 'lowpass';
    flt.frequency.value = 2500;

    const fbL = ac.createGain();
    const fbR = ac.createGain();
    fbL.gain.value = fbAmt || 0.28;
    fbR.gain.value = fbAmt || 0.28;

    input.connect(dL);
    dL.connect(fbL);
    fbL.connect(dR);
    dR.connect(flt);
    flt.connect(fbR);
    fbR.connect(dL);
    if (typeof ac.createChannelMerger === 'function') {
      const m = ac.createChannelMerger(2);
      dL.connect(m, 0, 0);
      flt.connect(m, 0, 1);
      m.connect(wet);
      session.nodes.push(m);
    } else {
      dL.connect(wet);
      flt.connect(wet);
    }
    session.feedbackGains.push(fbL, fbR);
    session.nodes.push(input, wet, dL, dR, flt, fbL, fbR);
    return input;
  }

  function createCutsceneSession(ac, token, endAtMs, fx) {
    const bus = ensureCutsceneBus(ac);
    const oFx = fx || {};
    const now = ac.currentTime;
    const sessionGain = ac.createGain();
    sessionGain.gain.setValueAtTime(1.0, now);
    sessionGain.connect(bus.compressor);

    // Gating único do globalReverbGain: fecha a 0.0001 em silenceStart e reabre limpo no flashAt!
    const wetAmt = Number.isFinite(oFx.reverbWet) ? oFx.reverbWet : 0.34;
    if (bus.reverbGain) {
      const rg = bus.reverbGain.gain;
      if (typeof rg.cancelScheduledValues === 'function') rg.cancelScheduledValues(now);
      rg.setValueAtTime(Number.isFinite(oFx.preWet) ? oFx.preWet : 0.16, now);
      if (Number.isFinite(oFx.silenceStart) && Number.isFinite(oFx.flashAt)) {
        const sStart = now + Math.max(0.03, oFx.silenceStart - 0.024);
        const sCut = now + oFx.silenceStart;
        const fAt = now + oFx.flashAt;
        rg.setValueAtTime(Number.isFinite(oFx.preWet) ? oFx.preWet : 0.16, sStart);
        rg.linearRampToValueAtTime(EPS, sCut);
        rg.setValueAtTime(EPS, fAt);
        rg.linearRampToValueAtTime(wetAmt, fAt + 0.03);
      } else {
        rg.setValueAtTime(wetAmt, now);
      }
    }

    const session = {
      token: token,
      ctx: ac,
      baseTime: now,
      bus: bus,
      masterGain: sessionGain,
      postDelayBus: null,
      sources: [],
      nodes: [sessionGain],
      feedbackGains: [],
      timers: [],
      stopped: false,
      cleanupTimer: null,
    };

    // Reutilizar createStereoDelay registando diretamente na sessão
    if (oFx.delayWet > 0) {
      session.postDelayBus = createStereoDelay(ac, session, sessionGain, oFx.delayWet, oFx.delayFeedback);
    }

    activeCutsceneSession = session;
    if (Number.isFinite(endAtMs) && endAtMs > 0) {
      session.timers.push(setTimeout(function () {
        if (session.token !== cutsceneSessionToken || session.stopped) return;
        activeCutsceneSession = null;
        teardownSession(session, 0.03);
        duckAmbient(false);
      }, endAtMs + 420));
    }
    return session;
  }

  function createGatedPreBus(session, cutAtSec) {
    const ac = session.ctx;
    const now = session.baseTime;
    const gate = ac.createGain();
    gate.gain.setValueAtTime(1.0, now);
    if (Number.isFinite(cutAtSec) && cutAtSec > 0.03) {
      gate.gain.setValueAtTime(1.0, Math.max(now, now + cutAtSec - 0.022));
      gate.gain.linearRampToValueAtTime(EPS, now + cutAtSec);
    }
    gate.connect(session.masterGain);
    session.nodes.push(gate);
    return { isPreBus: true, gate: gate, cutAt: cutAtSec };
  }

  function makeVoiceHelpers(session) {
    const ac = session.ctx;
    const now = session.baseTime;

    function route(node, start, end, oCfg) {
      let head = node;
      if (Number.isFinite(oCfg.pan) && typeof ac.createStereoPanner === 'function') {
        const p = ac.createStereoPanner();
        p.pan.setValueAtTime(Math.max(-1, Math.min(1, oCfg.pan)), start);
        if (Number.isFinite(oCfg.panEnd)) p.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, oCfg.panEnd)), end);
        head.connect(p);
        head = p;
        session.nodes.push(p);
      }

      const b = oCfg.bus;
      const revSend = Number.isFinite(oCfg.reverbSend) ? oCfg.reverbSend : (b && b.isPreBus ? 0.16 : 0.34);
      if (b && b.isPreBus) {
        head.connect(b.gate);
        if (session.bus.convolver && revSend > 0.001) {
          const rs = ac.createGain();
          rs.gain.value = revSend;
          head.connect(rs);
          rs.connect(session.bus.convolver);
          session.nodes.push(rs);
        }
      } else {
        head.connect(b || session.masterGain);
        if (session.bus.convolver && revSend > 0.001) {
          const rs = ac.createGain();
          rs.gain.value = revSend;
          head.connect(rs);
          rs.connect(session.bus.convolver);
          session.nodes.push(rs);
        }
        const dSend = Number.isFinite(oCfg.delaySend) ? oCfg.delaySend : 0;
        if (session.postDelayBus && dSend > 0.001) {
          const ds = ac.createGain();
          ds.gain.value = dSend;
          head.connect(ds);
          ds.connect(session.postDelayBus);
          session.nodes.push(ds);
        }
      }
    }

    function tone(f, t0, dur, type, amp, opts) {
      if (session.stopped) return null;
      const o = opts || {};
      const start = now + Math.max(0, t0);
      const cutAt = Number.isFinite(o.cutAt) ? now + o.cutAt : (o.bus && o.bus.isPreBus ? now + o.bus.cutAt : Infinity);
      const end = Math.min(start + Math.max(0.02, dur), cutAt + 0.004);
      if (end <= start + 0.006) return null;

      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type || 'triangle';
      osc.frequency.setValueAtTime(Math.max(20, f), start);
      if (Number.isFinite(o.fEnd) && o.fEnd > 0) osc.frequency.exponentialRampToValueAtTime(Math.max(20, o.fEnd), end);
      if (Number.isFinite(o.detune) && o.detune && osc.detune) osc.detune.setValueAtTime(o.detune, start);

      const peak = Math.max(EPS * 2, amp || 0.16);
      const atk = Math.max(MIN_ATTACK, Math.min(o.attack || 0.016, (end - start) * 0.35));
      const rel = Math.max(MIN_RELEASE, Math.min(o.release || 0.08, (end - start) * 0.55));
      const holdT = Number.isFinite(o.hold) ? Math.min(end - rel, start + atk + Math.max(0, o.hold)) : start + atk;
      g.gain.setValueAtTime(EPS, start);
      g.gain.linearRampToValueAtTime(peak, start + atk);
      if (holdT > start + atk + 0.002) g.gain.setValueAtTime(peak, holdT);
      g.gain.exponentialRampToValueAtTime(EPS, end);

      let head = osc;
      if (o.shaper && typeof ac.createWaveShaper === 'function') {
        const sh = ac.createWaveShaper();
        const cv = o.shaper === 'warm' ? getWarmSatCurve() : getGlitchCurve();
        if (cv) sh.curve = cv;
        head.connect(sh); head = sh; session.nodes.push(sh);
      }
      if (Number.isFinite(o.filterFreq) && o.filterFreq > 0) {
        const flt = ac.createBiquadFilter();
        flt.type = o.filterType || 'lowpass';
        flt.frequency.setValueAtTime(Math.max(40, o.filterFreq), start);
        if (Number.isFinite(o.filterEnd) && o.filterEnd > 0) flt.frequency.exponentialRampToValueAtTime(Math.max(40, o.filterEnd), end);
        if (Number.isFinite(o.filterQ) && flt.Q) flt.Q.value = o.filterQ;
        head.connect(flt); flt.connect(g); session.nodes.push(flt);
      } else {
        head.connect(g);
      }

      route(g, start, end, o);
      osc.start(start);
      osc.stop(end + 0.02);
      session.sources.push(osc);
      session.nodes.push(osc, g);
      return osc;
    }

    function noiseSweep(t0, dur, f0, f1, amp, opts) {
      if (session.stopped) return null;
      const o = opts || {};
      const start = now + Math.max(0, t0);
      const cutAt = Number.isFinite(o.cutAt) ? now + o.cutAt : (o.bus && o.bus.isPreBus ? now + o.bus.cutAt : Infinity);
      const end = Math.min(start + Math.max(0.02, dur), cutAt + 0.004);
      if (end <= start + 0.006) return null;

      const src = ac.createBufferSource();
      src.buffer = getNoiseBuffer(ac, o.noiseType || 'pink');
      src.loop = true;

      const flt = ac.createBiquadFilter();
      flt.type = o.filterType || 'bandpass';
      if (flt.Q) flt.Q.value = Number.isFinite(o.q) ? o.q : 1.4;
      flt.frequency.setValueAtTime(Math.max(40, f0), start);
      if (Number.isFinite(f1) && f1 > 0) flt.frequency.exponentialRampToValueAtTime(Math.max(40, f1), end);

      const g = ac.createGain();
      const atkR = Number.isFinite(o.atkRatio) ? o.atkRatio : 0.65;
      const atkT = start + Math.max(MIN_ATTACK, Math.min((end - start) * atkR, end - start - MIN_RELEASE));
      g.gain.setValueAtTime(EPS, start);
      g.gain.linearRampToValueAtTime(Math.max(EPS * 2, amp || 0.12), atkT);
      g.gain.exponentialRampToValueAtTime(EPS, end);

      src.connect(flt); flt.connect(g);
      route(g, start, end, o);
      src.start(start); src.stop(end + 0.02);
      session.sources.push(src);
      session.nodes.push(src, flt, g);
      return src;
    }

    function kickDrop(t0, amp) {
      const a = amp || 0.34;
      tone(130, t0, 0.18, 'sine', a, { fEnd: 42, attack: 0.004, release: 0.07, shaper: 'warm', reverbSend: 0.12 });
      noiseSweep(t0, 0.06, 1700, 360, a * 0.42, { noiseType: 'white', q: 1.4, atkRatio: 0.08, reverbSend: 0.22 });
    }

    function gatedSnare80(t0, amp) {
      const a = amp || 0.24;
      tone(200, t0, 0.13, 'triangle', a * 0.72, { fEnd: 92, attack: 0.004, release: 0.04, reverbSend: 0.42 });
      noiseSweep(t0, 0.16, 1900, 4600, a, { noiseType: 'white', q: 0.75, atkRatio: 0.04, reverbSend: 0.72 });
    }

    // Acorde compacto (max 3–4 notas para garantir <= 16 osciladores simultâneos)
    function triad(freqs, t0, dur, totalAmp, opts) {
      const o = opts || {};
      const n = freqs.length;
      if (!n) return;
      const per = totalAmp / n;
      for (let i = 0; i < n; i++) {
        const pan = n === 1 ? 0 : ((i / (n - 1)) * 2 - 1) * (o.panWidth || 0.72);
        tone(freqs[i], t0 + i * (o.stagger || 0.015), dur, o.type || (i === 0 ? 'triangle' : 'sawtooth'), per, {
          attack: o.attack || 0.03,
          hold: o.hold,
          detune: o.detuneSpread ? (i % 2 ? o.detuneSpread : -o.detuneSpread) : 0,
          pan: pan,
          filterFreq: o.filterFreq,
          filterEnd: o.filterEnd,
          reverbSend: o.reverbSend != null ? o.reverbSend : 0.46,
          delaySend: o.delaySend || 0,
          bus: o.bus,
        });
      }
    }

    // Progressão de 2–3 acordes encadeados
    function prog(chords, t0, stepDur, totalAmp, opts) {
      for (let i = 0; i < chords.length; i++) {
        triad(chords[i], t0 + i * stepDur, stepDur * 1.12, totalAmp, opts);
      }
    }

    // Melodia única (sequência de notas {f, t, d, type?, pan?})
    function melody(notes, baseT, amp, opts) {
      const o = opts || {};
      for (let i = 0; i < notes.length; i++) {
        const n = notes[i];
        const pan = Number.isFinite(n.pan) ? n.pan : (i % 2 ? 0.35 : -0.35);
        tone(n.f, baseT + n.t, n.d, n.type || o.type || 'triangle', n.a || amp, {
          attack: o.attack || 0.012,
          hold: n.d * 0.38,
          detune: o.detune || 0,
          pan: pan,
          filterFreq: o.filterFreq,
          filterEnd: o.filterEnd,
          reverbSend: o.reverbSend != null ? o.reverbSend : 0.56,
          delaySend: o.delaySend != null ? o.delaySend : 0.30,
          bus: o.bus,
        });
      }
    }

    // Coro quente com formantes paralelos (apenas 4–5 vozes para <= 16 oscs totais!)
    function warmFormantPad(freqs, t0, dur, totalAmp, opts) {
      const o = opts || {};
      const busIn = ac.createGain();
      busIn.gain.value = 1.0;
      const busOut = ac.createGain();
      busOut.gain.value = 1.0;
      session.nodes.push(busIn, busOut);
      [{ f: 580, q: 2.8, g: 0.58 }, { f: 1120, q: 3.0, g: 0.44 }].forEach(function (fm) {
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(fm.f, now + t0);
        if (bp.Q) bp.Q.value = fm.q;
        const fg = ac.createGain();
        fg.gain.value = fm.g;
        busIn.connect(bp); bp.connect(fg); fg.connect(busOut);
        session.nodes.push(bp, fg);
      });
      route(busOut, now + t0, now + t0 + dur, { reverbSend: o.reverbSend || 0.68, delaySend: o.delaySend || 0.22 });
      triad(freqs, t0, dur, totalAmp, {
        type: 'sawtooth', detuneSpread: 11, attack: 0.14, hold: dur * 0.55, panWidth: 0.85,
        reverbSend: 0, delaySend: 0, bus: busIn,
      });
    }

    // Vibrato LFO partilhado opcional num único oscilador lead (custo = 1 osc)
    function leadNote(f, t0, dur, amp, opts) {
      const o = opts || {};
      const osc = tone(f, t0, dur, o.type || 'sawtooth', amp, {
        attack: o.attack || 0.014,
        hold: dur * 0.45,
        pan: o.pan || 0,
        filterFreq: o.filterFreq || 2400,
        filterEnd: o.filterEnd || 1500,
        reverbSend: o.reverbSend != null ? o.reverbSend : 0.52,
        delaySend: o.delaySend != null ? o.delaySend : 0.34,
        bus: o.bus,
      });
      if (osc && o.vibrato && osc.detune) {
        const start = now + t0, end = start + dur;
        const lfo = ac.createOscillator(), lg = ac.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(5.4, start);
        lg.gain.setValueAtTime(o.vibrato, start);
        lfo.connect(lg); lg.connect(osc.detune);
        lfo.start(start); lfo.stop(end + 0.02);
        session.sources.push(lfo); session.nodes.push(lfo, lg);
      }
      return osc;
    }

    return { tone: tone, noiseSweep: noiseSweep, kickDrop: kickDrop, gatedSnare80: gatedSnare80, triad: triad, prog: prog, melody: melody, warmFormantPad: warmFormantPad, leadNote: leadNote };
  }

  function runCutsceneWhenReady(endAtMs, fxOpts, buildFn) {
    stopCutsceneAudioInternal(false);
    const ac = getCtx(true);
    if (!ac) return;
    const token = cutsceneSessionToken;
    const startPerf = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
    duckAmbient(true);

    const launch = function () {
      if (token !== cutsceneSessionToken) return;
      const nowPerf = (typeof performance !== 'undefined' && performance.now) ? performance.now() : Date.now();
      if (endAtMs && (nowPerf - startPerf) > Math.max(500, endAtMs - 300)) { duckAmbient(false); return; }
      try {
        const session = createCutsceneSession(ac, token, endAtMs, fxOpts);
        buildFn(session, makeVoiceHelpers(session));
      } catch (e) { duckAmbient(false); }
    };

    if (ac.state === 'suspended' && typeof ac.resume === 'function') {
      ac.resume().then(function () {
        if (token !== cutsceneSessionToken) return;
        if (ac.state && ac.state !== 'running') { duckAmbient(false); return; }
        launch();
      }).catch(function () { if (token === cutsceneSessionToken) duckAmbient(false); });
      return;
    }
    launch();
  }

  function normalizeTier(tier) {
    return ({ m10: 'm15', m20: 'm25', m35: 'm40', m50: 'm55', m80: 'm105', m100: 'm150' })[tier] || tier;
  }

  function playBell(bellId, vol) {
    const ac = getCtx();
    if (!ac) return;
    const id = bellId || 'soft';
    const v = Math.max(0.05, Math.min(1, Number.isFinite(vol) ? vol : 0.45));
    const now = ac.currentTime;
    try {
      if (id === 'piano') {
        [261.63, 329.63, 392.0, 493.88, 523.25].forEach(function (f, i) {
          const t0 = now + i * 0.085, o1 = ac.createOscillator(), o2 = ac.createOscillator(), g = ac.createGain();
          o1.type = 'triangle'; o2.type = 'sine';
          o1.frequency.setValueAtTime(f, t0); o2.frequency.setValueAtTime(f * 2, t0);
          g.gain.setValueAtTime(EPS, t0); g.gain.linearRampToValueAtTime(v * 0.15, t0 + 0.02); g.gain.exponentialRampToValueAtTime(EPS, t0 + 1.9);
          o1.connect(g); o2.connect(g); g.connect(ac.destination);
          o1.start(t0); o2.start(t0); o1.stop(t0 + 2.0); o2.stop(t0 + 2.0);
        });
        return;
      }
      if (id === 'zen') {
        [392.0, 493.88, 587.33].forEach(function (f, i) {
          const t0 = now + i * 0.14, o = ac.createOscillator(), g = ac.createGain();
          o.type = 'triangle'; o.frequency.setValueAtTime(f, t0);
          g.gain.setValueAtTime(EPS, t0); g.gain.linearRampToValueAtTime(v * 0.18, t0 + 0.04); g.gain.exponentialRampToValueAtTime(EPS, t0 + 2.1);
          o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + 2.2);
        });
        return;
      }
      if (id === 'classic') {
        [0, 0.24].forEach(function (dl) {
          [880, 1760].forEach(function (f, idx) {
            const t0 = now + dl, o = ac.createOscillator(), g = ac.createGain();
            o.type = 'sine'; o.frequency.setValueAtTime(f, t0);
            g.gain.setValueAtTime(EPS, t0); g.gain.linearRampToValueAtTime((v * 0.22) / (idx + 1), t0 + 0.015); g.gain.exponentialRampToValueAtTime(EPS, t0 + 1.0);
            o.connect(g); g.connect(ac.destination); o.start(t0); o.stop(t0 + 1.05);
          });
        });
        return;
      }
      const o = ac.createOscillator(), g = ac.createGain();
      o.type = 'sine'; o.frequency.setValueAtTime(528, now);
      g.gain.setValueAtTime(EPS, now); g.gain.linearRampToValueAtTime(v * 0.25, now + 0.03); g.gain.exponentialRampToValueAtTime(EPS, now + 1.8);
      o.connect(g); g.connect(ac.destination); o.start(now); o.stop(now + 1.85);
    } catch (e) {}
  }

  function playUnlockFanfare(kind) {
    const ac = getCtx();
    if (!ac) return;
    const bus = ensureCutsceneBus(ac);
    const now = ac.currentTime;
    try {
      const seq = kind === 'secret'
        ? [{ f: 392, t: 0, d: 0.38 }, { f: 466.16, t: 0.09, d: 0.38 }, { f: 587.33, t: 0.18, d: 0.45 }, { f: 783.99, t: 0.28, d: 0.8 }, { f: 1174.66, t: 0.38, d: 1.05 }]
        : (kind === 'aura67'
          ? [261.63, 329.63, 392, 523.25, 659.25, 783.99].map(function (f, i) { return { f: f, t: i * 0.065, d: 1.25 }; })
          : [{ f: 523.25, t: 0, d: 0.24 }, { f: 659.25, t: 0.1, d: 0.26 }, { f: 783.99, t: 0.2, d: 0.34 }, { f: 1046.5, t: 0.32, d: 1.05 }]);
      seq.forEach(function (n, i) {
        const o = ac.createOscillator(), g = ac.createGain();
        o.type = i % 2 ? 'sine' : 'triangle'; o.frequency.setValueAtTime(n.f, now + n.t);
        g.gain.setValueAtTime(EPS, now + n.t); g.gain.linearRampToValueAtTime(0.16, now + n.t + 0.02); g.gain.exponentialRampToValueAtTime(EPS, now + n.t + n.d);
        o.connect(g); g.connect(bus.compressor); o.start(now + n.t); o.stop(now + n.t + n.d + 0.05);
      });
    } catch (e) {}
  }

  // ---------------------------------------------------------------------------
  // SECRET (Dórico Dm9 -> G7 -> Dm9) & AURA67 (Lídio C -> D/C -> Em7 -> Cmaj9)
  // ---------------------------------------------------------------------------
  function playSecretCutsceneAudio(isGold) {
    if (isGold) {
      // aura67: cracks [1250,2250,3250], slashAt 4050, silenceStart 4450, flashAt 4920, endAt 9450
      runCutsceneWhenReady(9450, { silenceStart: 4.45, flashAt: 4.92, reverbWet: 0.44, preWet: 0.18, delayWet: 0.28, delayFeedback: 0.34 }, function (s, h) {
        const pre = createGatedPreBus(s, 4.45);
        h.tone(65.41, 0, 4.42, 'triangle', 0.18, { fEnd: 130.81, filterFreq: 520, filterEnd: 1200, bus: pre, attack: 0.3 });
        h.noiseSweep(0.12, 4.30, 380, 3600, 0.11, { noiseType: 'pink', q: 1.6, pan: -0.6, panEnd: 0.6, bus: pre });
        [1.25, 2.25, 3.25].forEach(function (ct, i) {
          h.tone(150 + i * 28, ct, 0.34, 'sine', 0.24, { fEnd: 36, bus: pre, attack: 0.004 });
          h.tone([587.33, 739.99, 1174.66][i], ct, 0.45, 'triangle', 0.13, { bus: pre, attack: 0.005 });
          h.noiseSweep(ct, 0.07, 1900, 4200, 0.11, { noiseType: 'white', q: 1.8, atkRatio: 0.1, bus: pre });
        });
        // Double cross-slash em X (4.05s + 4.145s)
        h.noiseSweep(4.05, 0.26, 5200, 920, 0.18, { noiseType: 'white', q: 2.0, atkRatio: 0.14, pan: -0.9, panEnd: 0.9, bus: pre });
        h.noiseSweep(4.145, 0.24, 1600, 6000, 0.17, { noiseType: 'white', q: 2.2, atkRatio: 0.16, pan: 0.9, panEnd: -0.9, bus: pre });

        // SILÊNCIO ABSOLUTO 4.45 -> 4.92s (470ms)

        h.kickDrop(4.92, 0.32);
        h.tone(130.81, 4.92, 1.9, 'sine', 0.26, { fEnd: 32.7, attack: 0.006, reverbSend: 0.2 });
        // Lídio dourado: C -> D/C -> Em7 -> Cmaj9
        h.prog([
          [130.81, 196.0, 261.63, 329.63],
          [130.81, 293.66, 369.99, 440.0],
          [164.81, 246.94, 329.63, 392.0],
          [130.81, 246.94, 293.66, 392.0],
        ], 4.94, 1.05, 0.38, { type: 'triangle', detuneSpread: 8, filterFreq: 2600, attack: 0.05, hold: 0.5, reverbSend: 0.66, delaySend: 0.22 });
        // Sinos tubulares / celesta (6 notas luminosas)
        h.melody([
          { f: 783.99, t: 0.18, d: 0.65 }, { f: 987.77, t: 0.65, d: 0.65 }, { f: 1174.66, t: 1.15, d: 0.72 },
          { f: 1479.98, t: 1.75, d: 0.78 }, { f: 1318.5, t: 2.38, d: 0.85 }, { f: 1567.98, t: 3.10, d: 1.25 },
        ], 4.94, 0.16, { type: 'sine', reverbSend: 0.76, delaySend: 0.44 });
      });
      return;
    }

    // secret: cracks [1300,2300,3300], slashAt 4100, silenceStart 4480, flashAt 4920, endAt 9150
    runCutsceneWhenReady(9150, { silenceStart: 4.48, flashAt: 4.92, reverbWet: 0.45, preWet: 0.18, delayWet: 0.28, delayFeedback: 0.35 }, function (s, h) {
      const pre = createGatedPreBus(s, 4.48);
      h.tone(38, 0, 4.44, 'sine', 0.23, { fEnd: 120, bus: pre, attack: 0.3 });
      h.noiseSweep(0.10, 4.34, 150, 1950, 0.12, { noiseType: 'pink', q: 1.9, pan: 0.6, panEnd: -0.6, bus: pre });
      [0.24, 1.0, 1.85, 2.8].forEach(function (st, i) {
        h.tone([493.88, 587.33, 739.99, 880][i], st, 0.62, 'sine', 0.11, { pan: i % 2 ? 0.5 : -0.5, bus: pre });
      });
      [1.30, 2.30, 3.30].forEach(function (ct, i) {
        h.tone(115 + i * 22, ct, 0.42, 'sine', 0.25, { fEnd: 28, bus: pre, attack: 0.004 });
        h.tone([440, 587.33, 880][i], ct, 0.52, 'triangle', 0.13, { bus: pre, attack: 0.005 });
      });
      h.noiseSweep(4.10, 0.32, 5800, 980, 0.19, { noiseType: 'white', q: 2.1, atkRatio: 0.12, pan: -0.95, panEnd: 0.95, bus: pre });

      // SILÊNCIO ABSOLUTO 4.48 -> 4.92s (440ms)

      h.kickDrop(4.92, 0.32);
      h.tone(146.83, 4.92, 2.2, 'sine', 0.29, { fEnd: 24.5, attack: 0.006, reverbSend: 0.22 });
      // Dórico: Dm9 -> G7 -> Dm9
      h.prog([
        [146.83, 220.0, 261.63, 329.63],
        [196.0, 246.94, 293.66, 349.23],
        [146.83, 220.0, 261.63, 349.23],
      ], 4.94, 1.32, 0.38, { type: 'triangle', detuneSpread: 9, filterFreq: 2100, attack: 0.07, hold: 0.65, reverbSend: 0.72, delaySend: 0.24 });
      // Harpa arpejada + celesta etérea
      h.melody([
        { f: 587.33, t: 0.15, d: 0.65 }, { f: 659.25, t: 0.45, d: 0.65 }, { f: 880.0, t: 0.78, d: 0.72 },
        { f: 987.77, t: 1.48, d: 0.75 }, { f: 1174.66, t: 2.08, d: 0.85 }, { f: 1318.5, t: 2.88, d: 1.25 },
      ], 4.94, 0.14, { type: 'sine', reverbSend: 0.78, delaySend: 0.48 });
    });
  }

  // ---------------------------------------------------------------------------
  // 10 MARCOS DE PONTUAÇÃO — PROGRESSÕES + MOTIVOS ÚNICOS + <= 16 OSCs
  // ---------------------------------------------------------------------------
  function playMilestoneCutsceneAudio(rawTier) {
    const tier = normalizeTier(rawTier);
    if (tier === 'secret') return playSecretCutsceneAudio(false);
    if (tier === 'aura67') return playSecretCutsceneAudio(true);

    if (tier === 'm5') {
      // silenceStart: 1200, flashAt: 1450, endAt: 3850 — Bell cristalino 3 notas C5->E5->G5
      runCutsceneWhenReady(3850, { silenceStart: 1.20, flashAt: 1.45, reverbWet: 0.28, preWet: 0.14, delayWet: 0.22, delayFeedback: 0.26 }, function (s, h) {
        const pre = createGatedPreBus(s, 1.20);
        h.noiseSweep(0.03, 1.14, 750, 5200, 0.12, { noiseType: 'white', q: 2.4, pan: -0.5, panEnd: 0.5, bus: pre });
        h.tone(261.63, 0.12, 1.05, 'triangle', 0.13, { fEnd: 987.77, bus: pre, attack: 0.08 });
        // Silêncio 1.20 -> 1.45s
        h.tone(180, 1.45, 0.52, 'sine', 0.24, { fEnd: 48, attack: 0.004 });
        h.triad([261.63, 392.0, 493.88], 1.46, 1.95, 0.28, { type: 'triangle', attack: 0.02, hold: 0.65, reverbSend: 0.52 });
        h.melody([
          { f: 523.25, t: 0.0, d: 0.55 }, { f: 659.25, t: 0.22, d: 0.62 }, { f: 783.99, t: 0.46, d: 1.25 },
        ], 1.45, 0.20, { type: 'sine', reverbSend: 0.62, delaySend: 0.36 });
      });
      return;
    }

    if (tier === 'm15') {
      // silenceStart: 1550, flashAt: 1850, endAt: 4450 — Gotas/brisa + harpa pentatónica sobre Fmaj7 -> G6 -> Cmaj9
      runCutsceneWhenReady(4450, { silenceStart: 1.55, flashAt: 1.85, reverbWet: 0.34, preWet: 0.18, delayWet: 0.24, delayFeedback: 0.28 }, function (s, h) {
        const pre = createGatedPreBus(s, 1.55);
        h.noiseSweep(0.03, 1.48, 320, 1850, 0.16, { noiseType: 'pink', q: 0.72, pan: -0.65, panEnd: 0.65, bus: pre });
        [0.18, 0.56, 0.94, 1.28].forEach(function (t, i) {
          h.tone([783.99, 987.77, 1174.66, 1318.5][i], t, 0.18, 'sine', 0.12, { fEnd: [1046.5, 1318.5, 1567.98, 1760][i], pan: i % 2 ? 0.5 : -0.5, bus: pre });
        });
        // Silêncio 1.55 -> 1.85s
        h.noiseSweep(1.85, 2.30, 1150, 560, 0.085, { noiseType: 'pink', q: 0.65, atkRatio: 0.12, reverbSend: 0.55 });
        h.prog([
          [174.61, 220.0, 261.63, 329.63], // Fmaj7
          [196.0, 246.94, 293.66, 329.63], // G6
          [130.81, 246.94, 293.66, 392.0], // Cmaj9
        ], 1.85, 0.80, 0.30, { type: 'triangle', attack: 0.04, hold: 0.4, reverbSend: 0.58 });
        h.melody([
          { f: 523.25, t: 0.06, d: 0.42 }, { f: 659.25, t: 0.32, d: 0.42 }, { f: 783.99, t: 0.62, d: 0.48 },
          { f: 987.77, t: 1.02, d: 0.55 }, { f: 1046.5, t: 1.55, d: 1.0 },
        ], 1.85, 0.16, { type: 'sine', reverbSend: 0.64, delaySend: 0.36 });
      });
      return;
    }

    if (tier === 'perfect20') {
      // silenceStart: 1350, flashAt: 1650, endAt: 4650 — Digital preciso + fanfarra limpa G4->C5->E5->G5
      runCutsceneWhenReady(4650, { silenceStart: 1.35, flashAt: 1.65, reverbWet: 0.30, preWet: 0.14, delayWet: 0.22, delayFeedback: 0.26 }, function (s, h) {
        const pre = createGatedPreBus(s, 1.35);
        [0.14, 0.42, 0.68, 0.90, 1.08, 1.22].forEach(function (t, i) {
          h.tone(1174.66 * Math.pow(1.08, i), t, 0.06, 'triangle', 0.13, { pan: i % 2 ? 0.4 : -0.4, bus: pre, attack: 0.004 });
        });
        // Silêncio 1.35 -> 1.65s
        h.tone(175, 1.65, 0.65, 'sine', 0.28, { fEnd: 44, attack: 0.004 });
        h.tone(2400, 1.65, 0.14, 'sine', 0.08, { attack: 0.004 });
        h.triad([130.81, 196.0, 261.63, 329.63], 1.67, 2.35, 0.32, { type: 'triangle', attack: 0.02, hold: 0.9, reverbSend: 0.52 });
        h.melody([
          { f: 392.0, t: 0.0, d: 0.24 }, { f: 523.25, t: 0.16, d: 0.28 }, { f: 659.25, t: 0.34, d: 0.34 }, { f: 783.99, t: 0.56, d: 1.35 },
        ], 1.65, 0.20, { type: 'triangle', reverbSend: 0.60, delaySend: 0.32 });
      });
      return;
    }

    if (tier === 'm25') {
      // silenceStart: 2350, flashAt: 2680, endAt: 5850 — Buzina dual-tone + whoosh grave + IV->I + melodia em quintas
      runCutsceneWhenReady(5850, { silenceStart: 2.35, flashAt: 2.68, reverbWet: 0.34, preWet: 0.16, delayWet: 0.24, delayFeedback: 0.28 }, function (s, h) {
        const pre = createGatedPreBus(s, 2.35);
        h.noiseSweep(0.05, 2.26, 150, 1450, 0.14, { noiseType: 'pink', q: 1.2, pan: -0.7, panEnd: 0.7, bus: pre });
        [0.14, 0.58, 0.98, 1.34, 1.66, 1.94].forEach(function (t0) {
          h.tone(82, t0, 0.10, 'triangle', 0.14, { fEnd: 36, bus: pre, attack: 0.005 });
          h.tone(66, t0 + 0.09, 0.10, 'triangle', 0.12, { fEnd: 32, bus: pre, attack: 0.005 });
        });
        h.tone(311.13, 1.56, 0.76, 'sawtooth', 0.16, { filterFreq: 1200, filterEnd: 1750, pan: -0.3, bus: pre, attack: 0.04, hold: 0.45 });
        h.tone(392.0, 1.56, 0.76, 'sawtooth', 0.14, { filterFreq: 1250, filterEnd: 1850, pan: 0.3, bus: pre, attack: 0.04, hold: 0.45 });
        // Silêncio 2.35 -> 2.68s
        h.tone(74, 2.68, 1.05, 'sawtooth', 0.13, { fEnd: 38, filterFreq: 250, filterEnd: 95, shaper: 'warm', pan: -0.9, panEnd: 0.9, reverbSend: 0.26 });
        h.noiseSweep(2.68, 1.15, 360, 120, 0.14, { noiseType: 'brown', filterType: 'lowpass', q: 0.8, atkRatio: 0.06, pan: -0.9, panEnd: 0.9 });
        h.prog([
          [174.61, 220.0, 261.63, 329.63], // IV (Fmaj7)
          [130.81, 196.0, 261.63, 329.63], // I (Cmaj)
        ], 2.70, 1.35, 0.34, { type: 'triangle', attack: 0.035, hold: 0.65, reverbSend: 0.56 });
        h.melody([
          { f: 392.0, t: 0.08, d: 0.35 }, { f: 587.33, t: 0.42, d: 0.38 }, { f: 523.25, t: 0.95, d: 0.42 },
          { f: 783.99, t: 1.45, d: 0.55 }, { f: 1046.5, t: 2.05, d: 0.95 },
        ], 2.70, 0.17, { type: 'triangle', reverbSend: 0.62, delaySend: 0.34 });
      });
      return;
    }

    if (tier === 'm40') {
      // silenceStart: 2900, flashAt: 3250, endAt: 6450 — Snare 80s gated + baixo oitavado colcheias + lead synthwave (Am->F->G)
      runCutsceneWhenReady(6450, { silenceStart: 2.90, flashAt: 3.25, reverbWet: 0.40, preWet: 0.18, delayWet: 0.30, delayFeedback: 0.34 }, function (s, h) {
        const pre = createGatedPreBus(s, 2.90);
        [55, 110, 55, 110, 43.65, 87.31, 49, 98, 55, 110, 43.65, 87.31, 49, 98, 55, 110].forEach(function (f, i) {
          h.tone(f, 0.06 + i * 0.175, 0.15, 'sawtooth', 0.15, { filterFreq: 450 + i * 95, bus: pre, attack: 0.005 });
        });
        h.noiseSweep(1.35, 1.50, 320, 4200, 0.15, { noiseType: 'pink', q: 1.2, bus: pre });
        // Silêncio 2.90 -> 3.25s
        h.kickDrop(3.25, 0.36);
        h.gatedSnare80(3.25, 0.25);
        h.gatedSnare80(4.25, 0.22);
        h.gatedSnare80(5.25, 0.22);
        // Baixo oitavado em colcheias pós-drop (Am -> F -> G)
        [55, 110, 55, 110, 43.65, 87.31, 43.65, 87.31, 49, 98, 49, 98].forEach(function (f, i) {
          h.tone(f, 3.26 + i * 0.24, 0.20, 'sawtooth', 0.16, { filterFreq: 950, filterEnd: 420, attack: 0.005, reverbSend: 0.18 });
        });
        h.prog([
          [220.0, 261.63, 329.63], // Am
          [174.61, 220.0, 261.63], // F
          [196.0, 246.94, 293.66], // G
        ], 3.26, 0.96, 0.30, { type: 'sawtooth', detuneSpread: 14, filterFreq: 2100, filterEnd: 1100, attack: 0.03, hold: 0.55, reverbSend: 0.56 });
        // Lead synthwave quente com vibrato
        [
          { f: 440.0, t: 0.12, d: 0.42 }, { f: 523.25, t: 0.56, d: 0.36 }, { f: 659.25, t: 0.96, d: 0.52 },
          { f: 587.33, t: 1.54, d: 0.42 }, { f: 493.88, t: 2.00, d: 0.42 }, { f: 659.25, t: 2.46, d: 0.72 },
        ].forEach(function (n) {
          h.leadNote(n.f, 3.25 + n.t, n.d, 0.17, { vibrato: 9, filterFreq: 2800, filterEnd: 1600, reverbSend: 0.52, delaySend: 0.38 });
        });
      });
      return;
    }

    if (tier === 'm55') {
      // silenceStart: 3550, flashAt: 3980, endAt: 7450 — Sub-drop + Ab->Bb->C + pad quente + melodia lenta 4 notas
      runCutsceneWhenReady(7450, { silenceStart: 3.55, flashAt: 3.98, reverbWet: 0.44, preWet: 0.20, delayWet: 0.30, delayFeedback: 0.36 }, function (s, h) {
        const pre = createGatedPreBus(s, 3.55);
        h.tone(40, 0.05, 3.46, 'sine', 0.22, { fEnd: 136, bus: pre, attack: 0.26 });
        h.noiseSweep(0.20, 3.30, 160, 4200, 0.15, { noiseType: 'pink', q: 1.6, pan: -0.6, panEnd: 0.6, bus: pre });
        [0.42, 1.38, 2.24, 2.96].forEach(function (t0, i) {
          h.tone(92 + i * 22, t0, 0.46, 'sine', 0.22 + i * 0.02, { fEnd: 30, bus: pre, attack: 0.005 });
          h.tone(369.99 * Math.pow(1.14, i), t0 + 0.03, 0.48, 'triangle', 0.11, { bus: pre });
        });
        // Silêncio 3.55 -> 3.98s
        h.kickDrop(3.98, 0.36);
        h.tone(165, 3.98, 2.65, 'sine', 0.32, { fEnd: 22, attack: 0.005, reverbSend: 0.28 });
        h.noiseSweep(3.98, 1.85, 3600, 150, 0.15, { noiseType: 'pink', q: 0.85, atkRatio: 0.05, reverbSend: 0.62 });
        h.prog([
          [103.83, 155.56, 207.65, 261.63], // Ab
          [116.54, 174.61, 233.08, 293.66], // Bb
          [130.81, 196.0, 261.63, 329.63],  // C
        ], 4.00, 1.05, 0.36, { type: 'triangle', detuneSpread: 10, filterFreq: 1900, attack: 0.12, hold: 0.55, reverbSend: 0.68 });
        h.melody([
          { f: 523.25, t: 0.25, d: 0.72 }, { f: 587.33, t: 1.08, d: 0.72 },
          { f: 659.25, t: 1.92, d: 0.78 }, { f: 783.99, t: 2.75, d: 0.85 },
        ], 4.00, 0.17, { type: 'sine', reverbSend: 0.74, delaySend: 0.44 });
      });
      return;
    }

    if (tier === 'champion') {
      // silenceStart: 2300, flashAt: 2650, endAt: 6250 — Brass sintético + motivo heróico 5 notas sobre I->V->I
      runCutsceneWhenReady(6250, { silenceStart: 2.30, flashAt: 2.65, reverbWet: 0.38, preWet: 0.16, delayWet: 0.24, delayFeedback: 0.28 }, function (s, h) {
        const pre = createGatedPreBus(s, 2.30);
        [0.08, 0.46, 0.80, 1.08, 1.34, 1.56, 1.76, 1.94, 2.08].forEach(function (t0, i) {
          h.tone(132 + i * 3, t0, 0.20, 'sine', 0.15 + i * 0.01, { fEnd: 52, pan: i % 2 ? 0.35 : -0.35, bus: pre, attack: 0.004 });
        });
        h.noiseSweep(0.95, 1.32, 3200, 6400, 0.10, { noiseType: 'white', filterType: 'highpass', q: 0.8, bus: pre });
        // Silêncio 2.30 -> 2.65s
        h.kickDrop(2.65, 0.34);
        h.tone(140, 2.65, 1.25, 'sine', 0.26, { fEnd: 36, attack: 0.005 });
        h.prog([
          [130.81, 196.0, 261.63, 329.63], // I (C)
          [196.0, 246.94, 293.66, 392.0],  // V (G)
          [130.81, 196.0, 261.63, 329.63], // I (C)
        ], 2.66, 1.08, 0.38, { type: 'sawtooth', detuneSpread: 9, filterFreq: 400, filterEnd: 3200, attack: 0.07, hold: 0.65, reverbSend: 0.62 });
        h.melody([
          { f: 392.0, t: 0.04, d: 0.26 }, { f: 523.25, t: 0.30, d: 0.42 }, { f: 659.25, t: 0.78, d: 0.32 },
          { f: 783.99, t: 1.15, d: 0.56 }, { f: 1046.5, t: 1.80, d: 1.35 },
        ], 2.66, 0.18, { type: 'sawtooth', filterFreq: 420, filterEnd: 3200, attack: 0.07, reverbSend: 0.66, delaySend: 0.34 });
      });
      return;
    }

    if (tier === 'm67') {
      // Fake-out clássico + CRT STATIC / DISTORTED SUB STUTTER (ZERO bips arcade!) + dark-epic Dm->Bb->C->D5
      runCutsceneWhenReady(8450, { silenceStart: 3.85, flashAt: 4.22, reverbWet: 0.42, preWet: 0.16, delayWet: 0.28, delayFeedback: 0.34 }, function (s, h) {
        const pre = createGatedPreBus(s, 3.85);
        // 0..1.65s: intro calma enganadora (igual a m15)
        h.noiseSweep(0.03, 1.58, 280, 1600, 0.12, { noiseType: 'pink', q: 0.8, bus: pre });
        [{ t: 0.18, f: 523.25 }, { t: 0.56, f: 659.25 }, { t: 0.96, f: 783.99 }, { t: 1.34, f: 1046.5 }].forEach(function (n) {
          h.tone(n.f, n.t, 0.42, 'sine', 0.14, { bus: pre, attack: 0.015 });
        });
        // 1.65..1.85s: TAPE-STOP REAL (pitch dive + lowpass a fechar)
        h.tone(523.25, 1.65, 0.19, 'sawtooth', 0.22, { fEnd: 52, filterFreq: 2400, filterEnd: 160, shaper: 'warm', bus: pre, attack: 0.004, release: 0.02 });
        h.noiseSweep(1.65, 0.18, 2600, 220, 0.16, { noiseType: 'white', filterType: 'lowpass', q: 1.2, bus: pre });
        // 1.85..3.85s: Estática filtrada + trémolo/stutter de sub-grave distorcido (6 Hz -> 24 Hz) + 3 estalos vinil/digitais
        let t = 1.86;
        while (t < 3.80) {
          const u = (t - 1.86) / 1.94;
          const hz = 6 + u * 18;
          const step = 1 / hz;
          const onDur = Math.max(0.022, step * 0.56);
          h.tone(58 + u * 26, t, onDur, 'sawtooth', 0.21 + u * 0.04, { shaper: true, filterFreq: 420 + u * 900, bus: pre, attack: 0.004, release: 0.014 });
          if (Math.floor(u * 12) % 2 === 0) {
            h.noiseSweep(t, Math.min(0.09, step * 0.7), 650 + u * 1800, 2800 + u * 2400, 0.15, { noiseType: 'white', q: 2.2, atkRatio: 0.12, bus: pre });
          }
          t += step;
        }
        // 3 estalos curtos digitais/vinil
        [2.12, 2.86, 3.48].forEach(function (ct) {
          h.noiseSweep(ct, 0.022, 3400, 900, 0.22, { noiseType: 'white', q: 1.4, atkRatio: 0.08, bus: pre });
        });
        // === SILÊNCIO MORTO 3.85 -> 4.22s (370ms) ===
        h.kickDrop(4.22, 0.36);
        h.tone(146.83, 4.22, 1.95, 'sine', 0.30, { fEnd: 28, attack: 0.005 });
        // Dark-epic: Dm -> Bb -> C -> D5 + synth brass + 5 sinos dourados
        h.prog([
          [146.83, 174.61, 220.0], // Dm
          [116.54, 174.61, 233.08], // Bb
          [130.81, 196.0, 261.63],  // C
          [146.83, 220.0, 293.66],  // D5
        ], 4.24, 0.96, 0.40, { type: 'sawtooth', detuneSpread: 11, filterFreq: 420, filterEnd: 3100, attack: 0.07, hold: 0.55, reverbSend: 0.64 });
        h.melody([
          { f: 587.33, t: 0.18, d: 0.62 }, { f: 698.46, t: 0.95, d: 0.55 },
          { f: 783.99, t: 1.75, d: 0.62 }, { f: 880.0, t: 2.48, d: 0.72 }, { f: 1174.66, t: 3.10, d: 1.15 },
        ], 4.24, 0.17, { type: 'sine', reverbSend: 0.74, delaySend: 0.42 });
      });
      return;
    }

    if (tier === 'm105') {
      // lights [380,1080,1780,2480,3180], silenceStart 4050, lightsOutAt 4450, flashAt 4950, endAt 8950
      runCutsceneWhenReady(8950, { silenceStart: 4.05, flashAt: 4.45, reverbWet: 0.40, preWet: 0.14, delayWet: 0.26, delayFeedback: 0.30 }, function (s, h) {
        const pre = createGatedPreBus(s, 4.05);
        [0.38, 1.08, 1.78, 2.48, 3.18].forEach(function (bt) {
          h.tone(440, bt, 0.24, 'square', 0.16, { filterFreq: 1600, bus: pre, attack: 0.005 });
          h.tone(880, bt, 0.18, 'sine', 0.08, { bus: pre, attack: 0.005 });
        });
        // === SILÊNCIO SECO 4.05 -> 4.45s (400ms) ===
        // V10 real: 2 sawtooth unison + WaveShaper + filtro ressonante + cortes 45ms + pan L->R
        const v10 = function (f0, f1, t0, dur, p0, p1) {
          [-10, 10].forEach(function (det) {
            h.tone(f0, t0, dur, 'sawtooth', 0.15, {
              fEnd: f1, detune: det, shaper: 'warm', filterFreq: f0 * 1.4, filterEnd: f1 * 2.4, filterQ: 3.2,
              pan: p0, panEnd: p1, attack: 0.005, release: 0.014, reverbSend: 0.22,
            });
          });
        };
        v10(180, 520, 4.45, 0.18, -0.95, -0.35);  // 1.ª marcha -> corte 45ms (4.63..4.675)
        v10(360, 780, 4.675, 0.18, -0.35, 0.25); // 2.ª marcha -> corte 45ms (4.855..4.90)
        v10(560, 1050, 4.90, 0.34, -0.9, 1.0);   // grito L->R Doppler até 1050Hz
        h.noiseSweep(4.45, 0.78, 420, 5200, 0.16, { noiseType: 'pink', q: 1.0, pan: -1.0, panEnd: 1.0, reverbSend: 0.38 });

        // Drop da bandeira axadrezada (4.95s): bVI -> bVII -> I (Ab -> Bb -> C) + lead heroico rápido
        h.kickDrop(4.95, 0.36);
        h.tone(175, 4.95, 1.45, 'sine', 0.28, { fEnd: 30, attack: 0.005 });
        h.prog([
          [103.83, 155.56, 207.65, 261.63], // bVI (Ab)
          [116.54, 174.61, 233.08, 293.66], // bVII (Bb)
          [130.81, 196.0, 261.63, 329.63],  // I (C)
        ], 4.96, 1.25, 0.38, { type: 'sawtooth', detuneSpread: 10, filterFreq: 520, filterEnd: 3000, attack: 0.04, hold: 0.65, reverbSend: 0.62 });
        [
          { f: 523.25, t: 0.04, d: 0.20 }, { f: 622.25, t: 0.24, d: 0.20 }, { f: 783.99, t: 0.44, d: 0.24 },
          { f: 932.33, t: 0.72, d: 0.26 }, { f: 1046.5, t: 1.02, d: 0.45 }, { f: 1318.5, t: 1.56, d: 1.35 },
        ].forEach(function (n) {
          h.leadNote(n.f, 4.96 + n.t, n.d, 0.17, { vibrato: 7, filterFreq: 3100, filterEnd: 1800, reverbSend: 0.56, delaySend: 0.32 });
        });
      });
      return;
    }

    if (tier === 'm150') {
      // silenceStart: 5150, flashAt: 5600, endAt: 10200 — Fmaj7 -> G6 -> Amaj9 + coro formantes + OST anime 6 notas
      runCutsceneWhenReady(10200, { silenceStart: 5.15, flashAt: 5.60, reverbWet: 0.46, preWet: 0.20, delayWet: 0.30, delayFeedback: 0.36 }, function (s, h) {
        const pre = createGatedPreBus(s, 5.15);
        h.tone(36.71, 0, 5.10, 'sine', 0.23, { fEnd: 146.83, bus: pre, attack: 0.4 });
        h.noiseSweep(0.25, 4.86, 130, 4400, 0.15, { noiseType: 'pink', q: 1.5, pan: -0.65, panEnd: 0.65, bus: pre });
        [0.45, 1.28, 2.02, 2.70, 3.30, 3.84, 4.32, 4.72].forEach(function (pt, i) {
          h.tone(95 + i * 14, pt, 0.34, 'sine', 0.18 + i * 0.01, { fEnd: 34, bus: pre, attack: 0.006 });
          h.tone(261.63 * Math.pow(1.13, i), pt, 0.52, 'triangle', 0.10, { pan: i % 2 ? 0.5 : -0.5, bus: pre });
        });
        // === SILÊNCIO 5.15 -> 5.60s (450ms) ===
        h.kickDrop(5.60, 0.36);
        h.tone(185, 5.60, 2.3, 'sine', 0.30, { fEnd: 24, attack: 0.005 });
        h.noiseSweep(5.62, 3.4, 6400, 9200, 0.042, { noiseType: 'white', q: 0.6, atkRatio: 0.18, pan: -0.65, panEnd: 0.65, reverbSend: 0.72 });
        // Coro quente com formantes (sem órgão estridente!)
        h.warmFormantPad([174.61, 220.0, 261.63, 329.63], 5.62, 1.55, 0.50, { reverbSend: 0.78 }); // Fmaj7
        h.warmFormantPad([196.0, 246.94, 293.66, 329.63], 7.05, 1.55, 0.50, { reverbSend: 0.78 }); // G6
        h.warmFormantPad([220.0, 277.18, 329.63, 493.88], 8.48, 1.65, 0.52, { reverbSend: 0.80 }); // Amaj9
        // Melodia lenta emocionante de 6 notas tipo OST anime
        [
          { f: 659.25, t: 0.25, d: 0.72 }, { f: 783.99, t: 1.02, d: 0.68 }, { f: 880.0, t: 1.72, d: 0.82 },
          { f: 987.77, t: 2.58, d: 0.68 }, { f: 1108.73, t: 3.32, d: 0.75 }, { f: 1318.5, t: 4.05, d: 1.15 },
        ].forEach(function (n) {
          h.leadNote(n.f, 5.62 + n.t, n.d, 0.17, { type: 'triangle', vibrato: 8, filterFreq: 2600, reverbSend: 0.72, delaySend: 0.42 });
        });
      });
      return;
    }

    playSecretCutsceneAudio(false);
  }

  function playUiSound(kind) {
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime;
    try {
      const o = ac.createOscillator(), g = ac.createGain();
      const map = {
        equip: ['triangle', 587.33, 880, 0.075, 0.09, 0.012, 0.14],
        unequip: ['sine', 520, 340, 0.07, 0.07, 0.01, 0.11],
        check: ['triangle', 659.25, 987.77, 0.09, 0.095, 0.015, 0.18],
        inspect: ['sine', 740, 920, 0.055, 0.06, 0.01, 0.10],
      }[kind] || ['sine', 640, 760, 0.032, 0.045, 0.008, 0.055];
      o.type = map[0];
      o.frequency.setValueAtTime(map[1], now);
      o.frequency.exponentialRampToValueAtTime(map[2], now + map[3]);
      g.gain.setValueAtTime(EPS, now);
      g.gain.linearRampToValueAtTime(map[4], now + map[5]);
      g.gain.exponentialRampToValueAtTime(EPS, now + map[6]);
      o.connect(g); g.connect(ac.destination);
      o.start(now); o.stop(now + map[6] + 0.01);
    } catch (e) {}
  }

  function stopAmbient() {
    if (!activeAmbient) return;
    try {
      const a = activeAmbient; activeAmbient = null;
      if (a.interval) clearInterval(a.interval);
      if (a.master && ctx) a.master.gain.setTargetAtTime(EPS, ctx.currentTime, 0.08);
      setTimeout(function () {
        (a.nodes || []).forEach(function (n) {
          try { if (typeof n.stop === 'function') n.stop(); } catch (e) {}
          try { n.disconnect(); } catch (e) {}
        });
      }, 260);
    } catch (e) { activeAmbient = null; }
  }

  function startAmbient(ambientId, volume) {
    stopAmbient();
    const id = ambientId || 'off';
    currentAmbientId = id;
    if (Number.isFinite(volume)) currentVolume = Math.max(0.02, Math.min(1, volume));
    if (id === 'off') return;
    const ac = getCtx();
    if (!ac) return;
    try {
      const master = ac.createGain();
      master.gain.setValueAtTime(EPS, ac.currentTime);
      master.gain.setTargetAtTime(Math.max(EPS, currentVolume * 0.45 * (ambientDucked ? DUCK_FACTOR : 1)), ac.currentTime, 0.25);
      master.connect(ac.destination);
      const nodes = [master];
      let timerHandle = null;

      if (id === 'rain' || id === 'cafe' || id === 'fireplace') {
        const src = ac.createBufferSource();
        src.buffer = getNoiseBuffer(ac, id === 'cafe' ? 'brown' : (id === 'fireplace' ? 'fire' : 'pink'));
        src.loop = true;
        const flt = ac.createBiquadFilter();
        flt.type = id === 'rain' ? 'bandpass' : 'lowpass';
        flt.frequency.value = id === 'cafe' ? 420 : (id === 'fireplace' ? 680 : 950);
        flt.Q.value = id === 'rain' ? 0.45 : 0.7;
        src.connect(flt); flt.connect(master); src.start();
        nodes.push(src, flt);
      } else if (id === 'ocean') {
        const src = ac.createBufferSource(); src.buffer = getNoiseBuffer(ac, 'pink'); src.loop = true;
        const flt = ac.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 540; flt.Q.value = 0.65;
        const wg = ac.createGain(); wg.gain.value = 0.68;
        const lfo = ac.createOscillator(); lfo.type = 'sine'; lfo.frequency.value = 0.13;
        const lf = ac.createGain(); lf.gain.value = 340;
        const la = ac.createGain(); la.gain.value = 0.26;
        lfo.connect(lf); lf.connect(flt.frequency); lfo.connect(la); la.connect(wg.gain);
        src.connect(flt); flt.connect(wg); wg.connect(master);
        src.start(); lfo.start();
        nodes.push(src, flt, wg, lfo, lf, la);
      } else if (id === 'cp_train') {
        const src = ac.createBufferSource(); src.buffer = getNoiseBuffer(ac, 'brown'); src.loop = true;
        const flt = ac.createBiquadFilter(); flt.type = 'lowpass'; flt.frequency.value = 260;
        const rg = ac.createGain(); rg.gain.value = 0.72;
        src.connect(flt); flt.connect(rg); rg.connect(master); src.start();
        nodes.push(src, flt, rg);
        const clack = function () {
          if (!activeAmbient || activeAmbient.id !== 'cp_train' || !ctx) return;
          const t0 = ctx.currentTime;
          [0, 0.22].forEach(function (off, idx) {
            const o = ctx.createOscillator(), g = ctx.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(idx ? 66 : 78, t0 + off);
            o.frequency.exponentialRampToValueAtTime(34, t0 + off + 0.11);
            g.gain.setValueAtTime(EPS, t0 + off);
            g.gain.linearRampToValueAtTime(0.24, t0 + off + 0.015);
            g.gain.exponentialRampToValueAtTime(EPS, t0 + off + 0.14);
            o.connect(g); g.connect(master); o.start(t0 + off); o.stop(t0 + off + 0.16);
          });
        };
        clack();
        timerHandle = setInterval(clack, 1450);
      } else if (id === 'binaural14' || id === 'binaural40') {
        const beat = id === 'binaural40' ? 40 : 14, base = id === 'binaural40' ? 220 : 200;
        const m = ac.createChannelMerger(2);
        const oL = ac.createOscillator(), oR = ac.createOscillator();
        const gL = ac.createGain(), gR = ac.createGain();
        oL.type = oR.type = 'sine';
        oL.frequency.value = base; oR.frequency.value = base + beat;
        gL.gain.value = gR.gain.value = 0.22;
        oL.connect(gL); oR.connect(gR); gL.connect(m, 0, 0); gR.connect(m, 0, 1); m.connect(master);
        oL.start(); oR.start();
        nodes.push(oL, oR, gL, gR, m);
      }
      activeAmbient = { id: id, master: master, nodes: nodes, interval: timerHandle };
    } catch (e) {}
  }

  function setVolume(vol) {
    if (!Number.isFinite(vol)) return;
    currentVolume = Math.max(0.02, Math.min(1, vol));
    applyAmbientGain(false);
  }

  window.PortalFocusAudio = {
    BELLS: BELLS,
    AMBIENTS: AMBIENTS,
    playBell: playBell,
    playUnlockFanfare: playUnlockFanfare,
    playSecretCutsceneAudio: playSecretCutsceneAudio,
    playMilestoneCutsceneAudio: playMilestoneCutsceneAudio,
    stopCutsceneAudio: stopCutsceneAudio,
    duckAmbient: duckAmbient,
    playUiSound: playUiSound,
    startAmbient: startAmbient,
    stopAmbient: stopAmbient,
    setVolume: setVolume,
    isPlaying: function () { return Boolean(activeAmbient); },
    getCurrentAmbient: function () { return currentAmbientId; },
  };
})();
