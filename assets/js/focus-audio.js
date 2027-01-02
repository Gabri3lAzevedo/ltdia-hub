// assets/js/focus-audio.js — Sintetizador Web Audio API v5.9.1-cs21 (Cutscenes 2.1 Overdrive de Dopamina · 0 KB)
(function () {
  'use strict';

  const EPS = 0.0001;
  const MIN_ATTACK = 0.004;
  const MIN_RELEASE = 0.014;
  const DUCK_FACTOR = 0.14;
  const MAKEUP_GAIN = 0.95;
  const COMPRESSOR_PARAMS = {
    threshold: -10,
    knee: 10,
    ratio: 6,
    attack: 0.004,
    release: 0.14,
  };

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

  // Master bus dedicado para cutscenes: compressor -> makeup -> soft-clipper -> destination
  let cutsceneBus = null;
  let cutsceneSessionToken = 0;
  let activeCutsceneSession = null;

  // Caches por sampleRate (0 KB assets externos, zero realocações)
  const noiseBufferCache = Object.create(null);
  const reverbIrCache = Object.create(null);
  let glitchCurveCache = null;
  let softClipCurveCache = null;
  let warmSatCurveCache = null;

  function getWarmSatCurve() {
    if (warmSatCurveCache) return warmSatCurveCache;
    if (typeof Float32Array === 'undefined') return null;
    const samples = 256;
    const curve = new Float32Array(samples);
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      curve[i] = Math.tanh(x * 2.15) * 0.92;
    }
    warmSatCurveCache = curve;
    return curve;
  }

  function getGlitchCurve() {
    if (glitchCurveCache) return glitchCurveCache;
    if (typeof Float32Array === 'undefined') return null;
    const samples = 256;
    const curve = new Float32Array(samples);
    const steps = 5;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / samples - 1;
      const quantized = Math.round(x * steps) / steps;
      curve[i] = Math.max(-1, Math.min(1, quantized * 1.25));
    }
    glitchCurveCache = curve;
    return curve;
  }

  function getSoftClipCurve() {
    if (softClipCurveCache) return softClipCurveCache;
    if (typeof Float32Array === 'undefined') return null;
    const samples = 1024;
    const curve = new Float32Array(samples);
    const knee = 0.82;
    const ceiling = 0.985;
    for (let i = 0; i < samples; i++) {
      const x = (i * 2) / (samples - 1) - 1;
      const absX = Math.abs(x);
      if (absX <= knee) {
        curve[i] = x;
      } else {
        const sign = x < 0 ? -1 : 1;
        const norm = (absX - knee) / (1 - knee);
        const soft = knee + (ceiling - knee) * Math.tanh(norm * 1.25);
        curve[i] = sign * Math.min(ceiling, soft);
      }
    }
    softClipCurveCache = curve;
    return curve;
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

  function ensureCutsceneBus(ac) {
    if (cutsceneBus && cutsceneBus.ctx === ac) return cutsceneBus;
    const compressor = ac.createDynamicsCompressor();
    if (compressor.threshold) compressor.threshold.value = COMPRESSOR_PARAMS.threshold;
    if (compressor.knee) compressor.knee.value = COMPRESSOR_PARAMS.knee;
    if (compressor.ratio) compressor.ratio.value = COMPRESSOR_PARAMS.ratio;
    if (compressor.attack) compressor.attack.value = COMPRESSOR_PARAMS.attack;
    if (compressor.release) compressor.release.value = COMPRESSOR_PARAMS.release;

    const makeupGain = ac.createGain();
    makeupGain.gain.value = MAKEUP_GAIN;

    let lastNode = makeupGain;
    if (typeof ac.createWaveShaper === 'function') {
      const limiter = ac.createWaveShaper();
      const curve = getSoftClipCurve();
      if (curve) limiter.curve = curve;
      limiter.oversample = '2x';
      makeupGain.connect(limiter);
      lastNode = limiter;
    }

    compressor.connect(makeupGain);
    lastNode.connect(ac.destination);

    cutsceneBus = {
      ctx: ac,
      compressor: compressor,
      makeupGain: makeupGain,
      output: lastNode,
    };
    return cutsceneBus;
  }

  function createNoiseBuffer(ac, type) {
    const sampleRate = Math.max(8000, Math.round(ac.sampleRate || 44100));
    const length = sampleRate * 4;
    const buf = ac.createBuffer(1, length, sampleRate);
    const data = buf.getChannelData(0);
    if (type === 'white') {
      for (let i = 0; i < length; i++) {
        data[i] = (Math.random() * 2 - 1) * 0.44;
      }
    } else if (type === 'brown') {
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.02 * white) / 1.02;
        last = data[i];
        data[i] = Math.max(-1, Math.min(1, data[i] * 3.2));
      }
    } else if (type === 'fire') {
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        last = (last + 0.018 * white) / 1.018;
        let sample = last * 3.0;
        if (Math.random() < 0.00045) {
          sample += (Math.random() * 2 - 1) * 0.72;
        }
        data[i] = Math.max(-1, Math.min(1, sample));
      }
    } else {
      // 'pink'
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        const sample = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.048;
        data[i] = Math.max(-1, Math.min(1, sample));
        b6 = w * 0.115926;
      }
    }
    return buf;
  }

  function getNoiseBuffer(ac, type) {
    const t = (type === 'white' || type === 'brown' || type === 'fire') ? type : 'pink';
    const sr = Math.max(8000, Math.round(ac.sampleRate || 44100));
    if (!noiseBufferCache[sr]) noiseBufferCache[sr] = Object.create(null);
    if (!noiseBufferCache[sr][t]) {
      noiseBufferCache[sr][t] = createNoiseBuffer(ac, t);
    }
    return noiseBufferCache[sr][t];
  }

  // Impulse Response stereo procedural (2.5s catedral/cinema com damping passa-baixo progressivo)
  function getReverbImpulse(ac) {
    const sr = Math.max(8000, Math.round(ac.sampleRate || 44100));
    if (reverbIrCache[sr]) return reverbIrCache[sr];

    const durSec = 2.55;
    const length = Math.floor(sr * durSec);
    const buf = ac.createBuffer(2, length, sr);

    const erTimesMs = [11, 19, 27, 38, 51, 68];
    for (let ch = 0; ch < 2; ch++) {
      const data = buf.getChannelData(ch);
      let lp = 0;
      for (let i = 0; i < length; i++) {
        const u = i / length;
        // Decaimento suave com ataque curto de sala
        const fadeIn = i < sr * 0.008 ? i / (sr * 0.008) : 1;
        const env = fadeIn * Math.pow(1 - u, 2.75);
        // Damping progressivo: agudos morrem mais depressa que graves/médios
        const coeff = 0.24 + (1 - u) * 0.56;
        const w = Math.random() * 2 - 1;
        lp = lp + coeff * (w - lp);
        data[i] = lp * env * 0.58;
      }
      // Reflexões iniciais estéreo sutis
      for (let r = 0; r < erTimesMs.length; r++) {
        const offset = Math.floor(((erTimesMs[r] + (ch === 1 ? 4.5 : 0)) / 1000) * sr);
        if (offset < length) {
          const amp = (0.34 - r * 0.04) * (r % 2 === 0 ? 1 : -0.78);
          data[offset] += amp;
          if (offset + 1 < length) data[offset + 1] += amp * 0.45;
        }
      }
    }

    reverbIrCache[sr] = buf;
    return buf;
  }

  function applyAmbientGain(immediate) {
    if (!activeAmbient || !activeAmbient.master || !ctx) return;
    const target = Math.max(EPS, currentVolume * 0.45 * (ambientDucked ? DUCK_FACTOR : 1));
    const gParam = activeAmbient.master.gain;
    const now = ctx.currentTime;
    try {
      if (typeof gParam.cancelScheduledValues === 'function') gParam.cancelScheduledValues(now);
      if (immediate) {
        if (typeof gParam.setValueAtTime === 'function') gParam.setValueAtTime(target, now);
        else gParam.value = target;
      } else {
        const tc = ambientDucked ? 0.06 : 0.22;
        if (typeof gParam.setTargetAtTime === 'function') {
          gParam.setTargetAtTime(target, now, tc);
        } else if (typeof gParam.linearRampToValueAtTime === 'function') {
          gParam.setValueAtTime(Math.max(EPS, gParam.value || EPS), now);
          gParam.linearRampToValueAtTime(target, now + tc);
        } else {
          gParam.value = target;
        }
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
    const fade = Math.max(0.02, Math.min(0.035, fadeSec || 0.028));

    // Zerar feedbacks de delay imediatamente para não sustentar caudas após skip
    for (let i = 0; i < session.feedbackGains.length; i++) {
      const fg = session.feedbackGains[i];
      try {
        if (fg && fg.gain) {
          if (typeof fg.gain.cancelScheduledValues === 'function') fg.gain.cancelScheduledValues(now);
          fg.gain.setValueAtTime(0.0001, now);
        }
      } catch (e) {}
    }
    session.feedbackGains.length = 0;

    // Fade-out anti-click no GainNode mestre da sessão (corta dry + reverb + delay juntos)
    if (session.masterGain && session.masterGain.gain) {
      try {
        const gp = session.masterGain.gain;
        const cur = Number.isFinite(gp.value) ? Math.max(EPS, gp.value) : 1.0;
        if (typeof gp.cancelScheduledValues === 'function') gp.cancelScheduledValues(now);
        if (typeof gp.setValueAtTime === 'function') gp.setValueAtTime(cur, now);
        if (typeof gp.linearRampToValueAtTime === 'function') {
          gp.linearRampToValueAtTime(EPS, now + fade);
        } else {
          gp.value = EPS;
        }
      } catch (e) {}
    }

    // Parar todas as fontes (osciladores, LFOs e bufferSources) logo após o fade
    const stopAt = now + fade + 0.004;
    const sources = session.sources;
    session.sources = [];
    for (let i = 0; i < sources.length; i++) {
      try {
        if (typeof sources[i].stop === 'function') sources[i].stop(stopAt);
      } catch (e) {}
    }

    // Desligar todos os nós (incl. ConvolverNode, DelayNode, StereoPanner, Filtros) após fade
    const nodes = session.nodes;
    session.nodes = [];
    const disconnectAll = function () {
      for (let i = 0; i < nodes.length; i++) {
        try { if (typeof nodes[i].disconnect === 'function') nodes[i].disconnect(); } catch (e) {}
      }
      if (session.masterGain) {
        try { session.masterGain.disconnect(); } catch (e) {}
      }
      session.masterGain = null;
      session.postWetBus = null;
      session.postDelayBus = null;
      session.ctx = null;
    };

    if (fadeSec === 0) {
      disconnectAll();
    } else {
      session.cleanupTimer = setTimeout(disconnectAll, 70);
    }
  }

  function stopCutsceneAudioInternal(restoreDuck) {
    cutsceneSessionToken += 1;
    const prev = activeCutsceneSession;
    activeCutsceneSession = null;
    if (prev) teardownSession(prev, 0.028);
    if (restoreDuck) duckAmbient(false);
  }

  function stopCutsceneAudio() {
    stopCutsceneAudioInternal(true);
  }

  function createStereoDelay(ac, session, outBus, opts) {
    if (typeof ac.createDelay !== 'function') return null;
    const oCfg = opts || {};
    const timeL = Number.isFinite(oCfg.timeL) ? oCfg.timeL : 0.21;
    const timeR = Number.isFinite(oCfg.timeR) ? oCfg.timeR : 0.31;
    const fbAmt = Number.isFinite(oCfg.feedback) ? oCfg.feedback : 0.30;
    const wetAmt = Number.isFinite(oCfg.wet) ? oCfg.wet : 0.26;
    const dampFreq = Number.isFinite(oCfg.dampFreq) ? oCfg.dampFreq : 2400;

    const input = ac.createGain();
    input.gain.value = 1.0;

    const wetGain = ac.createGain();
    wetGain.gain.value = wetAmt;
    wetGain.connect(outBus);

    const dL = ac.createDelay(1.0);
    const dR = ac.createDelay(1.0);
    if (dL.delayTime) dL.delayTime.value = timeL;
    if (dR.delayTime) dR.delayTime.value = timeR;

    const fltL = ac.createBiquadFilter();
    const fltR = ac.createBiquadFilter();
    fltL.type = 'lowpass';
    fltR.type = 'lowpass';
    fltL.frequency.value = dampFreq;
    fltR.frequency.value = dampFreq;

    const fbL = ac.createGain();
    const fbR = ac.createGain();
    fbL.gain.value = fbAmt;
    fbR.gain.value = fbAmt;

    input.connect(dL);
    dL.connect(fltL);
    fltL.connect(fbL);
    fbL.connect(dR); // ping-pong L -> R
    dR.connect(fltR);
    fltR.connect(fbR);
    fbR.connect(dL); // ping-pong R -> L

    if (typeof ac.createChannelMerger === 'function') {
      const merger = ac.createChannelMerger(2);
      fltL.connect(merger, 0, 0);
      fltR.connect(merger, 0, 1);
      merger.connect(wetGain);
      session.nodes.push(merger);
    } else {
      fltL.connect(wetGain);
      fltR.connect(wetGain);
    }

    session.feedbackGains.push(fbL, fbR);
    session.nodes.push(input, wetGain, dL, dR, fltL, fltR, fbL, fbR);
    return input;
  }

  function createConvolverWet(ac, session, outBus, wetAmt) {
    if (typeof ac.createConvolver !== 'function') return null;
    const conv = ac.createConvolver();
    conv.buffer = getReverbImpulse(ac);
    const send = ac.createGain();
    send.gain.value = 1.0;
    const ret = ac.createGain();
    ret.gain.value = Number.isFinite(wetAmt) ? wetAmt : 0.34;
    send.connect(conv);
    conv.connect(ret);
    ret.connect(outBus);
    session.nodes.push(send, conv, ret);
    return send;
  }

  function createCutsceneSession(ac, token, endAtMs, fxOpts) {
    const bus = ensureCutsceneBus(ac);
    const fx = fxOpts || {};
    const sessionGain = ac.createGain();
    const now = ac.currentTime;
    sessionGain.gain.setValueAtTime(1.0, now);
    sessionGain.connect(bus.compressor);

    const session = {
      token: token,
      ctx: ac,
      baseTime: now,
      masterGain: sessionGain,
      postWetBus: null,
      postDelayBus: null,
      sources: [],
      nodes: [sessionGain],
      feedbackGains: [],
      timers: [],
      stopped: false,
      cleanupTimer: null,
    };

    // Wet buses pós-drop (100% abertos para cauda de cinema / catedral)
    session.postWetBus = createConvolverWet(ac, session, sessionGain, Number.isFinite(fx.reverbWet) ? fx.reverbWet : 0.36);
    session.postDelayBus = createStereoDelay(ac, session, sessionGain, {
      wet: Number.isFinite(fx.delayWet) ? fx.delayWet : 0.24,
      feedback: Number.isFinite(fx.delayFeedback) ? fx.delayFeedback : 0.30,
      timeL: fx.delayL || 0.21,
      timeR: fx.delayR || 0.31,
      dampFreq: fx.delayDamp || 2600,
    });

    activeCutsceneSession = session;

    // Auto-cleanup após fim da cutscene (deixa cauda respirar + repõe ambiente)
    if (Number.isFinite(endAtMs) && endAtMs > 0) {
      const tid = setTimeout(function () {
        if (session.token !== cutsceneSessionToken || session.stopped) return;
        activeCutsceneSession = null;
        teardownSession(session, 0.032);
        duckAmbient(false);
      }, endAtMs + 450);
      session.timers.push(tid);
    }

    return session;
  }

  // Sub-bus pré-drop com gate ABSOLUTO (corta dry + reverb próprio no silenceStart -> silêncio 0.000!)
  function createGatedPreBus(session, cutAtSec, preReverbWet) {
    const ac = session.ctx;
    const now = session.baseTime;

    const gate = ac.createGain();
    gate.gain.setValueAtTime(1.0, now);
    if (Number.isFinite(cutAtSec) && cutAtSec > 0.03) {
      const fadeStart = Math.max(now, now + cutAtSec - 0.025);
      const cutTime = now + cutAtSec;
      gate.gain.setValueAtTime(1.0, fadeStart);
      gate.gain.linearRampToValueAtTime(EPS, cutTime);
    }
    gate.connect(session.masterGain);
    session.nodes.push(gate);

    const dry = ac.createGain();
    dry.gain.value = 1.0;
    dry.connect(gate);
    session.nodes.push(dry);

    // Reverb dedicado ao pré-drop: entra DENTRO do mesmo gate, portanto 0.000 garantido no silêncio!
    const wet = createConvolverWet(ac, session, gate, Number.isFinite(preReverbWet) ? preReverbWet : 0.20);

    return {
      isPreBus: true,
      dry: dry,
      wet: wet,
      gate: gate,
      cutAt: cutAtSec,
    };
  }

  function makeVoiceHelpers(session) {
    const ac = session.ctx;
    const now = session.baseTime;

    function routeOutput(headNode, start, end, oCfg) {
      let node = headNode;
      if (Number.isFinite(oCfg.pan) && typeof ac.createStereoPanner === 'function') {
        const panner = ac.createStereoPanner();
        const p0 = Math.max(-1, Math.min(1, oCfg.pan));
        panner.pan.setValueAtTime(p0, start);
        if (Number.isFinite(oCfg.panEnd)) {
          panner.pan.linearRampToValueAtTime(Math.max(-1, Math.min(1, oCfg.panEnd)), end);
        }
        node.connect(panner);
        node = panner;
        session.nodes.push(panner);
      }

      const busObj = oCfg.bus;
      if (busObj && busObj.isPreBus) {
        node.connect(busObj.dry);
        const rAmt = Number.isFinite(oCfg.reverbSend) ? oCfg.reverbSend : 0.22;
        if (busObj.wet && rAmt > 0.001) {
          const rs = ac.createGain();
          rs.gain.value = rAmt;
          node.connect(rs);
          rs.connect(busObj.wet);
          session.nodes.push(rs);
        }
      } else {
        node.connect(busObj || session.masterGain);
        const rAmt = Number.isFinite(oCfg.reverbSend) ? oCfg.reverbSend : 0.35;
        if (session.postWetBus && rAmt > 0.001) {
          const rs = ac.createGain();
          rs.gain.value = rAmt;
          node.connect(rs);
          rs.connect(session.postWetBus);
          session.nodes.push(rs);
        }
        const dAmt = Number.isFinite(oCfg.delaySend) ? oCfg.delaySend : 0;
        if (session.postDelayBus && dAmt > 0.001) {
          const ds = ac.createGain();
          ds.gain.value = dAmt;
          node.connect(ds);
          ds.connect(session.postDelayBus);
          session.nodes.push(ds);
        }
      }
    }

    function tone(f, t0, dur, type, amp, opts) {
      if (session.stopped) return null;
      const oCfg = opts || {};
      const start = now + Math.max(0, t0);
      const safeDur = Math.max(0.02, dur);
      const cutAt = Number.isFinite(oCfg.cutAt)
        ? now + oCfg.cutAt
        : (oCfg.bus && oCfg.bus.isPreBus && Number.isFinite(oCfg.bus.cutAt) ? now + oCfg.bus.cutAt : Infinity);
      const end = Math.min(start + safeDur, cutAt + 0.004);
      if (end <= start + 0.006) return null;

      const osc = ac.createOscillator();
      const g = ac.createGain();
      osc.type = type || 'triangle';
      const safeF = Math.max(20, f);
      osc.frequency.setValueAtTime(safeF, start);
      if (Number.isFinite(oCfg.fEnd) && oCfg.fEnd > 0) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, oCfg.fEnd), Math.min(start + safeDur, end));
      }
      if (Number.isFinite(oCfg.detune) && oCfg.detune !== 0 && osc.detune) {
        osc.detune.setValueAtTime(oCfg.detune, start);
      }

      // LFO vibrato sutil para coros e metais quentes
      if (Number.isFinite(oCfg.vibratoDepth) && oCfg.vibratoDepth > 0 && osc.detune) {
        const lfo = ac.createOscillator();
        const lfoG = ac.createGain();
        lfo.type = 'sine';
        lfo.frequency.setValueAtTime(oCfg.vibratoRate || 5.2, start);
        lfoG.gain.setValueAtTime(oCfg.vibratoDepth, start);
        lfo.connect(lfoG);
        lfoG.connect(osc.detune);
        lfo.start(start);
        lfo.stop(end + 0.025);
        session.sources.push(lfo);
        session.nodes.push(lfo, lfoG);
      }

      const peak = Math.max(EPS * 2, amp || 0.14);
      const atk = Math.max(MIN_ATTACK, Math.min(oCfg.attack || 0.018, (end - start) * 0.35));
      const rel = Math.max(MIN_RELEASE, Math.min(oCfg.release || 0.08, (end - start) * 0.6));
      const peakT = start + atk;
      const holdT = Number.isFinite(oCfg.hold) ? Math.min(end - rel, peakT + Math.max(0, oCfg.hold)) : peakT;

      g.gain.setValueAtTime(EPS, start);
      g.gain.linearRampToValueAtTime(peak, peakT);
      if (holdT > peakT + 0.002) {
        g.gain.setValueAtTime(peak, holdT);
      }
      g.gain.exponentialRampToValueAtTime(EPS, end);

      let head = osc;
      if (oCfg.shaper && typeof ac.createWaveShaper === 'function') {
        const sh = ac.createWaveShaper();
        const curve = oCfg.shaper === 'warm' ? getWarmSatCurve() : getGlitchCurve();
        if (curve) sh.curve = curve;
        head.connect(sh);
        head = sh;
        session.nodes.push(sh);
      }

      if (Number.isFinite(oCfg.filterFreq) && oCfg.filterFreq > 0) {
        const flt = ac.createBiquadFilter();
        flt.type = oCfg.filterType || 'lowpass';
        flt.frequency.setValueAtTime(Math.max(40, oCfg.filterFreq), start);
        if (Number.isFinite(oCfg.filterEnd) && oCfg.filterEnd > 0) {
          flt.frequency.exponentialRampToValueAtTime(Math.max(40, oCfg.filterEnd), end);
        }
        if (Number.isFinite(oCfg.filterQ) && flt.Q) flt.Q.value = oCfg.filterQ;
        head.connect(flt);
        flt.connect(g);
        session.nodes.push(flt);
      } else {
        head.connect(g);
      }

      routeOutput(g, start, end, oCfg);

      osc.start(start);
      osc.stop(end + 0.025);

      session.sources.push(osc);
      session.nodes.push(osc, g);
      return osc;
    }

    function noiseSweep(t0, dur, fStart, fEnd, amp, opts) {
      if (session.stopped) return null;
      const oCfg = opts || {};
      const start = now + Math.max(0, t0);
      const safeDur = Math.max(0.02, dur);
      const cutAt = Number.isFinite(oCfg.cutAt)
        ? now + oCfg.cutAt
        : (oCfg.bus && oCfg.bus.isPreBus && Number.isFinite(oCfg.bus.cutAt) ? now + oCfg.bus.cutAt : Infinity);
      const end = Math.min(start + safeDur, cutAt + 0.004);
      if (end <= start + 0.006) return null;

      const src = ac.createBufferSource();
      src.buffer = getNoiseBuffer(ac, oCfg.noiseType || 'pink');
      if (oCfg.loop !== false) src.loop = true;

      const flt = ac.createBiquadFilter();
      flt.type = oCfg.filterType || 'bandpass';
      if (flt.Q) flt.Q.value = Number.isFinite(oCfg.q) ? oCfg.q : 1.4;
      flt.frequency.setValueAtTime(Math.max(40, fStart), start);
      if (Number.isFinite(fEnd) && fEnd > 0) {
        flt.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), end);
      }

      const peak = Math.max(EPS * 2, amp || 0.12);
      const atkRatio = Number.isFinite(oCfg.atkRatio) ? oCfg.atkRatio : 0.68;
      const atkT = start + Math.max(MIN_ATTACK, Math.min((end - start) * atkRatio, end - start - MIN_RELEASE));

      const g = ac.createGain();
      g.gain.setValueAtTime(EPS, start);
      g.gain.linearRampToValueAtTime(peak, atkT);
      g.gain.exponentialRampToValueAtTime(EPS, end);

      src.connect(flt);
      flt.connect(g);
      routeOutput(g, start, end, oCfg);

      src.start(start);
      src.stop(end + 0.025);

      session.sources.push(src);
      session.nodes.push(src, flt, g);
      return src;
    }

    // Impacto sub-bass em camadas (punch sine + sub-thump cinemático + corpo triangle + transiente)
    function subDrop(fStart, fEnd, t0, dur, amp, opts) {
      const oCfg = opts || {};
      const a = amp || 0.36;
      tone(fStart, t0, dur, 'sine', a, {
        fEnd: fEnd,
        attack: 0.004,
        hold: Math.min(0.18, dur * 0.18),
        bus: oCfg.bus,
        reverbSend: oCfg.reverbSend != null ? oCfg.reverbSend : 0.18,
      });
      if (oCfg.thump !== false) {
        tone(110, t0, 0.15, 'sine', Math.min(0.14, a * 0.28), {
          fEnd: 38,
          attack: 0.004,
          release: 0.06,
          bus: oCfg.bus,
          reverbSend: 0.10,
        });
      }
      tone(fStart * 0.5 + 32, t0, Math.min(dur, 1.35), 'triangle', a * 0.42, {
        fEnd: Math.max(24, fEnd * 0.9),
        filterFreq: 380,
        filterEnd: 110,
        attack: 0.006,
        bus: oCfg.bus,
        reverbSend: 0.14,
      });
      if (oCfg.click !== false) {
        noiseSweep(t0, 0.065, 2400, 420, a * 0.32, {
          noiseType: 'white',
          q: 1.0,
          atkRatio: 0.06,
          bus: oCfg.bus,
          reverbSend: 0.28,
        });
      }
    }

    // Camada física de impacto ("kickDrop": 140->40Hz ~190ms saturado + burst bandpass)
    function kickDrop(t0, amp, opts) {
      const oCfg = opts || {};
      const a = amp || 0.28;
      tone(oCfg.fStart || 140, t0, oCfg.dur || 0.19, 'sine', a, {
        fEnd: oCfg.fEnd || 40,
        attack: 0.004,
        release: 0.075,
        shaper: 'warm',
        bus: oCfg.bus,
        reverbSend: oCfg.reverbSend != null ? oCfg.reverbSend : 0.14,
      });
      noiseSweep(t0, 0.065, oCfg.burstF0 || 1600, oCfg.burstF1 || 360, a * 0.42, {
        noiseType: 'white',
        filterType: 'bandpass',
        q: 1.5,
        atkRatio: 0.08,
        bus: oCfg.bus,
        reverbSend: 0.22,
      });
    }

    // Coro com formantes vocais em paralelo (~600Hz + ~1100Hz + brilho sutil)
    function formantChoir(freqs, t0, dur, totalAmp, opts) {
      const oCfg = opts || {};
      const formants = oCfg.formants || [
        { f: 600, q: 3.4, g: 0.56 },
        { f: 1100, q: 3.6, g: 0.42 },
        { f: 2600, q: 2.2, g: 0.16 },
      ];
      const busIn = ac.createGain();
      busIn.gain.setValueAtTime(1.0, now + t0);
      const busOut = ac.createGain();
      busOut.gain.setValueAtTime(1.0, now + t0);
      session.nodes.push(busIn, busOut);

      for (let i = 0; i < formants.length; i++) {
        const fm = formants[i];
        const bp = ac.createBiquadFilter();
        bp.type = 'bandpass';
        bp.frequency.setValueAtTime(fm.f, now + t0);
        if (bp.Q) bp.Q.value = fm.q;
        const fg = ac.createGain();
        fg.gain.setValueAtTime(fm.g, now + t0);
        busIn.connect(bp);
        bp.connect(fg);
        fg.connect(busOut);
        session.nodes.push(bp, fg);
      }
      routeOutput(busOut, now + t0, now + t0 + dur, {
        reverbSend: oCfg.reverbSend != null ? oCfg.reverbSend : 0.80,
        delaySend: oCfg.delaySend != null ? oCfg.delaySend : 0.28,
      });

      chord(freqs, t0, dur, totalAmp, {
        stagger: oCfg.stagger != null ? oCfg.stagger : 0.028,
        detuneSpread: oCfg.detuneSpread != null ? oCfg.detuneSpread : 13,
        types: oCfg.types || ['sawtooth', 'sawtooth', 'triangle'],
        attack: oCfg.attack != null ? oCfg.attack : 0.09,
        hold: oCfg.hold != null ? oCfg.hold : 1.75,
        vibratoRate: oCfg.vibratoRate != null ? oCfg.vibratoRate : 5.0,
        vibratoDepth: oCfg.vibratoDepth != null ? oCfg.vibratoDepth : 10,
        panWidth: oCfg.panWidth != null ? oCfg.panWidth : 0.9,
        reverbSend: 0,
        delaySend: 0,
        bus: busIn,
      });
    }

    // Camada sutil de "ar" / shimmer estéreo pós-drop (míticas/lendárias/secretas)
    function airShimmer(t0, dur, amp) {
      noiseSweep(t0, dur, 6400, 9200, amp || 0.042, {
        noiseType: 'white',
        q: 0.6,
        atkRatio: 0.18,
        pan: -0.65,
        panEnd: 0.65,
        reverbSend: 0.68,
      });
    }

    // Unison detuned estereofónico (supersaw / brass / choir voice)
    function unison(f, t0, dur, amp, opts) {
      const oCfg = opts || {};
      const voices = oCfg.voices || 2;
      const spread = Number.isFinite(oCfg.spread) ? oCfg.spread : 10;
      const perV = amp / voices;
      for (let v = 0; v < voices; v++) {
        const norm = voices === 1 ? 0 : (v / (voices - 1)) * 2 - 1; // -1 .. +1
        const detune = norm * spread;
        const pan = Number.isFinite(oCfg.pan) ? oCfg.pan : norm * (oCfg.panWidth || 0.55);
        tone(f, t0, dur, oCfg.type || 'sawtooth', perV, {
          fEnd: oCfg.fEnd,
          detune: detune,
          pan: pan,
          attack: oCfg.attack,
          hold: oCfg.hold,
          release: oCfg.release,
          filterFreq: oCfg.filterFreq,
          filterEnd: oCfg.filterEnd,
          filterQ: oCfg.filterQ,
          vibratoRate: oCfg.vibratoRate,
          vibratoDepth: oCfg.vibratoDepth,
          reverbSend: oCfg.reverbSend,
          delaySend: oCfg.delaySend,
          bus: oCfg.bus,
          cutAt: oCfg.cutAt,
        });
      }
    }

    // Sino/shimmer cristalino com harmónicos FM-feel + delay estéreo
    function shimmerBell(f, t0, dur, amp, opts) {
      const oCfg = opts || {};
      const a = amp || 0.11;
      const pan = Number.isFinite(oCfg.pan) ? oCfg.pan : 0;
      const rev = oCfg.reverbSend != null ? oCfg.reverbSend : 0.62;
      const dly = oCfg.delaySend != null ? oCfg.delaySend : 0.42;
      tone(f, t0, dur, 'sine', a, { attack: 0.005, pan: pan, reverbSend: rev, delaySend: dly, bus: oCfg.bus });
      tone(f * 2.0, t0 + 0.008, dur * 0.72, 'triangle', a * 0.42, { attack: 0.005, pan: -pan * 0.6, reverbSend: rev, delaySend: dly * 0.7, bus: oCfg.bus });
      tone(f * 3.01, t0 + 0.015, dur * 0.42, 'sine', a * 0.24, { attack: 0.004, pan: pan * 0.7, reverbSend: rev, bus: oCfg.bus });
    }

    // Acorde rico normalizado com espalhamento estéreo e unison opcional
    function chord(freqs, t0, dur, totalAmp, opts) {
      const oCfg = opts || {};
      const n = freqs.length;
      if (!n) return;
      const perVoice = totalAmp / n;
      const stagger = Number.isFinite(oCfg.stagger) ? oCfg.stagger : 0.026;
      const spread = Number.isFinite(oCfg.detuneSpread) ? oCfg.detuneSpread : 8;
      const types = oCfg.types || null;
      const attack = Number.isFinite(oCfg.attack) ? oCfg.attack : 0.036;
      const lowpass = Number.isFinite(oCfg.filterFreq) ? oCfg.filterFreq : null;
      const rev = Number.isFinite(oCfg.reverbSend) ? oCfg.reverbSend : 0.56;
      const dly = Number.isFinite(oCfg.delaySend) ? oCfg.delaySend : 0.16;

      for (let i = 0; i < n; i++) {
        const type = types ? types[i % types.length] : (i % 2 === 0 ? 'triangle' : 'sine');
        const pan = n === 1 ? 0 : (((i / (n - 1)) * 2 - 1) * (oCfg.panWidth || 0.78));
        const detune = spread ? ((i % 2 === 0 ? 1 : -1) * (spread * 0.5 + (i % 3) * (spread * 0.28))) : 0;
        if (oCfg.unison && oCfg.unison > 1) {
          unison(freqs[i], t0 + i * stagger, dur, perVoice, {
            voices: oCfg.unison,
            spread: spread,
            type: type,
            pan: pan,
            attack: attack,
            hold: oCfg.hold,
            filterFreq: (type === 'sawtooth' && lowpass) ? lowpass : oCfg.allFilterFreq,
            filterEnd: oCfg.filterEnd,
            vibratoRate: oCfg.vibratoRate,
            vibratoDepth: oCfg.vibratoDepth,
            reverbSend: rev,
            delaySend: dly,
            bus: oCfg.bus,
            cutAt: oCfg.cutAt,
          });
        } else {
          tone(freqs[i], t0 + i * stagger, dur, type, perVoice, {
            attack: attack,
            hold: oCfg.hold,
            detune: detune,
            pan: pan,
            filterFreq: (type === 'sawtooth' && lowpass) ? lowpass : oCfg.allFilterFreq,
            filterEnd: oCfg.filterEnd,
            vibratoRate: oCfg.vibratoRate,
            vibratoDepth: oCfg.vibratoDepth,
            reverbSend: rev,
            delaySend: dly,
            bus: oCfg.bus,
            cutAt: oCfg.cutAt,
          });
        }
      }
    }

    // Arpejo ascendente estéreo
    function arp(freqs, t0, step, dur, perAmp, opts) {
      const oCfg = opts || {};
      for (let i = 0; i < freqs.length; i++) {
        const pan = freqs.length === 1 ? 0 : (((i % 2 === 0 ? -1 : 1) * Math.min(0.75, 0.25 + (i / freqs.length) * 0.5)));
        const t = t0 + i * step;
        if (oCfg.bell) {
          shimmerBell(freqs[i], t, dur, perAmp, { pan: pan, reverbSend: oCfg.reverbSend, delaySend: oCfg.delaySend, bus: oCfg.bus });
        } else {
          tone(freqs[i], t, dur, oCfg.type || 'triangle', perAmp, {
            attack: 0.007,
            pan: pan,
            filterFreq: oCfg.filterFreq,
            reverbSend: oCfg.reverbSend != null ? oCfg.reverbSend : 0.42,
            delaySend: oCfg.delaySend != null ? oCfg.delaySend : 0.28,
            bus: oCfg.bus,
            cutAt: oCfg.cutAt,
          });
        }
      }
    }

    return { tone: tone, noiseSweep: noiseSweep, subDrop: subDrop, kickDrop: kickDrop, formantChoir: formantChoir, airShimmer: airShimmer, unison: unison, shimmerBell: shimmerBell, chord: chord, arp: arp };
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
      if (endAtMs && (nowPerf - startPerf) > Math.max(500, endAtMs - 300)) {
        duckAmbient(false);
        return;
      }
      try {
        const session = createCutsceneSession(ac, token, endAtMs, fxOpts);
        const h = makeVoiceHelpers(session);
        buildFn(session, h);
      } catch (e) {
        duckAmbient(false);
      }
    };

    if (ac.state === 'suspended' && typeof ac.resume === 'function') {
      ac.resume().then(function () {
        if (token !== cutsceneSessionToken) return;
        if (ac.state && ac.state !== 'running') {
          duckAmbient(false);
          return;
        }
        launch();
      }).catch(function () {
        if (token === cutsceneSessionToken) duckAmbient(false);
      });
      return;
    }

    launch();
  }

  function normalizeTier(tier) {
    if (tier === 'm10') return 'm15';
    if (tier === 'm20') return 'm25';
    if (tier === 'm35') return 'm40';
    if (tier === 'm50') return 'm55';
    if (tier === 'm80') return 'm105';
    if (tier === 'm100') return 'm150';
    return tier;
  }

  function playBell(bellId, vol) {
    const ac = getCtx();
    if (!ac) return;
    const id = bellId || 'soft';
    const v = Math.max(0.05, Math.min(1, Number.isFinite(vol) ? vol : 0.45));
    const now = ac.currentTime;

    try {
      if (id === 'piano') {
        const notes = [261.63, 329.63, 392.0, 493.88, 523.25];
        notes.forEach(function (f, i) {
          const t0 = now + i * 0.085;
          const osc = ac.createOscillator();
          const osc2 = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc2.type = 'sine';
          osc.frequency.setValueAtTime(f, t0);
          osc2.frequency.setValueAtTime(f * 2, t0);
          gain.gain.setValueAtTime(EPS, t0);
          gain.gain.linearRampToValueAtTime(v * 0.15, t0 + 0.02);
          gain.gain.exponentialRampToValueAtTime(EPS, t0 + 1.9);
          osc.connect(gain);
          osc2.connect(gain);
          gain.connect(ac.destination);
          osc.start(t0);
          osc2.start(t0);
          osc.stop(t0 + 2.0);
          osc2.stop(t0 + 2.0);
        });
        return;
      }

      if (id === 'zen') {
        const notes = [392.0, 493.88, 587.33];
        notes.forEach(function (f, i) {
          const t0 = now + i * 0.14;
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'triangle';
          osc.frequency.setValueAtTime(f, t0);
          gain.gain.setValueAtTime(EPS, t0);
          gain.gain.linearRampToValueAtTime(v * 0.18, t0 + 0.04);
          gain.gain.exponentialRampToValueAtTime(EPS, t0 + 2.1);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(t0);
          osc.stop(t0 + 2.2);
        });
        return;
      }

      if (id === 'classic') {
        [0, 0.24].forEach(function (delay) {
          const t0 = now + delay;
          [880, 1760].forEach(function (f, idx) {
            const osc = ac.createOscillator();
            const gain = ac.createGain();
            osc.type = 'sine';
            osc.frequency.setValueAtTime(f, t0);
            gain.gain.setValueAtTime(EPS, t0);
            gain.gain.linearRampToValueAtTime((v * 0.22) / (idx + 1), t0 + 0.015);
            gain.gain.exponentialRampToValueAtTime(EPS, t0 + 1.0);
            osc.connect(gain);
            gain.connect(ac.destination);
            osc.start(t0);
            osc.stop(t0 + 1.05);
          });
        });
        return;
      }

      const osc = ac.createOscillator();
      const gain = ac.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(528, now);
      gain.gain.setValueAtTime(EPS, now);
      gain.gain.linearRampToValueAtTime(v * 0.25, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(EPS, now + 1.8);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 1.85);
    } catch (e) {}
  }

  function playUnlockFanfare(kind) {
    const ac = getCtx();
    if (!ac) return;
    const bus = ensureCutsceneBus(ac);
    const now = ac.currentTime;
    const v = 0.28;
    try {
      if (kind === 'secret') {
        const seq = [
          { f: 392.0, t: 0.0, d: 0.38, type: 'triangle' },
          { f: 466.16, t: 0.09, d: 0.38, type: 'triangle' },
          { f: 587.33, t: 0.18, d: 0.45, type: 'triangle' },
          { f: 783.99, t: 0.28, d: 0.80, type: 'sine' },
          { f: 1174.66, t: 0.38, d: 1.05, type: 'sine' },
        ];
        seq.forEach(function (n) {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = n.type;
          osc.frequency.setValueAtTime(n.f, now + n.t);
          g.gain.setValueAtTime(EPS, now + n.t);
          g.gain.linearRampToValueAtTime(v * 0.62, now + n.t + 0.025);
          g.gain.exponentialRampToValueAtTime(EPS, now + n.t + n.d);
          osc.connect(g);
          g.connect(bus.compressor);
          osc.start(now + n.t);
          osc.stop(now + n.t + n.d + 0.05);
        });
        return;
      }

      if (kind === 'aura67') {
        const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
        chord.forEach(function (f, i) {
          const t0 = now + i * 0.065;
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = i % 2 === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(f, t0);
          g.gain.setValueAtTime(EPS, t0);
          g.gain.linearRampToValueAtTime(0.54 / chord.length, t0 + 0.02);
          g.gain.exponentialRampToValueAtTime(EPS, t0 + 1.35);
          osc.connect(g);
          g.connect(bus.compressor);
          osc.start(t0);
          osc.stop(t0 + 1.4);
        });
        return;
      }

      const notes = [
        { f: 523.25, t: 0.0, d: 0.24 },
        { f: 659.25, t: 0.1, d: 0.26 },
        { f: 783.99, t: 0.2, d: 0.34 },
        { f: 1046.5, t: 0.32, d: 1.05 },
      ];
      notes.forEach(function (n) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.f, now + n.t);
        g.gain.setValueAtTime(EPS, now + n.t);
        g.gain.linearRampToValueAtTime(v * 0.72, now + n.t + 0.02);
        g.gain.exponentialRampToValueAtTime(EPS, now + n.t + n.d);
        osc.connect(g);
        g.connect(bus.compressor);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.06);
      });
    } catch (e) {}
  }

  // ---------------------------------------------------------------------------
  // CUTSCENES SECRETAS 2.1: secret (Fenda Dimensional) & aura67 (Astrolábio 67)
  // ---------------------------------------------------------------------------
  function playSecretCutsceneAudio(isGold) {
    if (isGold) {
      // aura67: cracks [1250, 2250, 3250], slashAt 4050, silenceStart 4450, flashAt 4920, endAt 9450
      runCutsceneWhenReady(9450, { reverbWet: 0.44, delayWet: 0.30, delayFeedback: 0.36, delayL: 0.19, delayR: 0.29 }, function (session, h) {
        const pre = createGatedPreBus(session, 4.45, 0.28);

        // Astrolábio celestial em quintas/unison + harmónicos místicos
        h.unison(65.41, 0.0, 4.40, 0.22, { voices: 2, spread: 8, fEnd: 130.81, type: 'triangle', filterFreq: 520, filterEnd: 1200, bus: pre, attack: 0.35, reverbSend: 0.30 });
        h.tone(98.0, 0.08, 4.32, 'sine', 0.16, { fEnd: 196.0, bus: pre, attack: 0.38, reverbSend: 0.28 });
        h.noiseSweep(0.15, 4.25, 360, 3400, 0.11, { noiseType: 'pink', q: 1.7, pan: -0.6, panEnd: 0.6, bus: pre, reverbSend: 0.30 });

        // Sinos do astrolábio em rotação estéreo
        const astroNotes = [739.99, 830.61, 987.77, 1108.73, 1318.5, 1479.98, 1975.53];
        [0.24, 0.72, 1.50, 2.02, 2.74, 3.55, 3.82].forEach(function (st, idx) {
          const pan = idx % 2 === 0 ? -0.58 : 0.58;
          h.shimmerBell(astroNotes[idx], st, 0.75, 0.095, { pan: pan, reverbSend: 0.42, delaySend: 0, bus: pre });
        });

        // 3 Quebras exatas [1250, 2250, 3250ms] com micro-glitches elétricos dourados
        const cracks = [1.25, 2.25, 3.25];
        const crackFreqs = [587.33, 739.99, 1174.66];
        cracks.forEach(function (ct, idx) {
          h.subDrop(145 + idx * 28, 34, ct, 0.42, 0.24 + idx * 0.03, { bus: pre, reverbSend: 0.22 });
          h.unison(crackFreqs[idx], ct, 0.56, 0.14 + idx * 0.02, { voices: 2, spread: 10, type: 'triangle', bus: pre, reverbSend: 0.38 });
          h.shimmerBell(crackFreqs[idx] * 2.0, ct + 0.02, 0.48, 0.085, { pan: idx % 2 === 0 ? -0.6 : 0.6, bus: pre, reverbSend: 0.45, delaySend: 0 });
          // Micro-glitches elétricos característicos do Easter Egg 67
          [0, 0.048, 0.098, 0.148].forEach(function (off, gIdx) {
            h.tone(gIdx % 2 === 0 ? (1760 + idx * 280) : (260 + idx * 90), ct + off, 0.042, 'square', 0.075, {
              shaper: true,
              filterFreq: 2800,
              pan: gIdx % 2 === 0 ? 0.75 : -0.75,
              bus: pre,
              attack: 0.004,
              release: 0.014,
            });
          });
        });

        // Riser duplo pré cross-slash
        h.noiseSweep(3.15, 1.26, 620, 5600, 0.16, { noiseType: 'white', q: 1.4, pan: -0.5, panEnd: 0.5, bus: pre });
        h.unison(196.0, 3.30, 1.12, 0.14, { voices: 2, spread: 12, fEnd: 783.99, type: 'sawtooth', filterFreq: 850, filterEnd: 3800, bus: pre });

        // Duplo cross-slash ressonante em X (4050ms + 4145ms) — tudo cortado em 4450ms
        h.noiseSweep(4.05, 0.28, 5200, 920, 0.18, { noiseType: 'white', q: 2.0, atkRatio: 0.14, pan: -0.9, panEnd: 0.9, bus: pre });
        h.noiseSweep(4.145, 0.26, 1500, 6200, 0.17, { noiseType: 'white', q: 2.2, atkRatio: 0.16, pan: 0.9, panEnd: -0.9, bus: pre });
        h.unison(1480, 4.05, 0.34, 0.15, { voices: 2, spread: 9, fEnd: 740, type: 'triangle', pan: -0.45, bus: pre });
        h.unison(2217.46, 4.145, 0.28, 0.13, { voices: 2, spread: 9, fEnd: 1108.73, type: 'sine', pan: 0.45, bus: pre });

        // === SILÊNCIO ABSOLUTO: 4450ms -> 4920ms (470ms) ===

        // DROP MÍTICO OURO/CIANO em 4920ms (mais corpo/punch no transiente inicial!)
        h.kickDrop(4.92, 0.28, { fStart: 155, fEnd: 40, dur: 0.20, burstF0: 2100, burstF1: 420 });
        h.subDrop(210, 26, 4.92, 2.05, 0.30, { reverbSend: 0.28 });
        h.noiseSweep(4.92, 1.85, 4800, 220, 0.15, { noiseType: 'pink', q: 0.85, atkRatio: 0.05, pan: 0, reverbSend: 0.62, delaySend: 0.22 });

        // Coro dourado 16 vozes em quintas luminosas (Sol lídio/quintas abertas — totalmente diferente de secret!)
        const goldChoir16 = [
          98.0, 146.83, 196.0, 293.66, 392.0, 440.0, 587.33, 659.25,
          739.99, 783.99, 880.0, 987.77, 1174.66, 1318.5, 1567.98, 1975.53,
        ];
        h.chord(goldChoir16, 4.94, 4.10, 0.56, {
          stagger: 0.022,
          detuneSpread: 11,
          types: ['sawtooth', 'triangle', 'sine', 'triangle'],
          filterFreq: 2500,
          filterEnd: 1350,
          attack: 0.075,
          hold: 1.65,
          vibratoRate: 5.1,
          vibratoDepth: 8,
          reverbSend: 0.78,
          delaySend: 0.32,
          panWidth: 0.92,
        });

        // Cascata dourada cintilante + motivo triunfal 6-7 + respiro final cristalino
        const goldCascade = [783.99, 1174.66, 880.0, 1318.5, 987.77, 1479.98, 1567.98, 1760.0, 1975.53, 2349.32, 2959.96];
        h.arp(goldCascade, 5.45, 0.16, 1.35, 0.095, { bell: true, reverbSend: 0.74, delaySend: 0.48 });
        h.airShimmer(5.05, 3.20, 0.04);
        h.shimmerBell(1567.98, 7.65, 1.65, 0.09, { pan: -0.4, reverbSend: 0.82, delaySend: 0.46 });
        h.shimmerBell(1975.53, 7.90, 1.55, 0.075, { pan: 0.0, reverbSend: 0.82, delaySend: 0.46 });
        h.shimmerBell(2349.32, 8.15, 1.30, 0.07, { pan: 0.4, reverbSend: 0.84, delaySend: 0.48 });
      });
      return;
    }

    // secret: cracks [1300, 2300, 3300], slashAt 4100, silenceStart 4480, flashAt 4920, endAt 9150
    runCutsceneWhenReady(9150, { reverbWet: 0.45, delayWet: 0.28, delayFeedback: 0.36, delayL: 0.23, delayR: 0.34 }, function (session, h) {
      const pre = createGatedPreBus(session, 4.48, 0.30);

      // Drone arcano profundo + vento dimensional estéreo
      h.unison(38, 0.0, 4.44, 0.25, { voices: 2, spread: 9, fEnd: 126, type: 'sine', bus: pre, attack: 0.30, reverbSend: 0.28 });
      h.unison(76, 0.06, 4.38, 0.12, { voices: 2, spread: 11, fEnd: 189, type: 'triangle', filterFreq: 480, filterEnd: 1150, bus: pre, attack: 0.35, reverbSend: 0.32 });
      h.noiseSweep(0.10, 4.34, 150, 1950, 0.115, { noiseType: 'pink', q: 1.9, pan: 0.6, panEnd: -0.6, bus: pre, reverbSend: 0.32 });

      // Sonar dimensional com eco estéreo
      const sonarFreqs = [493.88, 622.25, 739.99, 987.77];
      [0.22, 0.88, 1.72, 2.75].forEach(function (st, idx) {
        const f = sonarFreqs[idx];
        const pan = idx % 2 === 0 ? -0.52 : 0.52;
        h.tone(f, st, 0.72, 'sine', 0.11 + idx * 0.012, { pan: pan, bus: pre, attack: 0.01, reverbSend: 0.45 });
        h.tone(f * 1.5, st + 0.04, 0.52, 'triangle', 0.055, { pan: -pan, bus: pre, attack: 0.01 });
        h.tone(f, st + 0.26, 0.48, 'sine', 0.048, { pan: -pan * 0.7, bus: pre, attack: 0.01, reverbSend: 0.42 });
      });

      // 3 Quebras cristalinas cada vez mais violentas [1300, 2300, 3300ms]
      const cracks = [1.30, 2.30, 3.30];
      const crackNotes = [440.0, 587.33, 880.0];
      cracks.forEach(function (ct, idx) {
        h.subDrop(115 + idx * 24, 28, ct, 0.48, 0.25 + idx * 0.03, { bus: pre, reverbSend: 0.25 });
        h.unison(crackNotes[idx], ct, 0.58, 0.13 + idx * 0.025, { voices: 2, spread: 12, type: 'triangle', bus: pre, reverbSend: 0.42 });
        h.shimmerBell(crackNotes[idx] * 2.02, ct + 0.015, 0.48, 0.085, { pan: idx % 2 === 0 ? 0.65 : -0.65, bus: pre, reverbSend: 0.46, delaySend: 0 });
      });

      // Riser duplo tenso
      h.noiseSweep(3.10, 1.35, 380, 5200, 0.16, { noiseType: 'pink', q: 1.3, bus: pre });
      h.unison(146.83, 3.38, 1.07, 0.14, { voices: 2, spread: 14, fEnd: 587.33, type: 'sawtooth', filterFreq: 720, filterEnd: 3400, bus: pre });

      // Slash metálico dimensional em 4100ms (cortado limpo em 4480ms)
      h.noiseSweep(4.10, 0.34, 5800, 980, 0.19, { noiseType: 'white', q: 2.1, atkRatio: 0.12, pan: -0.95, panEnd: 0.95, bus: pre });
      h.unison(2093.0, 4.10, 0.34, 0.14, { voices: 2, spread: 11, fEnd: 659.25, type: 'sawtooth', filterFreq: 3800, bus: pre });
      h.tone(3135.96, 4.11, 0.25, 'triangle', 0.095, { fEnd: 1046.5, bus: pre });

      // === SILÊNCIO ABSOLUTO: 4480ms -> 4920ms (440ms) ===

      // DROP SÍSMICO + CORO VIOLETA 16 VOZES + CASCATA HARPA CATEDRAL em 4920ms
      h.kickDrop(4.92, 0.26, { fStart: 138, fEnd: 34, dur: 0.24, burstF0: 1400, burstF1: 280 });
      h.subDrop(185, 22, 4.92, 2.45, 0.36, { reverbSend: 0.30 });
      h.tone(52, 4.92, 2.20, 'sine', 0.14, { fEnd: 26, attack: 0.015, shaper: 'warm', reverbSend: 0.22 });
      h.noiseSweep(4.92, 1.85, 4200, 180, 0.15, { noiseType: 'pink', q: 0.85, atkRatio: 0.05, reverbSend: 0.66, delaySend: 0.20 });

      const violetChoir16 = [
        73.42, 110.0, 146.83, 220.0, 293.66, 369.99, 440.0, 554.37,
        659.25, 739.99, 880.0, 1108.73, 1318.5, 1479.98, 1760.0, 2217.46,
      ];
      h.chord(violetChoir16, 4.94, 4.0, 0.56, {
        stagger: 0.025,
        detuneSpread: 12,
        types: ['sawtooth', 'triangle', 'sine', 'triangle'],
        filterFreq: 2150,
        filterEnd: 1100,
        attack: 0.085,
        hold: 1.6,
        vibratoRate: 4.9,
        vibratoDepth: 9,
        reverbSend: 0.80,
        delaySend: 0.30,
        panWidth: 0.92,
      });

      const harp = [880.0, 1108.73, 1318.5, 1479.98, 1760.0, 2217.46, 2637.02, 2959.96, 3520.0];
      h.arp(harp, 5.50, 0.18, 1.45, 0.095, { bell: true, reverbSend: 0.78, delaySend: 0.50 });
      h.airShimmer(5.05, 3.05, 0.04);
      h.shimmerBell(1174.66, 7.35, 1.65, 0.085, { pan: -0.45, reverbSend: 0.84, delaySend: 0.48 });
      h.shimmerBell(1479.98, 7.62, 1.50, 0.072, { pan: 0.45, reverbSend: 0.84, delaySend: 0.48 });
      h.shimmerBell(1760.0, 7.88, 1.25, 0.068, { pan: 0.0, reverbSend: 0.84, delaySend: 0.46 });
    });
  }

  // ---------------------------------------------------------------------------
  // CUTSCENES DE MARCOS 2.1 (10 tiers sincronizados ao milissegundo)
  // ---------------------------------------------------------------------------
  function playMilestoneCutsceneAudio(rawTier) {
    const tier = normalizeTier(rawTier);

    if (tier === 'secret') {
      playSecretCutsceneAudio(false);
      return;
    }
    if (tier === 'aura67') {
      playSecretCutsceneAudio(true);
      return;
    }

    if (tier === 'm5') {
      // silenceStart: 1200, flashAt: 1450, endAt: 3850 — 1.ª Faísca elétrica
      runCutsceneWhenReady(3850, { reverbWet: 0.28, delayWet: 0.22, delayFeedback: 0.28 }, function (session, h) {
        const pre = createGatedPreBus(session, 1.20, 0.18);
        h.tone(65.41, 0.02, 1.15, 'sine', 0.18, { fEnd: 130.81, bus: pre, attack: 0.16 });
        h.noiseSweep(0.02, 1.16, 750, 5600, 0.13, { noiseType: 'white', q: 2.5, pan: -0.6, panEnd: 0.6, bus: pre });
        h.unison(261.63, 0.12, 1.05, 0.12, { voices: 2, spread: 9, fEnd: 1046.5, type: 'triangle', bus: pre, attack: 0.08 });
        [
          { t: 0.14, f0: 1580, f1: 420, p: -0.6 },
          { t: 0.42, f0: 2150, f1: 580, p: 0.6 },
          { t: 0.68, f0: 2800, f1: 720, p: -0.4 },
          { t: 0.90, f0: 3650, f1: 920, p: 0.4 },
        ].forEach(function (z) {
          h.tone(z.f0, z.t, 0.11, 'sawtooth', 0.11, {
            fEnd: z.f1, pan: z.p, filterType: 'bandpass', filterFreq: 1950, filterQ: 2.2, bus: pre, attack: 0.004, release: 0.02,
          });
        });

        // === SILÊNCIO: 1200ms -> 1450ms (250ms) ===

        h.subDrop(210, 48, 1.45, 0.72, 0.30, { reverbSend: 0.24 });
        h.noiseSweep(1.45, 0.18, 4800, 1200, 0.16, { noiseType: 'white', filterType: 'highpass', q: 1.0, atkRatio: 0.08, reverbSend: 0.42 });
        h.chord([329.63, 493.88, 659.25, 987.77, 1318.5, 1479.98, 1661.22], 1.46, 2.0, 0.46, {
          stagger: 0.018, unison: 2, detuneSpread: 7, types: ['triangle', 'sine'], reverbSend: 0.56, delaySend: 0.30,
        });
        h.arp([1975.53, 2637.02, 3322.44], 1.72, 0.16, 0.92, 0.085, { bell: true, reverbSend: 0.65, delaySend: 0.44 });
      });
      return;
    }

    if (tier === 'm15') {
      // silenceStart: 1550, flashAt: 1850, endAt: 4450 — Sintra esmeralda
      runCutsceneWhenReady(4450, { reverbWet: 0.34, delayWet: 0.24, delayFeedback: 0.30 }, function (session, h) {
        const pre = createGatedPreBus(session, 1.55, 0.26);
        h.noiseSweep(0.03, 1.50, 320, 1850, 0.165, { noiseType: 'pink', q: 0.72, pan: -0.7, panEnd: 0.7, bus: pre });
        h.noiseSweep(0.08, 1.44, 1800, 3800, 0.075, { noiseType: 'white', q: 0.6, pan: 0.65, panEnd: -0.65, bus: pre });
        h.tone(98.0, 0.10, 1.42, 'sine', 0.14, { fEnd: 146.83, bus: pre, attack: 0.22 });
        // Gotas harmónicas + arpejo crescente
        [
          { t: 0.16, f0: 783.99, f1: 1046.5, p: -0.55 },
          { t: 0.48, f0: 987.77, f1: 1318.5, p: 0.55 },
          { t: 0.78, f0: 1174.66, f1: 1567.98, p: -0.35 },
          { t: 1.08, f0: 1318.5, f1: 1760.0, p: 0.35 },
          { t: 1.32, f0: 1567.98, f1: 1975.53, p: 0 },
        ].forEach(function (d) {
          h.tone(d.f0, d.t, 0.20, 'sine', 0.115, { fEnd: d.f1, pan: d.p, bus: pre, attack: 0.005, reverbSend: 0.42 });
        });

        // === SILÊNCIO: 1550ms -> 1850ms (300ms) ===

        h.subDrop(145, 52, 1.85, 1.05, 0.26, { click: false, thump: false, reverbSend: 0.28 });
        // Chuva / brisa suave de Sintra a assentar no pós-drop
        h.noiseSweep(1.85, 2.35, 1150, 580, 0.085, { noiseType: 'pink', q: 0.65, atkRatio: 0.12, pan: -0.55, panEnd: 0.55, reverbSend: 0.55 });
        h.chord([196.0, 293.66, 392.0, 493.88, 587.33, 739.99, 880.0, 1174.66], 1.86, 2.35, 0.48, {
          stagger: 0.028, unison: 2, detuneSpread: 8, types: ['sine', 'triangle'], attack: 0.032, hold: 0.75, reverbSend: 0.64, delaySend: 0.30,
        });
        h.arp([1174.66, 1479.98, 1760.0, 2349.32, 2959.96], 2.22, 0.18, 1.25, 0.085, { bell: true, reverbSend: 0.70, delaySend: 0.44 });
      });
      return;
    }

    if (tier === 'perfect20') {
      // silenceStart: 1350, flashAt: 1650, endAt: 4650 — Lock-in precisão + carimbo metálico + fanfarra 20/20
      runCutsceneWhenReady(4650, { reverbWet: 0.34, delayWet: 0.26, delayFeedback: 0.30 }, function (session, h) {
        const pre = createGatedPreBus(session, 1.35, 0.20);
        h.unison(330, 0.04, 1.28, 0.11, { voices: 2, spread: 7, fEnd: 1760, type: 'sine', bus: pre, attack: 0.05 });
        // Bips de radar acelerando
        [0.10, 0.36, 0.58, 0.76, 0.91, 1.04, 1.15, 1.24].forEach(function (t, i) {
          const f = 1174.66 * Math.pow(1.09, i);
          h.tone(f, t, 0.065, 'triangle', 0.115 + i * 0.008, { pan: i % 2 === 0 ? -0.45 : 0.45, bus: pre, attack: 0.004, release: 0.015 });
          h.noiseSweep(t, 0.032, 2600, 4200, 0.085, { noiseType: 'white', filterType: 'highpass', q: 1.5, atkRatio: 0.1, bus: pre });
        });

        // === SILÊNCIO: 1350ms -> 1650ms (300ms) ===

        h.subDrop(185, 42, 1.65, 0.95, 0.31, { reverbSend: 0.26 });
        // Carimbo metálico ressonante
        [1240, 2710, 3890].forEach(function (f, i) {
          h.tone(f, 1.65, 0.22 - i * 0.04, i === 0 ? 'triangle' : 'sine', 0.085 - i * 0.015, { reverbSend: 0.55 });
        });
        h.chord([261.63, 392.0, 523.25, 659.25, 783.99, 987.77, 1174.66, 1567.98], 1.68, 2.45, 0.50, {
          stagger: 0.025, unison: 2, detuneSpread: 7, types: ['triangle', 'sine', 'sawtooth'], filterFreq: 2500, hold: 0.85, reverbSend: 0.62, delaySend: 0.32,
        });
        h.arp([1567.98, 2093.0, 2637.02, 3135.96], 2.18, 0.16, 1.15, 0.09, { bell: true, reverbSend: 0.68, delaySend: 0.44 });
      });
      return;
    }

    if (tier === 'm25') {
      // silenceStart: 2350, flashAt: 2680, endAt: 5850 — Expresso CP
      runCutsceneWhenReady(5850, { reverbWet: 0.36, delayWet: 0.26, delayFeedback: 0.32 }, function (session, h) {
        const pre = createGatedPreBus(session, 2.35, 0.24);
        h.noiseSweep(0.04, 2.28, 140, 1450, 0.145, { noiseType: 'pink', q: 1.2, pan: -0.7, panEnd: 0.7, bus: pre });
        h.tone(55, 0.06, 2.25, 'sine', 0.17, { fEnd: 110, bus: pre, attack: 0.20 });

        // Carris "ta-dam" a acelerar ao longo do túnel
        [0.10, 0.52, 0.88, 1.20, 1.48, 1.72, 1.94, 2.12].forEach(function (t0, i) {
          h.tone(82 + i * 2, t0, 0.11, 'triangle', 0.145, { fEnd: 36, pan: i % 2 === 0 ? -0.35 : 0.35, bus: pre, attack: 0.005 });
          h.tone(68 + i * 2, t0 + 0.09, 0.10, 'triangle', 0.12, { fEnd: 32, pan: i % 2 === 0 ? 0.35 : -0.35, bus: pre, attack: 0.005 });
        });

        // Buzina CP dual-tone épica e encorpada (D#4 + G4 unison)
        h.unison(311.13, 1.56, 0.76, 0.18, { voices: 2, spread: 9, type: 'sawtooth', filterFreq: 1250, filterEnd: 1850, pan: -0.28, bus: pre, attack: 0.042, hold: 0.46 });
        h.unison(392.0, 1.56, 0.76, 0.155, { voices: 2, spread: 9, type: 'sawtooth', filterFreq: 1320, filterEnd: 1920, pan: 0.28, bus: pre, attack: 0.042, hold: 0.46 });

        // === SILÊNCIO: 2350ms -> 2680ms (330ms) ===

        // Passagem subsónica Doppler nítida + ronco pesado L->R do comboio
        h.kickDrop(2.68, 0.25, { fStart: 140, fEnd: 38, dur: 0.20, burstF0: 1200, burstF1: 280 });
        h.subDrop(185, 32, 2.68, 1.35, 0.28, { reverbSend: 0.26 });
        h.tone(72, 2.68, 1.15, 'sawtooth', 0.11, { fEnd: 38, filterFreq: 240, filterEnd: 90, shaper: 'warm', pan: -0.92, panEnd: 0.92, attack: 0.012, reverbSend: 0.24 });
        h.noiseSweep(2.68, 1.15, 340, 120, 0.12, { noiseType: 'brown', filterType: 'lowpass', q: 0.8, atkRatio: 0.08, pan: -0.92, panEnd: 0.92, reverbSend: 0.32 });
        h.tone(172, 2.68, 0.58, 'sawtooth', 0.085, { fEnd: 74, filterFreq: 950, filterEnd: 260, pan: -0.85, panEnd: 0.85, attack: 0.008, reverbSend: 0.35 });
        h.noiseSweep(2.68, 1.35, 3600, 155, 0.15, { noiseType: 'pink', q: 0.95, atkRatio: 0.05, pan: -0.88, panEnd: 0.88, reverbSend: 0.58 });
        h.chord([130.81, 196.0, 261.63, 329.63, 392.0, 493.88, 587.33, 783.99, 1046.5], 2.70, 2.75, 0.50, {
          stagger: 0.028, unison: 2, detuneSpread: 8, types: ['triangle', 'sine', 'sawtooth'], filterFreq: 2400, hold: 1.0, reverbSend: 0.62, delaySend: 0.34,
        });
        h.arp([1046.5, 1318.5, 1567.98, 2093.0], 3.35, 0.18, 1.15, 0.085, { bell: true, reverbSend: 0.68, delaySend: 0.46 });
      });
      return;
    }

    if (tier === 'm40') {
      // silenceStart: 2900, flashAt: 3250, endAt: 6450 — Synthwave 84
      runCutsceneWhenReady(6450, { reverbWet: 0.40, delayWet: 0.30, delayFeedback: 0.35, delayL: 0.20, delayR: 0.30 }, function (session, h) {
        const pre = createGatedPreBus(session, 2.90, 0.26);
        // Baixo sawtooth pulsante oitavado (Am -> F -> G -> C)
        const roots = [55, 110, 55, 110, 43.65, 87.31, 43.65, 87.31, 49, 98, 49, 98, 65.41, 130.81, 65.41, 130.81];
        roots.forEach(function (f, i) {
          const t0 = 0.05 + i * 0.175;
          h.unison(f, t0, 0.155, 0.14, { voices: 2, spread: 7, type: 'sawtooth', filterFreq: 420 + i * 95, bus: pre, attack: 0.006 });
        });
        // Arpejo retrowave 16ths acelerando
        const arpNotes = [440, 554.37, 659.25, 880, 1108.73, 1318.5, 1760, 1318.5, 1760, 2217.46];
        h.arp(arpNotes, 0.45, 0.22, 0.36, 0.095, { type: 'sawtooth', filterFreq: 2400, reverbSend: 0.38, delaySend: 0, bus: pre });
        h.noiseSweep(1.30, 1.56, 300, 4400, 0.15, { noiseType: 'pink', q: 1.2, bus: pre });

        // === SILÊNCIO: 2900ms -> 3250ms (350ms) ===

        // Drop synthwave colossal: kickDrop + SNARE GATED anos 80 + supersaw agressiva (±18 cents)
        h.kickDrop(3.25, 0.30, { fStart: 145, fEnd: 40, dur: 0.19, burstF0: 1900, burstF1: 420 });
        h.subDrop(165, 34, 3.25, 1.35, 0.26, { reverbSend: 0.24 });
        // Snare gated 80s (corpo seco + white noise com gate abrupto em +160ms)
        h.tone(198, 3.25, 0.13, 'triangle', 0.14, { fEnd: 92, attack: 0.004, release: 0.045, reverbSend: 0.42 });
        h.noiseSweep(3.25, 0.165, 2200, 4800, 0.22, { noiseType: 'white', filterType: 'bandpass', q: 0.75, atkRatio: 0.04, reverbSend: 0.78 });
        h.chord([110.0, 164.81, 220.0, 277.18, 329.63, 415.30, 493.88, 659.25, 880.0], 3.27, 2.85, 0.48, {
          stagger: 0.016, unison: 3, detuneSpread: 18, types: ['sawtooth', 'sawtooth', 'triangle'], filterFreq: 3100, filterEnd: 960,
          attack: 0.025, hold: 1.2, vibratoRate: 5.2, vibratoDepth: 8, reverbSend: 0.68, delaySend: 0.38,
        });
        h.arp([880, 1108.73, 1318.5, 1760, 1318.5, 2217.46], 3.92, 0.20, 0.85, 0.09, { bell: true, reverbSend: 0.68, delaySend: 0.48 });
      });
      return;
    }

    if (tier === 'm55') {
      // silenceStart: 3550, flashAt: 3980, endAt: 7450 — Supernova
      runCutsceneWhenReady(7450, { reverbWet: 0.44, delayWet: 0.28, delayFeedback: 0.34 }, function (session, h) {
        const pre = createGatedPreBus(session, 3.55, 0.28);
        h.unison(40, 0.04, 3.48, 0.24, { voices: 2, spread: 9, fEnd: 138, type: 'sine', bus: pre, attack: 0.26 });
        h.unison(80, 0.08, 3.44, 0.13, { voices: 2, spread: 11, fEnd: 207, type: 'triangle', filterFreq: 520, filterEnd: 1200, bus: pre, attack: 0.28 });
        h.noiseSweep(0.20, 3.32, 160, 4200, 0.155, { noiseType: 'pink', q: 1.6, pan: -0.65, panEnd: 0.65, bus: pre });

        // 4 pulsos gravitacionais cada vez mais rápidos e intensos
        [0.42, 1.38, 2.24, 2.96].forEach(function (t0, idx) {
          h.subDrop(88 + idx * 24, 30, t0, 0.52, 0.22 + idx * 0.025, { click: false, bus: pre, reverbSend: 0.24 });
          h.unison(369.99 * Math.pow(1.14, idx), t0 + 0.03, 0.55, 0.12 + idx * 0.02, { voices: 2, spread: 10, type: 'triangle', bus: pre });
        });

        // === SILÊNCIO ABISMAL: 3550ms -> 3980ms (430ms) ===

        // Boom sub-grave sísmico longo de supernova + kickDrop
        h.kickDrop(3.98, 0.28, { fStart: 142, fEnd: 34, dur: 0.22, burstF0: 1500, burstF1: 280 });
        h.subDrop(165, 22, 3.98, 2.75, 0.36, { reverbSend: 0.34 });
        h.tone(48, 3.98, 2.55, 'sine', 0.15, { fEnd: 24, attack: 0.018, shaper: 'warm', reverbSend: 0.26 });
        h.noiseSweep(3.98, 1.95, 3800, 145, 0.16, { noiseType: 'pink', q: 0.85, atkRatio: 0.05, reverbSend: 0.68 });
        h.chord([146.83, 220.0, 293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66, 1479.98], 4.00, 3.15, 0.54, {
          stagger: 0.026, unison: 2, detuneSpread: 11, types: ['sawtooth', 'triangle', 'sine'], filterFreq: 2350, filterEnd: 1150,
          attack: 0.055, hold: 1.35, vibratoRate: 4.8, vibratoDepth: 7, reverbSend: 0.76, delaySend: 0.34,
        });
        h.arp([1479.98, 1760.0, 2349.32, 2959.96, 3520.0], 4.65, 0.22, 1.25, 0.09, { bell: true, reverbSend: 0.76, delaySend: 0.48 });
      });
      return;
    }

    if (tier === 'champion') {
      // silenceStart: 2300, flashAt: 2650, endAt: 6250 — Novo Campeão (1.º Lugar)
      runCutsceneWhenReady(6250, { reverbWet: 0.40, delayWet: 0.24, delayFeedback: 0.30 }, function (session, h) {
        const pre = createGatedPreBus(session, 2.30, 0.26);
        // Rufar timpani seco/real crescente (135->52Hz + transiente de pele)
        [0.08, 0.44, 0.76, 1.02, 1.26, 1.46, 1.64, 1.80, 1.94, 2.06, 2.16].forEach(function (t0, i) {
          const p = i % 2 === 0 ? -0.35 : 0.35;
          h.tone(135 + i * 3, t0, 0.20, 'sine', 0.135 + i * 0.012, { fEnd: 52, pan: p, bus: pre, attack: 0.004, release: 0.07 });
          h.noiseSweep(t0, 0.028, 950, 380, 0.075 + i * 0.005, { noiseType: 'white', filterType: 'bandpass', q: 1.8, atkRatio: 0.08, pan: p, bus: pre });
        });
        // Chamada de metais heroica com ataque brassy (filtro abre rápido)
        [
          { f: 196.0, t: 0.22, d: 0.46 },
          { f: 261.63, t: 0.68, d: 0.46 },
          { f: 329.63, t: 1.12, d: 0.48 },
          { f: 392.0, t: 1.56, d: 0.70 },
        ].forEach(function (n) {
          h.unison(n.f, n.t, n.d, 0.155, { voices: 2, spread: 8, type: 'sawtooth', filterFreq: 520, filterEnd: 2900, bus: pre, attack: 0.022 });
        });
        h.noiseSweep(0.95, 1.32, 3400, 6800, 0.11, { noiseType: 'white', filterType: 'highpass', q: 0.8, bus: pre });

        // === SILÊNCIO: 2300ms -> 2650ms (350ms) ===

        h.kickDrop(2.65, 0.28, { fStart: 138, fEnd: 46, dur: 0.20, burstF0: 1500, burstF1: 360 });
        h.subDrop(165, 36, 2.65, 1.35, 0.28, { reverbSend: 0.28 });
        h.noiseSweep(2.65, 0.90, 3800, 820, 0.14, { noiseType: 'white', q: 0.8, atkRatio: 0.06, reverbSend: 0.64 });
        h.chord([130.81, 196.0, 261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5], 2.67, 3.10, 0.50, {
          stagger: 0.022, unison: 2, detuneSpread: 9, types: ['sawtooth', 'sawtooth', 'triangle'], filterFreq: 480, filterEnd: 3400,
          attack: 0.028, hold: 1.35, vibratoRate: 5.0, vibratoDepth: 6, reverbSend: 0.70, delaySend: 0.26,
        });
        // Floreado triunfal + cascata dourada de vitória
        h.unison(587.33, 3.15, 0.26, 0.13, { voices: 2, spread: 7, type: 'sawtooth', filterFreq: 2100, attack: 0.015 });
        h.unison(1046.5, 3.40, 1.35, 0.16, { voices: 2, spread: 8, type: 'triangle', attack: 0.02, hold: 0.55 });
        h.arp([1318.5, 1567.98, 2093.0, 2637.02, 3135.96], 3.72, 0.18, 1.15, 0.09, { bell: true, reverbSend: 0.72, delaySend: 0.44 });
      });
      return;
    }

    if (tier === 'm67') {
      // Fake-out clássico Stor 67:
      // fakeEnd: 1650, glitchStart: 1850, glitchIntensify: 2650, silenceStart: 3850, flashAt: 4220, endAt: 8450
      runCutsceneWhenReady(8450, { reverbWet: 0.44, delayWet: 0.30, delayFeedback: 0.36, delayL: 0.18, delayR: 0.28 }, function (session, h) {
        const pre = createGatedPreBus(session, 3.85, 0.24);

        // 0..1650ms: intro 100% ENGANADORA igual a marco comum (m15)
        h.noiseSweep(0.03, 1.58, 260, 1550, 0.11, { noiseType: 'pink', q: 0.85, bus: pre });
        h.tone(98.0, 0.10, 1.50, 'sine', 0.12, { fEnd: 146.83, bus: pre, attack: 0.20 });
        [
          { t: 0.16, f0: 523.25, f1: 523.25 },
          { t: 0.54, f0: 659.25, f1: 659.25 },
          { t: 0.94, f0: 783.99, f1: 783.99 },
          { t: 1.32, f0: 1046.5, f1: 1046.5 },
        ].forEach(function (n) {
          h.tone(n.f0, n.t, 0.42, 'sine', 0.13, { bus: pre, attack: 0.015 });
          h.tone(n.f0 * 2, n.t + 0.01, 0.32, 'triangle', 0.045, { bus: pre, attack: 0.01 });
        });

        // 1650..1815ms: TRAVÃO / TAPE-STOP bem audível + micro-silêncio 30ms (1815..1845ms) + estalo de fita em 1848ms!
        h.unison(1046.5, 1.65, 0.162, 0.20, { voices: 2, spread: 18, fEnd: 58, type: 'sawtooth', filterFreq: 2800, filterEnd: 240, bus: pre, attack: 0.004, release: 0.014 });
        h.tone(523.25, 1.65, 0.16, 'square', 0.14, { fEnd: 42, shaper: true, bus: pre, attack: 0.004, release: 0.014 });
        h.noiseSweep(1.655, 0.155, 3400, 220, 0.16, { noiseType: 'white', q: 1.6, bus: pre, cutAt: 1.815 });
        // Estalo seco de fita mesmo antes do glitchStart (1850ms)
        h.noiseSweep(1.844, 0.024, 2900, 680, 0.18, { noiseType: 'white', filterType: 'bandpass', q: 1.8, atkRatio: 0.1, bus: pre });
        h.tone(185, 1.844, 0.026, 'square', 0.13, { fEnd: 55, shaper: true, bus: pre, attack: 0.004, release: 0.010 });

        // 1850..2650ms: corrupção glitch CRT a acordar
        const glitchA = [1.85, 2.04, 2.20, 2.34, 2.46, 2.57];
        glitchA.forEach(function (gt, i) {
          h.tone(i % 2 === 0 ? (115 + i * 22) : (1280 - i * 65), gt, 0.085, 'square', 0.115 + i * 0.008, {
            shaper: true, pan: i % 2 === 0 ? -0.75 : 0.75, filterFreq: 2400, bus: pre, attack: 0.004, release: 0.014,
          });
        });

        // 2650..3850ms: FRENESI CRT + riser ameaçador acelerando -> corte em 3850ms!
        const glitchB = [2.66, 2.80, 2.93, 3.04, 3.15, 3.24, 3.33, 3.41, 3.48, 3.55, 3.61, 3.67, 3.72, 3.77];
        glitchB.forEach(function (gt, i) {
          const f = i % 3 === 0 ? (195 + i * 19) : (i % 3 === 1 ? (1650 - i * 48) : (420 + i * 55));
          h.tone(f, gt, 0.068, i % 2 === 0 ? 'square' : 'sawtooth', 0.125 + i * 0.004, {
            shaper: true, pan: i % 2 === 0 ? 0.85 : -0.85, filterFreq: 2800, bus: pre, attack: 0.004, release: 0.012,
          });
        });
        h.unison(58, 1.95, 1.88, 0.18, { voices: 2, spread: 14, fEnd: 290, type: 'sawtooth', filterFreq: 380, filterEnd: 2800, bus: pre });
        h.noiseSweep(2.55, 1.28, 600, 6200, 0.165, { noiseType: 'white', q: 1.5, pan: -0.7, panEnd: 0.7, bus: pre });

        // === SILÊNCIO MORTO ABSOLUTO: 3850ms -> 4220ms (370ms) ===

        // MEGA DROP MÍTICO OURO/CIANO em 4220ms: 0.9s inicial sujo/bitcrushed + baixo distorcido -> abre no brilho mítico!
        h.kickDrop(4.22, 0.30, { fStart: 150, fEnd: 36, dur: 0.22, burstF0: 2400, burstF1: 380 });
        h.subDrop(215, 25, 4.22, 1.95, 0.28, { reverbSend: 0.28 });
        // Baixo distorcido + transiente bitcrushed nos primeiros ~0.9s (4.22..5.12s)
        h.unison(65.41, 4.22, 0.90, 0.16, { voices: 2, spread: 14, fEnd: 49.0, type: 'sawtooth', shaper: true, filterFreq: 780, filterEnd: 280, attack: 0.005, reverbSend: 0.30 });
        h.tone(196.0, 4.22, 0.35, 'square', 0.09, { fEnd: 98.0, shaper: true, filterFreq: 2200, attack: 0.004, release: 0.08, reverbSend: 0.35 });
        h.noiseSweep(4.22, 1.75, 4200, 180, 0.15, { noiseType: 'pink', q: 0.85, atkRatio: 0.05, reverbSend: 0.66 });
        h.chord([98.0, 146.83, 196.0, 293.66, 392.0, 493.88, 587.33, 739.99, 880.0, 1174.66, 1567.98, 1975.53], 4.56, 3.55, 0.50, {
          stagger: 0.024, unison: 2, detuneSpread: 11, types: ['sawtooth', 'triangle', 'sine'], filterFreq: 2650, filterEnd: 1250,
          attack: 0.22, hold: 1.40, vibratoRate: 5.0, vibratoDepth: 7, reverbSend: 0.78, delaySend: 0.36,
        });
        h.arp([783.99, 987.77, 1174.66, 1567.98, 1760.0, 1975.53, 2349.32, 3135.96], 4.95, 0.19, 1.35, 0.095, { bell: true, reverbSend: 0.74, delaySend: 0.48 });
        h.airShimmer(4.32, 2.85, 0.038);
      });
      return;
    }

    if (tier === 'm105') {
      // lights: [380, 1080, 1780, 2480, 3180], silenceStart: 4050, lightsOutAt: 4450, flashAt: 4950, endAt: 8950
      runCutsceneWhenReady(8950, { reverbWet: 0.42, delayWet: 0.26, delayFeedback: 0.32 }, function (session, h) {
        const preLights = createGatedPreBus(session, 4.05, 0.22);
        // 5 bips graves/tensão exatos
        [0.38, 1.08, 1.78, 2.48, 3.18].forEach(function (bt, i) {
          h.unison(440, bt, 0.28, 0.15, { voices: 2, spread: 5, type: 'square', filterFreq: 1650, bus: preLights, attack: 0.005 });
          h.tone(880, bt, 0.20, 'sine', 0.09, { bus: preLights, attack: 0.005 });
          if (i >= 2) {
            h.tone(65.41 + i * 8, bt, 0.45, 'sine', 0.12 + i * 0.015, { bus: preLights, attack: 0.01 });
          }
        });
        h.unison(68, 2.48, 1.54, 0.15, { voices: 2, spread: 9, fEnd: 118, type: 'sine', bus: preLights, attack: 0.25 });

        // === SILÊNCIO SUFOCANTE: 4050ms -> 4450ms (400ms) ===

        // 4450..4950ms: MOTOR V10 REAL (sawtooth + WaveShaper + 2 cortes secos de 60ms p/ troca de caixa!)
        const engineBus = createGatedPreBus(session, 5.08, 0.16);
        h.shimmerBell(1046.5, 4.45, 0.18, 0.12, { bus: engineBus, reverbSend: 0.20, delaySend: 0 });
        // 1.ª marcha: 4.45..4.62s (termina em corte seco 60ms: 4.62..4.68s)
        h.unison(145, 4.45, 0.165, 0.175, { voices: 2, spread: 11, fEnd: 350, type: 'sawtooth', shaper: 'warm', filterFreq: 950, filterEnd: 2900, pan: -0.9, panEnd: -0.45, bus: engineBus, attack: 0.008, release: 0.014 });
        // 2.ª marcha: 4.68..4.80s (corte seco 60ms: 4.80..4.86s)
        h.unison(350, 4.68, 0.118, 0.19, { voices: 2, spread: 12, fEnd: 750, type: 'sawtooth', shaper: 'warm', filterFreq: 1350, filterEnd: 4100, pan: -0.45, panEnd: 0.0, bus: engineBus, attack: 0.005, release: 0.014 });
        // 3.ª marcha até flyby: 4.86..5.07s
        h.unison(750, 4.86, 0.20, 0.17, { voices: 2, spread: 13, fEnd: 1100, type: 'sawtooth', shaper: 'warm', filterFreq: 1850, filterEnd: 5200, pan: 0.0, panEnd: 0.72, bus: engineBus, attack: 0.005, release: 0.018 });
        h.noiseSweep(4.45, 0.58, 420, 4800, 0.16, { noiseType: 'pink', q: 1.0, pan: -0.95, panEnd: 0.82, bus: engineBus });

        // 4950ms: kickDrop + flyby Doppler stéreo duro L->R + acorde épico lendário
        h.kickDrop(4.95, 0.29, { fStart: 145, fEnd: 38, dur: 0.20, burstF0: 2100, burstF1: 380 });
        h.subDrop(195, 28, 4.95, 1.75, 0.27, { reverbSend: 0.28 });
        h.unison(560, 4.95, 0.44, 0.12, { voices: 2, spread: 12, fEnd: 170, type: 'sawtooth', shaper: 'warm', filterFreq: 3200, filterEnd: 480, pan: -1.0, panEnd: 1.0, attack: 0.005, reverbSend: 0.36 });
        h.noiseSweep(4.95, 1.35, 5600, 165, 0.18, { noiseType: 'pink', q: 0.9, atkRatio: 0.05, pan: -1.0, panEnd: 1.0, reverbSend: 0.60 });
        h.airShimmer(5.08, 2.75, 0.038);
        h.chord([130.81, 196.0, 261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5], 4.97, 3.45, 0.54, {
          stagger: 0.025, unison: 2, detuneSpread: 9, types: ['sawtooth', 'triangle', 'sine'], filterFreq: 2550, filterEnd: 1250,
          attack: 0.04, hold: 1.45, reverbSend: 0.72, delaySend: 0.32,
        });
        h.arp([1567.98, 2093.0, 2637.02, 3135.96], 5.65, 0.22, 1.25, 0.09, { bell: true, reverbSend: 0.72, delaySend: 0.46 });
      });
      return;
    }

    if (tier === 'm150') {
      // silenceStart: 5150, flashAt: 5600, endAt: 10200 — Eclipse Transcendente
      runCutsceneWhenReady(10200, { reverbWet: 0.46, delayWet: 0.30, delayFeedback: 0.36, delayL: 0.24, delayR: 0.35 }, function (session, h) {
        const pre = createGatedPreBus(session, 5.15, 0.32);

        // Drone catedral crescente + riser duplo
        h.unison(36.71, 0.0, 5.10, 0.24, { voices: 2, spread: 8, fEnd: 146.83, type: 'sine', bus: pre, attack: 0.40 });
        h.unison(73.42, 0.14, 4.96, 0.13, { voices: 2, spread: 12, fEnd: 220.0, type: 'triangle', filterFreq: 520, filterEnd: 1650, bus: pre, attack: 0.45 });
        h.noiseSweep(0.25, 4.86, 130, 4400, 0.155, { noiseType: 'pink', q: 1.5, pan: -0.65, panEnd: 0.65, bus: pre });

        // 8 pulsos cósmicos acelerando (TUDO cortado em 5150ms)
        [0.42, 1.24, 1.98, 2.66, 3.26, 3.80, 4.28, 4.70].forEach(function (pt, idx) {
          const base = 261.63 * Math.pow(1.13, idx);
          h.subDrop(95 + idx * 14, 34, pt, 0.38, 0.16 + idx * 0.012, { click: false, bus: pre, reverbSend: 0.22 });
          h.unison(base, pt, 0.62, 0.095 + idx * 0.01, { voices: 2, spread: 10, type: 'triangle', pan: idx % 2 === 0 ? -0.5 : 0.5, bus: pre });
          h.tone(base * 2, pt + 0.04, 0.48, 'sine', 0.065 + idx * 0.008, { pan: idx % 2 === 0 ? 0.5 : -0.5, bus: pre });
        });

        // === SILÊNCIO DRAMÁTICO TOTAL: 5150ms -> 5600ms (450ms) ===

        // Impacto diamante cósmico + CORO ESPACIAL 16 VOZES COM FORMANTES VOCAIS (~600Hz + ~1100Hz + ar)
        h.kickDrop(5.60, 0.29, { fStart: 145, fEnd: 34, dur: 0.22, burstF0: 1900, burstF1: 360 });
        h.subDrop(215, 24, 5.60, 2.25, 0.29, { reverbSend: 0.30 });
        h.noiseSweep(5.60, 2.0, 4400, 170, 0.16, { noiseType: 'pink', q: 0.85, atkRatio: 0.05, reverbSend: 0.72 });

        const eclipseChoir16 = [
          65.41, 98.0, 130.81, 196.0, 261.63, 329.63, 392.0, 493.88,
          523.25, 659.25, 783.99, 987.77, 1046.5, 1318.5, 1567.98, 2093.0,
        ];
        h.formantChoir(eclipseChoir16, 5.62, 4.30, 0.64, {
          stagger: 0.028,
          detuneSpread: 13,
          types: ['sawtooth', 'sawtooth', 'triangle'],
          attack: 0.09,
          hold: 1.85,
          vibratoRate: 4.9,
          vibratoDepth: 10,
          reverbSend: 0.84,
          delaySend: 0.34,
          panWidth: 0.94,
        });

        h.arp([1046.5, 1318.5, 1567.98, 1975.53, 2093.0, 2637.02, 3135.96, 3951.07], 6.38, 0.22, 1.55, 0.095, {
          bell: true, reverbSend: 0.80, delaySend: 0.52,
        });
        h.airShimmer(5.72, 3.40, 0.042);
        // Respiro final transcendente (assentamento suave em catedral)
        h.shimmerBell(1046.5, 8.05, 1.85, 0.08, { pan: -0.42, reverbSend: 0.85, delaySend: 0.48 });
        h.shimmerBell(1567.98, 8.32, 1.70, 0.07, { pan: 0.42, reverbSend: 0.85, delaySend: 0.48 });
        h.shimmerBell(2093.0, 8.58, 1.50, 0.062, { pan: 0.0, reverbSend: 0.86, delaySend: 0.46 });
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
      const o = ac.createOscillator();
      const g = ac.createGain();
      if (kind === 'equip') {
        o.type = 'triangle';
        o.frequency.setValueAtTime(587.33, now);
        o.frequency.exponentialRampToValueAtTime(880, now + 0.075);
        g.gain.setValueAtTime(EPS, now);
        g.gain.linearRampToValueAtTime(0.09, now + 0.012);
        g.gain.exponentialRampToValueAtTime(EPS, now + 0.14);
        o.connect(g); g.connect(ac.destination);
        o.start(now); o.stop(now + 0.15);
      } else if (kind === 'unequip') {
        o.type = 'sine';
        o.frequency.setValueAtTime(520, now);
        o.frequency.exponentialRampToValueAtTime(340, now + 0.07);
        g.gain.setValueAtTime(EPS, now);
        g.gain.linearRampToValueAtTime(0.07, now + 0.01);
        g.gain.exponentialRampToValueAtTime(EPS, now + 0.11);
        o.connect(g); g.connect(ac.destination);
        o.start(now); o.stop(now + 0.12);
      } else if (kind === 'check') {
        o.type = 'triangle';
        o.frequency.setValueAtTime(659.25, now);
        o.frequency.exponentialRampToValueAtTime(987.77, now + 0.09);
        g.gain.setValueAtTime(EPS, now);
        g.gain.linearRampToValueAtTime(0.095, now + 0.015);
        g.gain.exponentialRampToValueAtTime(EPS, now + 0.18);
        o.connect(g); g.connect(ac.destination);
        o.start(now); o.stop(now + 0.19);
      } else if (kind === 'inspect') {
        o.type = 'sine';
        o.frequency.setValueAtTime(740, now);
        o.frequency.exponentialRampToValueAtTime(920, now + 0.055);
        g.gain.setValueAtTime(EPS, now);
        g.gain.linearRampToValueAtTime(0.06, now + 0.01);
        g.gain.exponentialRampToValueAtTime(EPS, now + 0.10);
        o.connect(g); g.connect(ac.destination);
        o.start(now); o.stop(now + 0.11);
      } else {
        o.type = 'sine';
        o.frequency.setValueAtTime(640, now);
        o.frequency.exponentialRampToValueAtTime(760, now + 0.032);
        g.gain.setValueAtTime(EPS, now);
        g.gain.linearRampToValueAtTime(0.045, now + 0.008);
        g.gain.exponentialRampToValueAtTime(EPS, now + 0.055);
        o.connect(g); g.connect(ac.destination);
        o.start(now); o.stop(now + 0.06);
      }
    } catch (e) {}
  }

  function stopAmbient() {
    if (!activeAmbient) return;
    try {
      const a = activeAmbient;
      activeAmbient = null;
      if (a.interval) clearInterval(a.interval);
      if (a.master && ctx) {
        a.master.gain.setTargetAtTime(EPS, ctx.currentTime, 0.08);
      }
      setTimeout(function () {
        (a.nodes || []).forEach(function (n) {
          try { if (typeof n.stop === 'function') n.stop(); } catch (e) {}
          try { n.disconnect(); } catch (e) {}
        });
      }, 260);
    } catch (e) {
      activeAmbient = null;
    }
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
      const targetVol = Math.max(EPS, currentVolume * 0.45 * (ambientDucked ? DUCK_FACTOR : 1));
      master.gain.setValueAtTime(EPS, ac.currentTime);
      master.gain.setTargetAtTime(targetVol, ac.currentTime, 0.25);
      master.connect(ac.destination);
      const nodes = [master];
      let timerHandle = null;

      if (id === 'rain' || id === 'cafe' || id === 'fireplace') {
        const src = ac.createBufferSource();
        src.buffer = getNoiseBuffer(ac, id === 'cafe' ? 'brown' : (id === 'fireplace' ? 'fire' : 'pink'));
        src.loop = true;

        const filter = ac.createBiquadFilter();
        filter.type = id === 'rain' ? 'bandpass' : 'lowpass';
        filter.frequency.value = id === 'cafe' ? 420 : (id === 'fireplace' ? 680 : 950);
        filter.Q.value = id === 'rain' ? 0.45 : 0.7;

        src.connect(filter);
        filter.connect(master);
        src.start();
        nodes.push(src, filter);
      } else if (id === 'ocean') {
        const src = ac.createBufferSource();
        src.buffer = getNoiseBuffer(ac, 'pink');
        src.loop = true;

        const filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 540;
        filter.Q.value = 0.65;

        const waveGain = ac.createGain();
        waveGain.gain.value = 0.68;

        const lfo = ac.createOscillator();
        lfo.type = 'sine';
        lfo.frequency.value = 0.13;

        const lfoFreqDepth = ac.createGain();
        lfoFreqDepth.gain.value = 340;

        const lfoAmpDepth = ac.createGain();
        lfoAmpDepth.gain.value = 0.26;

        lfo.connect(lfoFreqDepth);
        lfoFreqDepth.connect(filter.frequency);
        lfo.connect(lfoAmpDepth);
        lfoAmpDepth.connect(waveGain.gain);

        src.connect(filter);
        filter.connect(waveGain);
        waveGain.connect(master);

        src.start();
        lfo.start();
        nodes.push(src, filter, waveGain, lfo, lfoFreqDepth, lfoAmpDepth);
      } else if (id === 'cp_train') {
        const src = ac.createBufferSource();
        src.buffer = getNoiseBuffer(ac, 'brown');
        src.loop = true;

        const filter = ac.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.value = 260;

        const rumbleGain = ac.createGain();
        rumbleGain.gain.value = 0.72;

        src.connect(filter);
        filter.connect(rumbleGain);
        rumbleGain.connect(master);
        src.start();
        nodes.push(src, filter, rumbleGain);

        const playRailClack = function () {
          if (!activeAmbient || activeAmbient.id !== 'cp_train' || !ctx) return;
          const t0 = ctx.currentTime;
          [0, 0.22].forEach(function (off, idx) {
            const o = ctx.createOscillator();
            const g = ctx.createGain();
            o.type = 'triangle';
            o.frequency.setValueAtTime(idx === 0 ? 78 : 66, t0 + off);
            o.frequency.exponentialRampToValueAtTime(34, t0 + off + 0.11);
            g.gain.setValueAtTime(EPS, t0 + off);
            g.gain.linearRampToValueAtTime(0.24, t0 + off + 0.015);
            g.gain.exponentialRampToValueAtTime(EPS, t0 + off + 0.14);
            o.connect(g);
            g.connect(master);
            o.start(t0 + off);
            o.stop(t0 + off + 0.16);
          });
        };
        playRailClack();
        timerHandle = setInterval(playRailClack, 1450);
      } else if (id === 'binaural14' || id === 'binaural40') {
        const beat = id === 'binaural40' ? 40 : 14;
        const base = id === 'binaural40' ? 220 : 200;
        const merger = ac.createChannelMerger(2);

        const oscL = ac.createOscillator();
        const oscR = ac.createOscillator();
        oscL.type = 'sine';
        oscR.type = 'sine';
        oscL.frequency.value = base;
        oscR.frequency.value = base + beat;

        const gL = ac.createGain();
        const gR = ac.createGain();
        gL.gain.value = 0.22;
        gR.gain.value = 0.22;

        oscL.connect(gL);
        oscR.connect(gR);
        gL.connect(merger, 0, 0);
        gR.connect(merger, 0, 1);
        merger.connect(master);

        oscL.start();
        oscR.start();
        nodes.push(oscL, oscR, gL, gR, merger);
      }

      activeAmbient = { id: id, master: master, nodes: nodes, interval: timerHandle };
    } catch (e) {}
  }

  function setVolume(vol) {
    if (!Number.isFinite(vol)) return;
    currentVolume = Math.max(0.02, Math.min(1, vol));
    applyAmbientGain(false);
  }

  function isPlaying() {
    return Boolean(activeAmbient);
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
    isPlaying: isPlaying,
    getCurrentAmbient: function () { return currentAmbientId; },
  };
})();
