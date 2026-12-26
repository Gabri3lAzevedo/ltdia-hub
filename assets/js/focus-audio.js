// assets/js/focus-audio.js — Sintetizador Web Audio API v5.5.0 (Pomodoro + Fanfarras Full Dopamine · 0 KB)
(function () {
  'use strict';

  const BELLS = [
    { id: 'soft', label: 'Sino Suave', desc: 'Tom puro 528 Hz (padrão)', unlock: 'free' },
    { id: 'tibetan', label: 'Sino Tibetano FM', desc: 'Ressonância metálica rica com harmónicos', unlock: 'm10_or_top3' },
    { id: 'piano', label: 'Acorde Piano', desc: 'Arpejo caloroso de piano elétrico (Dó Maj7)', unlock: 'm20_or_top3' },
    { id: 'zen', label: 'Acorde Zen', desc: 'Tríade calma de 3 notas em fade suave', unlock: 'm50_or_top2' },
    { id: 'classic', label: 'Campainha Clássica', desc: 'Toque duplo brilhante estilo biblioteca', unlock: 'm80_or_top1' },
  ];

  const AMBIENTS = [
    { id: 'off', label: 'Sem som ambiente', desc: 'Silêncio total durante o foco', unlock: 'free' },
    { id: 'rain', label: 'Chuva em Sintra', desc: 'Ruído rosa filtrado de chuva constante', unlock: 'm10_or_top3' },
    { id: 'cp_train', label: 'Comboio da CP (Lo-Fi)', desc: 'Ritmo grave suave de carruagem na Linha de Sintra', unlock: 'm20_or_top3' },
    { id: 'cafe', label: 'Café Ambiente', desc: 'Ruído castanho quente e acolhedor', unlock: 'm35_or_top3' },
    { id: 'binaural14', label: 'Binaural 14 Hz (Foco)', desc: 'Ondas Beta suaves (usar auscultadores)', unlock: 'm35_or_top3' },
    { id: 'fireplace', label: 'Lareira / Fogueira', desc: 'Calor grave contínuo com estalos subtis de lenha', unlock: 'm50_or_top2' },
    { id: 'binaural40', label: 'Binaural 40 Hz (Gamma)', desc: 'Concentração profunda (auscultadores)', unlock: 'm67_or_top2' },
  ];

  let ctx = null;
  let activeAmbient = null;
  let currentAmbientId = 'off';
  let currentVolume = 0.35;

  function getCtx() {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return null;
    if (!ctx) ctx = new AC();
    if (ctx.state === 'suspended') ctx.resume().catch(function () {});
    return ctx;
  }

  function playBell(bellId, vol) {
    const ac = getCtx();
    if (!ac) return;
    const id = bellId || 'soft';
    const v = Math.max(0.05, Math.min(1, Number.isFinite(vol) ? vol : 0.45));
    const now = ac.currentTime;

    try {
      if (id === 'tibetan') {
        const freqs = [220, 443.2, 668.5];
        freqs.forEach(function (f, i) {
          const osc = ac.createOscillator();
          const gain = ac.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(f, now);
          const amp = (v * 0.24) / (i + 1);
          gain.gain.setValueAtTime(0.0008, now);
          gain.gain.exponentialRampToValueAtTime(amp, now + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0005, now + 3.2 - i * 0.45);
          osc.connect(gain);
          gain.connect(ac.destination);
          osc.start(now);
          osc.stop(now + 3.3);
        });
        return;
      }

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
          gain.gain.setValueAtTime(0.0008, t0);
          gain.gain.exponentialRampToValueAtTime(v * 0.16, t0 + 0.02);
          gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 1.9);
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
          gain.gain.setValueAtTime(0.0008, t0);
          gain.gain.exponentialRampToValueAtTime(v * 0.18, t0 + 0.04);
          gain.gain.exponentialRampToValueAtTime(0.0006, t0 + 2.1);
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
            gain.gain.setValueAtTime(0.0008, t0);
            gain.gain.exponentialRampToValueAtTime((v * 0.22) / (idx + 1), t0 + 0.015);
            gain.gain.exponentialRampToValueAtTime(0.0005, t0 + 1.0);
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
      gain.gain.setValueAtTime(0.001, now);
      gain.gain.exponentialRampToValueAtTime(v * 0.25, now + 0.03);
      gain.gain.exponentialRampToValueAtTime(0.0008, now + 1.8);
      osc.connect(gain);
      gain.connect(ac.destination);
      osc.start(now);
      osc.stop(now + 1.85);
    } catch (e) {}
  }

  function playUnlockFanfare(kind) {
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const v = 0.28;
    try {
      if (kind === 'secret') {
        // Arpejo misterioso + brilho final tipo "OH! SECRETO DESCOBERTO!"
        const seq = [
          { f: 392.0, t: 0.0, d: 0.35, type: 'triangle' },
          { f: 466.16, t: 0.09, d: 0.35, type: 'triangle' },
          { f: 587.33, t: 0.18, d: 0.42, type: 'triangle' },
          { f: 783.99, t: 0.28, d: 0.75, type: 'sine' },
          { f: 1174.66, t: 0.38, d: 0.95, type: 'sine' },
        ];
        seq.forEach(function (n) {
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = n.type;
          osc.frequency.setValueAtTime(n.f, now + n.t);
          g.gain.setValueAtTime(0.0008, now + n.t);
          g.gain.exponentialRampToValueAtTime(v * 0.65, now + n.t + 0.025);
          g.gain.exponentialRampToValueAtTime(0.0006, now + n.t + n.d);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(now + n.t);
          osc.stop(now + n.t + n.d + 0.05);
        });
        return;
      }

      if (kind === 'aura67') {
        // Fanfarra épica Stor 67 / Aura Infinita
        const chord = [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5];
        chord.forEach(function (f, i) {
          const t0 = now + i * 0.065;
          const osc = ac.createOscillator();
          const g = ac.createGain();
          osc.type = i % 2 === 0 ? 'triangle' : 'sine';
          osc.frequency.setValueAtTime(f, t0);
          g.gain.setValueAtTime(0.0008, t0);
          g.gain.exponentialRampToValueAtTime(v * 0.55, t0 + 0.02);
          g.gain.exponentialRampToValueAtTime(0.0006, t0 + 1.25);
          osc.connect(g);
          g.connect(ac.destination);
          osc.start(t0);
          osc.stop(t0 + 1.3);
        });
        return;
      }

      // Default: 'milestone' / 'podium' — fanfarra triunfante ascendente ("YES GANHEI!")
      const notes = [
        { f: 523.25, t: 0.0, d: 0.22 },
        { f: 659.25, t: 0.1, d: 0.24 },
        { f: 783.99, t: 0.2, d: 0.30 },
        { f: 1046.5, t: 0.32, d: 0.95 },
      ];
      notes.forEach(function (n) {
        const osc = ac.createOscillator();
        const g = ac.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(n.f, now + n.t);
        g.gain.setValueAtTime(0.0008, now + n.t);
        g.gain.exponentialRampToValueAtTime(v * 0.72, now + n.t + 0.02);
        g.gain.exponentialRampToValueAtTime(0.0006, now + n.t + n.d);
        osc.connect(g);
        g.connect(ac.destination);
        osc.start(now + n.t);
        osc.stop(now + n.t + n.d + 0.06);
      });
    } catch (e) {}
  }


  function playSecretCutsceneAudio(isGold) {
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const v = 0.30;
    try {
      const sub = ac.createOscillator();
      const subG = ac.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(52, now);
      sub.frequency.exponentialRampToValueAtTime(118, now + 1.82);
      subG.gain.setValueAtTime(0.001, now);
      subG.gain.linearRampToValueAtTime(v * 0.62, now + 0.5);
      subG.gain.linearRampToValueAtTime(v * 0.85, now + 1.78);
      subG.gain.exponentialRampToValueAtTime(0.0008, now + 2.05);
      sub.connect(subG);
      subG.connect(ac.destination);
      sub.start(now);
      sub.stop(now + 2.1);

      const pulseTimes = [0.22, 0.78, 1.32];
      const pulseFreqs = isGold ? [523.25, 659.25, 783.99] : [440.0, 587.33, 739.99];
      pulseTimes.forEach(function (pt, idx) {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = 'triangle';
        o.frequency.setValueAtTime(pulseFreqs[idx], now + pt);
        o.frequency.exponentialRampToValueAtTime(pulseFreqs[idx] * 1.03, now + pt + 0.42);
        g.gain.setValueAtTime(0.0008, now + pt);
        g.gain.exponentialRampToValueAtTime(v * (0.28 + idx * 0.14), now + pt + 0.03);
        g.gain.exponentialRampToValueAtTime(0.0006, now + pt + 0.52);
        o.connect(g);
        g.connect(ac.destination);
        o.start(now + pt);
        o.stop(now + pt + 0.55);
      });

      const boom = ac.createOscillator();
      const boomG = ac.createGain();
      boom.type = 'sine';
      boom.frequency.setValueAtTime(140, now + 1.85);
      boom.frequency.exponentialRampToValueAtTime(36, now + 2.55);
      boomG.gain.setValueAtTime(0.001, now + 1.85);
      boomG.gain.exponentialRampToValueAtTime(v * 0.95, now + 1.88);
      boomG.gain.exponentialRampToValueAtTime(0.0006, now + 2.75);
      boom.connect(boomG);
      boomG.connect(ac.destination);
      boom.start(now + 1.85);
      boom.stop(now + 2.8);

      const chord = isGold
        ? [261.63, 392.0, 493.88, 587.33, 783.99, 1046.5]
        : [293.66, 440.0, 554.37, 659.25, 880.0, 1174.66];
      chord.forEach(function (f, i) {
        const t0 = now + 1.86 + i * 0.03;
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = i % 2 === 0 ? 'triangle' : 'sine';
        o.frequency.setValueAtTime(f, t0);
        g.gain.setValueAtTime(0.0008, t0);
        g.gain.exponentialRampToValueAtTime(v * 0.34, t0 + 0.05);
        g.gain.exponentialRampToValueAtTime(0.0005, t0 + 1.85);
        o.connect(g);
        g.connect(ac.destination);
        o.start(t0);
        o.stop(t0 + 1.9);
      });
    } catch (e) {}
  }


  function playMilestoneCutsceneAudio(tier) {
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const v = 0.28;
    try {
      const tone = function (f, t0, dur, type, amp, fEnd) {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(f, now + t0);
        if (fEnd) o.frequency.exponentialRampToValueAtTime(fEnd, now + t0 + dur);
        g.gain.setValueAtTime(0.0008, now + t0);
        g.gain.exponentialRampToValueAtTime(Math.max(0.002, v * (amp || 0.45)), now + t0 + 0.025);
        g.gain.exponentialRampToValueAtTime(0.0005, now + t0 + dur);
        o.connect(g);
        g.connect(ac.destination);
        o.start(now + t0);
        o.stop(now + t0 + dur + 0.04);
      };

      if (tier === 'm10') {
        tone(523.25, 0.08, 0.35, 'sine', 0.45);
        tone(659.25, 0.28, 0.45, 'triangle', 0.50);
        tone(1046.5, 0.65, 0.85, 'sine', 0.55);
        return;
      }

      if (tier === 'm20') {
        // Comboio a acelerar + arpejo piano elétrico
        tone(95, 0.02, 0.55, 'sawtooth', 0.14, 180);
        [261.63, 329.63, 392.0, 493.88, 523.25, 659.25].forEach(function (f, i) {
          tone(f, 0.18 + i * 0.12, 0.65, 'triangle', 0.42);
        });
        tone(1046.5, 1.05, 1.0, 'sine', 0.55);
        return;
      }

      if (tier === 'm35') {
        // Synthwave riser + duplo acorde neon
        tone(110, 0.05, 1.15, 'sawtooth', 0.18, 220);
        [329.63, 440.0, 554.37].forEach(function (f, i) {
          tone(f, 0.25 + i * 0.25, 0.45, 'triangle', 0.38);
        });
        [220, 440, 554.37, 659.25, 880].forEach(function (f, i) {
          tone(f, 1.25 + i * 0.03, 1.25, i % 2 === 0 ? 'triangle' : 'sine', 0.36);
        });
        return;
      }

      if (tier === 'm50') {
        // 3 batidas graves épicas + acorde espiral violeta
        [0.12, 0.68, 1.24].forEach(function (t0, idx) {
          tone(74 + idx * 14, t0, 0.42, 'sine', 0.72, 36);
          tone(440 + idx * 110, t0 + 0.04, 0.48, 'triangle', 0.36);
        });
        tone(130, 1.78, 0.85, 'sine', 0.9, 34);
        [293.66, 369.99, 440.0, 587.33, 739.99, 880.0].forEach(function (f, i) {
          tone(f, 1.80 + i * 0.035, 1.5, 'triangle', 0.34);
        });
        return;
      }

      if (tier === 'm67') {
        // Fake-out Stor 67: arranca normal -> glitch stutter -> drop massivo dourado!
        tone(523.25, 0.12, 0.38, 'sine', 0.42);
        tone(659.25, 0.56, 0.38, 'sine', 0.44);
        // Glitch freeze stutter (1.28s - 1.72s)
        [1.28, 1.38, 1.48, 1.58, 1.66].forEach(function (gt, i) {
          tone(i % 2 === 0 ? 148 : 910, gt, 0.08, 'square', 0.24);
        });
        // Impacto 67 massivo em t=1.88s
        tone(160, 1.88, 0.95, 'sine', 1.0, 32);
        [196.0, 293.66, 392.0, 493.88, 587.33, 783.99, 1174.66].forEach(function (f, i) {
          tone(f, 1.90 + i * 0.04, 1.9, i % 2 === 0 ? 'triangle' : 'sine', 0.38);
        });
        return;
      }

      if (tier === 'm80') {
        // 5 luzes de partida F1 + lights out + motor rev + acorde vitória!
        [0.20, 0.62, 1.04, 1.46, 1.88].forEach(function (bt) {
          tone(440, bt, 0.24, 'square', 0.22);
        });
        // Luzes apagam em t=2.38s -> som agudo + rev de motor + impacto
        tone(880, 2.38, 0.32, 'triangle', 0.48);
        tone(110, 2.40, 0.85, 'sawtooth', 0.32, 340);
        tone(150, 2.52, 0.85, 'sine', 0.92, 36);
        [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
          tone(f, 2.55 + i * 0.035, 1.7, 'triangle', 0.36);
        });
        return;
      }

      if (tier === 'm100') {
        // Eclipse Transcendente: sub drone crescente + coro prismático + explosão total
        tone(46, 0.0, 2.65, 'sine', 0.72, 138);
        [0.35, 0.92, 1.48, 2.02].forEach(function (pt, idx) {
          tone(392 * Math.pow(1.18, idx), pt, 0.65, 'triangle', 0.32 + idx * 0.08);
          tone(784 * Math.pow(1.18, idx), pt + 0.06, 0.55, 'sine', 0.22 + idx * 0.06);
        });
        tone(180, 2.68, 1.25, 'sine', 1.0, 30);
        [130.81, 261.63, 329.63, 392.0, 493.88, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
          tone(f, 2.70 + i * 0.04, 2.35, i % 2 === 0 ? 'triangle' : 'sine', 0.30);
        });
        return;
      }

      if (tier === 'champion') {
        // Novo 1.º Lugar: fanfarra coroa real
        tone(140, 0.95, 0.75, 'sine', 0.85, 38);
        [392.0, 523.25, 659.25, 783.99].forEach(function (f, i) {
          tone(f, 0.10 + i * 0.18, 0.42, 'triangle', 0.44);
        });
        [523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
          tone(f, 0.98 + i * 0.03, 1.4, 'triangle', 0.42);
        });
        return;
      }

      if (tier === 'perfect20') {
        // Perfeito 20/20
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
          tone(f, 0.06 + i * 0.09, 0.55, 'triangle', 0.45);
        });
        return;
      }

      playSecretCutsceneAudio(false);
    } catch (e) {}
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
        g.gain.setValueAtTime(0.0008, now);
        g.gain.exponentialRampToValueAtTime(0.09, now + 0.012);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.14);
        o.connect(g); g.connect(ac.destination);
        o.start(now); o.stop(now + 0.15);
      } else if (kind === 'unequip') {
        o.type = 'sine';
        o.frequency.setValueAtTime(520, now);
        o.frequency.exponentialRampToValueAtTime(340, now + 0.07);
        g.gain.setValueAtTime(0.0008, now);
        g.gain.exponentialRampToValueAtTime(0.07, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.11);
        o.connect(g); g.connect(ac.destination);
        o.start(now); o.stop(now + 0.12);
      } else if (kind === 'check') {
        o.type = 'triangle';
        o.frequency.setValueAtTime(659.25, now);
        o.frequency.exponentialRampToValueAtTime(987.77, now + 0.09);
        g.gain.setValueAtTime(0.0008, now);
        g.gain.exponentialRampToValueAtTime(0.095, now + 0.015);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.18);
        o.connect(g); g.connect(ac.destination);
        o.start(now); o.stop(now + 0.19);
      } else if (kind === 'inspect') {
        o.type = 'sine';
        o.frequency.setValueAtTime(740, now);
        o.frequency.exponentialRampToValueAtTime(920, now + 0.055);
        g.gain.setValueAtTime(0.0008, now);
        g.gain.exponentialRampToValueAtTime(0.06, now + 0.01);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.10);
        o.connect(g); g.connect(ac.destination);
        o.start(now); o.stop(now + 0.11);
      } else {
        // 'tab' / subtle click
        o.type = 'sine';
        o.frequency.setValueAtTime(640, now);
        o.frequency.exponentialRampToValueAtTime(760, now + 0.032);
        g.gain.setValueAtTime(0.0008, now);
        g.gain.exponentialRampToValueAtTime(0.045, now + 0.008);
        g.gain.exponentialRampToValueAtTime(0.0005, now + 0.055);
        o.connect(g); g.connect(ac.destination);
        o.start(now); o.stop(now + 0.06);
      }
    } catch (e) {}
  }

  function createNoiseBuffer(ac, type) {
    const sampleRate = ac.sampleRate || 44100;
    const length = sampleRate * 4;
    const buf = ac.createBuffer(1, length, sampleRate);
    const data = buf.getChannelData(0);
    if (type === 'brown') {
      let last = 0;
      for (let i = 0; i < length; i++) {
        const white = Math.random() * 2 - 1;
        data[i] = (last + 0.02 * white) / 1.02;
        last = data[i];
        data[i] *= 3.2;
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
      let b0 = 0, b1 = 0, b2 = 0, b3 = 0, b4 = 0, b5 = 0, b6 = 0;
      for (let i = 0; i < length; i++) {
        const w = Math.random() * 2 - 1;
        b0 = 0.99886 * b0 + w * 0.0555179;
        b1 = 0.99332 * b1 + w * 0.0750759;
        b2 = 0.96900 * b2 + w * 0.1538520;
        b3 = 0.86650 * b3 + w * 0.3104856;
        b4 = 0.55000 * b4 + w * 0.5329522;
        b5 = -0.7616 * b5 - w * 0.0168980;
        data[i] = (b0 + b1 + b2 + b3 + b4 + b5 + b6 + w * 0.5362) * 0.045;
        b6 = w * 0.115926;
      }
    }
    return buf;
  }

  function stopAmbient() {
    if (!activeAmbient) return;
    try {
      const a = activeAmbient;
      activeAmbient = null;
      if (a.interval) clearInterval(a.interval);
      if (a.master && ctx) {
        a.master.gain.setTargetAtTime(0.0001, ctx.currentTime, 0.08);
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
      master.gain.setValueAtTime(0.0001, ac.currentTime);
      master.gain.setTargetAtTime(currentVolume * 0.45, ac.currentTime, 0.25);
      master.connect(ac.destination);
      const nodes = [master];
      let timerHandle = null;

      if (id === 'rain' || id === 'cafe' || id === 'fireplace') {
        const src = ac.createBufferSource();
        src.buffer = createNoiseBuffer(ac, id === 'cafe' ? 'brown' : (id === 'fireplace' ? 'fire' : 'pink'));
        src.loop = true;

        const filter = ac.createBiquadFilter();
        filter.type = id === 'rain' ? 'bandpass' : 'lowpass';
        filter.frequency.value = id === 'cafe' ? 420 : (id === 'fireplace' ? 680 : 950);
        filter.Q.value = id === 'rain' ? 0.45 : 0.7;

        src.connect(filter);
        filter.connect(master);
        src.start();
        nodes.push(src, filter);
      } else if (id === 'cp_train') {
        // Comboio da CP Lo-Fi: ruído de carruagem grave + ritmo suave "ta-dam ... ta-dam" nos carris
        const src = ac.createBufferSource();
        src.buffer = createNoiseBuffer(ac, 'brown');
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
            g.gain.setValueAtTime(0.001, t0 + off);
            g.gain.exponentialRampToValueAtTime(0.24, t0 + off + 0.015);
            g.gain.exponentialRampToValueAtTime(0.0008, t0 + off + 0.14);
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
    if (activeAmbient && activeAmbient.master && ctx) {
      activeAmbient.master.gain.setTargetAtTime(currentVolume * 0.45, ctx.currentTime, 0.08);
    }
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
    playUiSound: playUiSound,
    startAmbient: startAmbient,
    stopAmbient: stopAmbient,
    setVolume: setVolume,
    isPlaying: isPlaying,
    getCurrentAmbient: function () { return currentAmbientId; },
  };
})();
