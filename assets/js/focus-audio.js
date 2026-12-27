// assets/js/focus-audio.js — Sintetizador Web Audio API v5.7.0 (Pomodoro + Fanfarras Full Dopamine · 0 KB)
(function () {
  'use strict';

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
    const v = 0.31;
    try {
      const tone = function (f, t0, dur, type, amp, fEnd, filterFreq, detuneCents) {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(f, now + t0);
        if (fEnd) o.frequency.exponentialRampToValueAtTime(fEnd, now + t0 + dur);
        if (detuneCents) o.detune.setValueAtTime(detuneCents, now + t0);
        g.gain.setValueAtTime(0.0008, now + t0);
        g.gain.exponentialRampToValueAtTime(Math.max(0.002, v * (amp || 0.45)), now + t0 + Math.min(0.045, dur * 0.25));
        g.gain.exponentialRampToValueAtTime(0.0005, now + t0 + dur);
        if (filterFreq) {
          const flt = ac.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(filterFreq, now + t0);
          o.connect(flt);
          flt.connect(g);
        } else {
          o.connect(g);
        }
        g.connect(ac.destination);
        o.start(now + t0);
        o.stop(now + t0 + dur + 0.06);
      };

      const noiseSweep = function (t0, dur, fStart, fEnd, amp, qVal) {
        const src = ac.createBufferSource();
        src.buffer = createNoiseBuffer(ac, 'pink');
        const flt = ac.createBiquadFilter();
        flt.type = 'bandpass';
        flt.Q.value = qVal || 1.6;
        flt.frequency.setValueAtTime(fStart, now + t0);
        flt.frequency.exponentialRampToValueAtTime(fEnd, now + t0 + dur);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.001, now + t0);
        g.gain.linearRampToValueAtTime(v * amp, now + t0 + dur * 0.72);
        g.gain.exponentialRampToValueAtTime(0.0005, now + t0 + dur);
        src.connect(flt);
        flt.connect(g);
        g.connect(ac.destination);
        src.start(now + t0);
        src.stop(now + t0 + dur + 0.06);
      };

      // ATO 1 (0.00s - 1.85s): Fenda Dimensional — Sub drone profundo + Sonar etéreo com eco + Crepitação arcana
      tone(38, 0.0, 3.25, 'sine', 0.82, 128);
      tone(76, 0.05, 3.20, 'triangle', 0.30, 192, 520);
      noiseSweep(0.10, 1.75, 180, 1200, 0.34, 2.2);

      const sonarFreqs = isGold ? [587.33, 739.99, 880.0] : [493.88, 622.25, 739.99];
      [0.18, 0.76, 1.34].forEach(function (st, idx) {
        const f = sonarFreqs[idx];
        tone(f, st, 0.65, 'sine', 0.34 + idx * 0.06);
        tone(f * 1.5, st + 0.04, 0.50, 'triangle', 0.16);
        // Eco subtil
        tone(f, st + 0.22, 0.45, 'sine', 0.14);
      });

      // ATO 2 (1.85s - 3.30s): 3 Quebras de Selo Cristalinas + Riser de Tensão -> Silêncio 0.25s (3.30s - 3.55s)
      const crackTimes = [1.90, 2.45, 2.95];
      const crackNotes = isGold ? [523.25, 659.25, 987.77] : [440.0, 587.33, 880.0];
      crackTimes.forEach(function (ct, idx) {
        // Impacto grave
        tone(105 + idx * 18, ct, 0.38, 'sine', 0.88, 30);
        // Estilhaço cristalino agudo (FM feel)
        tone(crackNotes[idx], ct, 0.48, 'triangle', 0.42);
        tone(crackNotes[idx] * 2.02, ct + 0.015, 0.38, 'sine', 0.28);
        tone(crackNotes[idx] * 3.01, ct + 0.03, 0.24, 'sine', 0.16);
      });
      // Riser rápido até ao corte de silêncio em 3.30s
      noiseSweep(2.55, 0.74, 420, 4200, 0.56, 1.2);
      tone(160, 2.95, 0.35, 'sawtooth', 0.30, 620, 2200);

      // ATO 3 (3.55s - 6.85s): EXPLOSÃO SUPER-RARA + CORO ESPACIAL 12 VOZES + CASCATA DE HARPA CRISTALINA
      // Sub-drop massivo + onda de ar
      tone(215, 3.55, 1.65, 'sine', 1.0, 26);
      tone(110, 3.55, 1.40, 'triangle', 0.55, 34, 420);
      noiseSweep(3.55, 1.45, 3600, 180, 0.58, 0.9);

      // Coro sintético espacial (acorde maior 9ª / 7ªM com vozes ligeiramente desafinadas para amplitude)
      const choir = isGold
        ? [130.81, 196.0, 261.63, 329.63, 392.0, 493.88, 587.33, 659.25, 783.99, 1046.5, 1174.66, 1567.98]
        : [146.83, 220.0, 293.66, 369.99, 440.0, 554.37, 659.25, 739.99, 880.0, 1108.73, 1318.5, 1760.0];
      choir.forEach(function (f, i) {
        const t0 = 3.57 + i * 0.032;
        const detune = (i % 2 === 0 ? 1 : -1) * (4 + (i % 3) * 3);
        const type = i % 3 === 0 ? 'sawtooth' : (i % 2 === 0 ? 'triangle' : 'sine');
        tone(f, t0, 3.15, type, 0.27, null, type === 'sawtooth' ? 1950 : null, detune);
      });

      // Cascata cristalina de harpa a brilhar durante a leitura do Título Secreto (4.15s - 5.95s)
      const harp = isGold
        ? [783.99, 987.77, 1174.66, 1318.5, 1567.98, 1975.53, 2349.32]
        : [880.0, 1108.73, 1318.5, 1479.98, 1760.0, 2217.46, 2637.02];
      harp.forEach(function (f, i) {
        const ht = 4.18 + i * 0.19;
        tone(f, ht, 0.95, 'sine', 0.24);
        tone(f * 0.5, ht + 0.02, 0.85, 'triangle', 0.12);
      });
    } catch (e) {}
  }


  function playMilestoneCutsceneAudio(tier) {
    const ac = getCtx();
    if (!ac) return;
    const now = ac.currentTime;
    const v = 0.30;
    try {
      const tone = function (f, t0, dur, type, amp, fEnd, filterFreq) {
        const o = ac.createOscillator();
        const g = ac.createGain();
        o.type = type || 'triangle';
        o.frequency.setValueAtTime(f, now + t0);
        if (fEnd) o.frequency.exponentialRampToValueAtTime(fEnd, now + t0 + dur);
        g.gain.setValueAtTime(0.0008, now + t0);
        g.gain.exponentialRampToValueAtTime(Math.max(0.002, v * (amp || 0.45)), now + t0 + Math.min(0.04, dur * 0.25));
        g.gain.exponentialRampToValueAtTime(0.0005, now + t0 + dur);
        if (filterFreq) {
          const flt = ac.createBiquadFilter();
          flt.type = 'lowpass';
          flt.frequency.setValueAtTime(filterFreq, now + t0);
          o.connect(flt);
          flt.connect(g);
        } else {
          o.connect(g);
        }
        g.connect(ac.destination);
        o.start(now + t0);
        o.stop(now + t0 + dur + 0.05);
      };

      const noiseSweep = function (t0, dur, freqStart, freqEnd, amp) {
        const src = ac.createBufferSource();
        src.buffer = createNoiseBuffer(ac, 'pink');
        const flt = ac.createBiquadFilter();
        flt.type = 'bandpass';
        flt.Q.value = 1.4;
        flt.frequency.setValueAtTime(freqStart, now + t0);
        flt.frequency.exponentialRampToValueAtTime(freqEnd, now + t0 + dur);
        const g = ac.createGain();
        g.gain.setValueAtTime(0.001, now + t0);
        g.gain.linearRampToValueAtTime(v * amp, now + t0 + dur * 0.72);
        g.gain.exponentialRampToValueAtTime(0.0006, now + t0 + dur);
        src.connect(flt);
        flt.connect(g);
        g.connect(ac.destination);
        src.start(now + t0);
        src.stop(now + t0 + dur + 0.06);
      };

      if (tier === 'm5') {
        // 5 pts · 1.ª Faísca: centelha elétrica ciano rápida e satisfatória
        tone(587.33, 0.06, 0.28, 'triangle', 0.44);
        tone(880.0, 0.22, 0.34, 'sine', 0.48);
        tone(1174.66, 0.42, 0.48, 'triangle', 0.50);
        tone(1567.98, 0.72, 0.95, 'sine', 0.56);
        tone(1174.66, 0.74, 0.85, 'triangle', 0.32);
        return;
      }

      if (tier === 'm15' || tier === 'm10') {
        // 10 pts · Comum: chime orgânico esmeralda limpo
        tone(523.25, 0.08, 0.42, 'sine', 0.46);
        tone(659.25, 0.36, 0.50, 'triangle', 0.48);
        tone(1046.5, 0.92, 1.15, 'sine', 0.58);
        tone(783.99, 0.94, 0.95, 'triangle', 0.34);
        return;
      }

      if (tier === 'm25' || tier === 'm20') {
        // 20 pts · Incomum: Comboio da CP no túnel (carris acelerados + buzina suave + piano)
        noiseSweep(0.05, 1.45, 180, 900, 0.32);
        [0.12, 0.52, 0.88, 1.18].forEach(function (t0) {
          tone(76, t0, 0.14, 'triangle', 0.46, 36);
          tone(64, t0 + 0.14, 0.14, 'triangle', 0.42, 32);
        });
        // Buzina harmónica suave ao aproximar + acorde piano brilhante no flash (1.55s)
        tone(311.13, 1.18, 0.45, 'sawtooth', 0.18, 311.13, 850);
        tone(392.0, 1.18, 0.45, 'sawtooth', 0.15, 392.0, 850);
        [261.63, 329.63, 392.0, 523.25, 659.25, 1046.5].forEach(function (f, i) {
          tone(f, 1.56 + i * 0.04, 1.25, 'triangle', 0.36);
        });
        return;
      }

      if (tier === 'm40' || tier === 'm35') {
        // 35 pts · Raro: Synthwave 84 — baixo analógico pulsante + arpejo retro + flash neon
        [0.08, 0.34, 0.60, 0.86, 1.12, 1.38, 1.64].forEach(function (t0, i) {
          tone(i < 4 ? 110 : 146.83, t0, 0.24, 'sawtooth', 0.22, null, 620);
        });
        [440, 554.37, 659.25, 880, 1108.73].forEach(function (f, i) {
          tone(f, 0.28 + i * 0.28, 0.42, 'triangle', 0.32);
        });
        noiseSweep(0.85, 1.15, 320, 2600, 0.34);
        tone(110, 2.00, 1.2, 'sine', 0.82, 42);
        [220, 329.63, 440, 554.37, 659.25, 880, 1318.5].forEach(function (f, i) {
          tone(f, 2.02 + i * 0.03, 1.55, i % 2 === 0 ? 'sawtooth' : 'triangle', 0.26, null, 2400);
        });
        return;
      }

      if (tier === 'm55' || tier === 'm50') {
        // 50 pts · Épico: Buraco Negro -> Sucção crescente -> Pausa silenciosa -> Supernova!
        tone(44, 0.05, 2.05, 'sine', 0.72, 140);
        noiseSweep(0.15, 1.95, 220, 1800, 0.42);
        [0.25, 0.85, 1.42].forEach(function (t0, idx) {
          tone(86 + idx * 20, t0, 0.42, 'sine', 0.72, 34);
          tone(392 + idx * 110, t0 + 0.04, 0.46, 'triangle', 0.34);
        });
        // Pausa dramática de silêncio: 2.15s -> 2.55s!
        // Supernova em t=2.58s
        tone(175, 2.58, 1.15, 'sine', 1.0, 28);
        noiseSweep(2.58, 0.9, 1900, 220, 0.45);
        [146.83, 293.66, 369.99, 440.0, 587.33, 739.99, 880.0, 1174.66].forEach(function (f, i) {
          tone(f, 2.60 + i * 0.035, 2.1, i % 2 === 0 ? 'triangle' : 'sine', 0.34);
        });
        return;
      }

      if (tier === 'm67') {
        // 67 pts · Mítico (Fake-out Stor 67): arranca fofo "Comum" -> glitch longo e tenso (1.10s-2.62s) -> DROP MASSIVO 67!
        tone(523.25, 0.10, 0.40, 'sine', 0.42);
        tone(659.25, 0.56, 0.42, 'sine', 0.44);
        // Glitch longo acelerando em suspense (1.12s -> 2.58s)
        const glitchTimes = [1.14, 1.38, 1.58, 1.76, 1.92, 2.06, 2.18, 2.28, 2.37, 2.45, 2.52, 2.58];
        glitchTimes.forEach(function (gt, i) {
          tone(i % 2 === 0 ? (120 + i * 16) : (980 - i * 32), gt, 0.075, 'square', 0.24 + i * 0.015, null, 1800);
        });
        tone(55, 1.20, 1.45, 'sawtooth', 0.24, 165, 520);
        // Pausa 0.22s -> EXPLOSÃO 67 em t=2.88s!
        tone(190, 2.88, 1.35, 'sine', 1.0, 28);
        noiseSweep(2.88, 1.1, 2400, 260, 0.48);
        [196.0, 293.66, 392.0, 493.88, 587.33, 783.99, 987.77, 1174.66, 1567.98].forEach(function (f, i) {
          tone(f, 2.90 + i * 0.035, 2.55, i % 2 === 0 ? 'triangle' : 'sine', 0.36);
        });
        return;
      }

      if (tier === 'm105' || tier === 'm80') {
        // 80 pts · Lendário (Fórmula 1): 5 bips oficiais -> pausa tensa -> LIGHTS OUT + Motor V10 + Acorde Campeão!
        [0.25, 0.78, 1.31, 1.84, 2.37].forEach(function (bt) {
          tone(440, bt, 0.28, 'square', 0.24, null, 1600);
          tone(880, bt, 0.18, 'sine', 0.14);
        });
        // Pausa de partida real (2.65s -> 3.22s) -> LIGHTS OUT em 3.25s!
        tone(987.77, 3.25, 0.32, 'triangle', 0.46);
        // Rugido de motor V10 a acelerar (2 osc sawtooth desafinados + filtro a abrir)
        tone(98, 3.26, 1.05, 'sawtooth', 0.34, 460, 1500);
        tone(147, 3.26, 1.05, 'sawtooth', 0.28, 690, 1900);
        noiseSweep(3.26, 0.95, 500, 3200, 0.44);
        // Impacto final em 3.45s
        tone(165, 3.45, 1.1, 'sine', 0.95, 34);
        [261.63, 329.63, 392.0, 523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
          tone(f, 3.46 + i * 0.035, 2.4, 'triangle', 0.35);
        });
        return;
      }

      if (tier === 'm150' || tier === 'm100') {
        // 100 pts · Transcendente (Eclipse em 3 Atos): Sub cinematográfico + Pad crescendo + Harpa + Explosão Coral!
        // Ato 1 (0.0s - 2.2s): Drone profundo da lua a aproximar-se + pulsos celestiais
        tone(42, 0.0, 4.10, 'sine', 0.80, 148);
        tone(84, 0.2, 3.90, 'triangle', 0.32, 222, 650);
        noiseSweep(0.4, 3.65, 160, 2800, 0.42);
        [0.45, 1.15, 1.85, 2.50, 3.10, 3.55].forEach(function (pt, idx) {
          const base = 329.63 * Math.pow(1.16, idx);
          tone(base, pt, 0.85, 'triangle', 0.30 + idx * 0.06);
          tone(base * 2, pt + 0.06, 0.72, 'sine', 0.22 + idx * 0.05);
        });
        // Ato 2 -> Ato 3 (Flash duplo 4.18s & 4.35s): Explosão Transcendente + Coro Multi-Camada + Harpa
        tone(195, 4.18, 1.6, 'sine', 1.0, 26);
        noiseSweep(4.18, 1.5, 3200, 220, 0.52);
        const choir = [130.81, 196.0, 261.63, 329.63, 392.0, 493.88, 523.25, 659.25, 783.99, 1046.5, 1318.5, 1567.98];
        choir.forEach(function (f, i) {
          tone(f, 4.20 + i * 0.045, 3.3, i % 3 === 0 ? 'sawtooth' : (i % 2 === 0 ? 'triangle' : 'sine'), 0.28, null, i % 3 === 0 ? 1800 : null);
        });
        // Cintilação cristalina final durante a leitura do título
        [5.05, 5.25, 5.45, 5.68, 5.92].forEach(function (st, i) {
          tone([1046.5, 1318.5, 1567.98, 2093.0, 2637.0][i], st, 0.75, 'sine', 0.22);
        });
        return;
      }

      if (tier === 'champion') {
        // Novo 1.º Lugar: fanfarra coroa real
        tone(150, 1.15, 0.95, 'sine', 0.88, 36);
        [392.0, 523.25, 659.25, 783.99].forEach(function (f, i) {
          tone(f, 0.12 + i * 0.22, 0.52, 'triangle', 0.45);
        });
        [261.63, 392.0, 523.25, 659.25, 783.99, 1046.5].forEach(function (f, i) {
          tone(f, 1.18 + i * 0.03, 1.9, 'triangle', 0.40);
        });
        return;
      }

      if (tier === 'perfect20') {
        [523.25, 659.25, 783.99, 1046.5, 1318.5].forEach(function (f, i) {
          tone(f, 0.06 + i * 0.10, 0.75, 'triangle', 0.46);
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
      } else if (id === 'ocean') {
        const src = ac.createBufferSource();
        src.buffer = createNoiseBuffer(ac, 'pink');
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
