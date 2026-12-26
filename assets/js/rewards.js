// assets/js/rewards.js — Sistema de Recompensas (Top 3 Pódio + Milestones 25/50/75/100) + Estúdio de Tema (v5.3.6)
(function () {
  'use strict';

  const STANDING_CACHE_KEY = 'ltdia_rewards_standing_v1';

  const MILESTONES = [
    { pts: 25, label: 'Pioneiro', desc: 'Sino Tibetano, Chuva em Sintra, 2 Títulos e Moldura Esmeralda (para sempre)' },
    { pts: 50, label: 'Veterano', desc: 'Temas Mocha & Tokyo Night, Café Ambiente, Binaural 14 Hz, 2 Títulos e Moldura PCB' },
    { pts: 75, label: 'Especialista', desc: 'Temas Terminal Fósforo & Sebenta, Binaural 40 Hz, Moldura Cósmica e Título 03:00' },
    { pts: 100, label: 'Lenda LTDIA', desc: 'Estúdio de Tema Customizável permanente, Moldura Lenda e Título Lenda de Sintra' },
  ];

  const REWARD_THEMES = [
    { id: 'none', label: 'Tema Padrão do Hub', desc: 'Usa o tema selecionado nas Definições', isDark: null, swatches: ['#080a12', '#141826', '#2563eb'], unlock: 'free' },
    { id: 'mocha', label: 'Catppuccin Mocha', desc: 'Pastéis suaves em fundo noite', isDark: true, swatches: ['#1e1e2e', '#252538', '#cba6f7'], unlock: 'm50_or_top3' },
    { id: 'tokyo', label: 'Tokyo Night', desc: 'Azul néon equilibrado para estudo', isDark: true, swatches: ['#1a1b26', '#212333', '#7aa2f7'], unlock: 'm50_or_top3' },
    { id: 'phosphor', label: 'Terminal Fósforo', desc: 'Preto CRT com verde técnico', isDark: true, swatches: ['#040906', '#0a140d', '#22c55e'], unlock: 'm75_or_top2' },
    { id: 'sebenta', label: 'Papel Sebenta', desc: 'Claro quente estilo caderno', isDark: false, swatches: ['#f2eadc', '#fbf7ef', '#9a3412'], unlock: 'm75_or_top2' },
    { id: 'custom', label: 'Tema Customizável', desc: 'Paleta criada no Estúdio de Tema', isDark: null, swatches: ['#000000', '#111827', '#22d3ee'], unlock: 'm100_or_top2' },
  ];

  const AVATAR_FRAMES = [
    { id: 'none', label: 'Sem moldura', cls: '', unlock: 'free' },
    { id: 'emerald', label: 'Anel Esmeralda', cls: 'rw-frame-emerald', unlock: 'm25_or_top3' },
    { id: 'pcb', label: 'Circuito PCB', cls: 'rw-frame-pcb', unlock: 'm50_or_top3' },
    { id: 'cosmic', label: 'Aura Cósmica', cls: 'rw-frame-cosmic', unlock: 'm75_or_top2' },
    { id: 'bronze', label: 'Bronze Pódio', cls: 'rw-frame-bronze', unlock: 'top3_only' },
    { id: 'silver', label: 'Prata Pódio', cls: 'rw-frame-silver', unlock: 'top2_only' },
    { id: 'gold', label: 'Ouro Campeão', cls: 'rw-frame-gold', unlock: 'top1_only' },
    { id: 'legend', label: 'Coroa Lenda 100+', cls: 'rw-frame-legend', unlock: 'm100_only' },
  ];

  const TITLES = [
    { id: 'none', label: 'Sem título', unlock: 'free' },
    { id: 'fenix', label: 'Sobrevivente do Fénix+', unlock: 'm25_or_top3' },
    { id: 'maratonista', label: 'Maratonista 50-10', unlock: 'm25_or_top3' },
    { id: 'compila', label: 'Compila à 1.ª (Mentira)', unlock: 'm50_or_top3' },
    { id: 'katex', label: 'Refém do KaTeX', unlock: 'm50_or_top3' },
    { id: 'arquiteto', label: 'Arquiteto das 03:00', unlock: 'm75_or_top2' },
    { id: 'top3', label: 'Top 3 · Pódio', unlock: 'top3_only' },
    { id: 'top2', label: 'Vice-Líder da Turma', unlock: 'top2_only' },
    { id: 'top1', label: 'N.º 1 da Turma', unlock: 'top1_only' },
    { id: 'lenda', label: 'Lenda de Sintra', unlock: 'm100_only' },
  ];

  const DEFAULT_CUSTOM_THEME = {
    bgBase: '#000000',
    surfaceStep: 12,
    accent: '#1fa1db',
    surfaceStyle: 'flat', // 'flat' | 'neon' | 'glass' | 'contrast'
    ambientGlow: 14,
  };

  let standing = { rank: null, points: 0, updatedAt: 0 };
  let activeModalTab = 'overview'; // 'overview' | 'studio' | 'cosmetics' | 'audio'
  let modalMounted = false;
  let _internalPrefsApply = false;

  try {
    const cached = JSON.parse(localStorage.getItem(STANDING_CACHE_KEY) || 'null');
    if (cached && typeof cached === 'object') {
      standing = Object.assign(standing, cached);
    }
  } catch (e) {}

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function readPrefs() {
    if (window.PortalPrefs && typeof window.PortalPrefs.loadPrefs === 'function') {
      return window.PortalPrefs.loadPrefs();
    }
    try { return JSON.parse(localStorage.getItem('portal_prefs') || '{}') || {}; } catch (e) { return {}; }
  }

  function writePrefsPatch(patch) {
    if (window.PortalPrefs && typeof window.PortalPrefs.updatePrefs === 'function') {
      _internalPrefsApply = true;
      try {
        const next = window.PortalPrefs.updatePrefs(patch);
        applyActiveRewards(next);
        syncPrefsToCloudIfAvailable(next);
        return next;
      } finally {
        _internalPrefsApply = false;
      }
    }
    const cur = readPrefs();
    const next = Object.assign({}, cur, patch);
    try { localStorage.setItem('portal_prefs', JSON.stringify(next)); } catch (e) {}
    applyActiveRewards(next);
    return next;
  }

  async function syncPrefsToCloudIfAvailable(prefsObj) {
    try {
      if (window.PortalSync && typeof window.PortalSync.syncUserStateToCloud === 'function' && window.PortalDB && window.PortalDB.client) {
        const auth = await window.PortalDB.client.auth.getUser();
        const uid = auth && auth.data && auth.data.user ? auth.data.user.id : null;
        if (uid) window.PortalSync.syncUserStateToCloud(uid, { prefs: prefsObj });
      }
    } catch (e) {}
  }

  function isRuleUnlocked(rule) {
    const pts = Number(standing.points) || 0;
    const rank = Number(standing.rank) || 999;
    switch (rule) {
      case 'free': return true;
      case 'm25_or_top3': return pts >= 25 || (rank >= 1 && rank <= 3);
      case 'm50_or_top3': return pts >= 50 || (rank >= 1 && rank <= 3);
      case 'm50_or_top2': return pts >= 50 || (rank >= 1 && rank <= 2);
      case 'm75_or_top2': return pts >= 75 || (rank >= 1 && rank <= 2);
      case 'm100_or_top2': return pts >= 100 || (rank >= 1 && rank <= 2);
      case 'm100_or_top1': return pts >= 100 || rank === 1;
      case 'top3_only': return rank >= 1 && rank <= 3;
      case 'top2_only': return rank >= 1 && rank <= 2;
      case 'top1_only': return rank === 1;
      case 'm100_only': return pts >= 100;
      default: return false;
    }
  }

  function getRuleLabel(rule) {
    switch (rule) {
      case 'free': return 'Livre';
      case 'm25_or_top3': return '25 pts ou Top 3';
      case 'm50_or_top3': return '50 pts ou Top 3';
      case 'm50_or_top2': return '50 pts ou Top 2';
      case 'm75_or_top2': return '75 pts ou Top 2';
      case 'm100_or_top2': return '100 pts ou Top 2';
      case 'm100_or_top1': return '100 pts ou 1.º Lugar';
      case 'top3_only': return 'Ativo no Top 3';
      case 'top2_only': return 'Ativo no Top 2';
      case 'top1_only': return 'Exclusivo 1.º Lugar';
      case 'm100_only': return 'Marco 100 pts (permanente)';
      default: return 'Bloqueado';
    }
  }

  function hasFullCustomStudio() {
    return isRuleUnlocked('m100_or_top1');
  }

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-f]{6}$/i.test(clean)) return { r: 10, g: 14, b: 24 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function rgbToHex(r, g, b) {
    const clamp = function (v) { return Math.max(0, Math.min(255, Math.round(v))); };
    return '#' + [clamp(r), clamp(g), clamp(b)].map(function (c) { return c.toString(16).padStart(2, '0'); }).join('');
  }

  function mixHex(hexA, hexB, weightB) {
    const a = hexToRgb(hexA);
    const b = hexToRgb(hexB);
    const w = Math.max(0, Math.min(1, weightB));
    return rgbToHex(a.r * (1 - w) + b.r * w, a.g * (1 - w) + b.g * w, a.b * (1 - w) + b.b * w);
  }

  function relativeLuminance(hex) {
    const rgb = hexToRgb(hex);
    const lin = function (c) {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * lin(rgb.r) + 0.7152 * lin(rgb.g) + 0.0722 * lin(rgb.b);
  }

  function clearCustomThemeVars(root, clearAccent) {
    const vars = [
      '--bg-base', '--bg-surface', '--bg-surface-alt', '--bg-hover', '--sidebar-base',
      '--text-primary', '--text-secondary', '--text-muted', '--border-color', '--border-strong',
      '--custom-glow-pct',
      '--bg', '--surface', '--surface-alt', '--hover', '--text', '--text-2', '--muted', '--border',
    ];
    if (clearAccent) {
      vars.push('--accent', '--on-accent', '--accent-text', '--accent-soft');
    }
    vars.forEach(function (v) { root.style.removeProperty(v); });
    root.removeAttribute('data-custom-style');
    root.removeAttribute('data-custom-glow');
    root.removeAttribute('data-rewards-custom-active');
  }

  function applyCustomTheme(root, ctRaw) {
    const ct = Object.assign({}, DEFAULT_CUSTOM_THEME, ctRaw || {});
    const bgBase = /^#[0-9a-f]{6}$/i.test(ct.bgBase) ? ct.bgBase : '#000000';
    const accent = /^#[0-9a-f]{6}$/i.test(ct.accent) ? ct.accent : '#1fa1db';
    const stepPct = Math.max(4, Math.min(24, Number(ct.surfaceStep) || 12)) / 100;
    const isLight = relativeLuminance(bgBase) > 0.38;

    const targetMix = isLight ? '#000000' : '#ffffff';
    const bgSurface = isLight ? mixHex(bgBase, '#ffffff', 0.65) : mixHex(bgBase, '#ffffff', stepPct * 0.62);
    const bgSurfaceAlt = isLight ? mixHex(bgBase, '#000000', stepPct * 0.45) : mixHex(bgBase, '#ffffff', stepPct * 0.95);
    const bgHover = isLight ? mixHex(bgBase, '#000000', stepPct * 0.75) : mixHex(bgBase, '#ffffff', stepPct * 1.25);
    const sidebarBase = isLight ? mixHex(bgBase, '#000000', 0.04) : mixHex(bgBase, '#000000', 0.35);

    const textPrimary = isLight ? '#141923' : '#f3f6fc';
    const textSecondary = isLight ? '#334155' : '#c6cfdf';
    const textMuted = isLight ? '#5a687d' : '#8b96ad';
    const border = mixHex(bgSurface, targetMix, isLight ? 0.16 : 0.14);
    const borderStrong = mixHex(bgSurface, targetMix, isLight ? 0.28 : 0.26);

    const onAccent = (1.05 / (relativeLuminance(accent) + 0.05)) >= 4.5 ? '#ffffff' : '#0b0e17';
    const accentText = isLight ? mixHex(accent, '#000000', 0.18) : mixHex(accent, '#ffffff', 0.24);

    root.classList.toggle('dark-mode', !isLight);
    root.style.setProperty('--bg-base', bgBase);
    root.style.setProperty('--bg-surface', bgSurface);
    root.style.setProperty('--bg-surface-alt', bgSurfaceAlt);
    root.style.setProperty('--bg-hover', bgHover);
    root.style.setProperty('--sidebar-base', sidebarBase);
    root.style.setProperty('--text-primary', textPrimary);
    root.style.setProperty('--text-secondary', textSecondary);
    root.style.setProperty('--text-muted', textMuted);
    root.style.setProperty('--border-color', border);
    root.style.setProperty('--border-strong', borderStrong);
    root.style.setProperty('--accent', accent);
    root.style.setProperty('--on-accent', onAccent);
    root.style.setProperty('--accent-text', accentText);
    root.style.setProperty('--accent-soft', 'color-mix(in srgb, ' + accent + ' 16%, transparent)');

    // Compatibilidade também com guia.html
    root.style.setProperty('--bg', bgBase);
    root.style.setProperty('--surface', bgSurface);
    root.style.setProperty('--surface-alt', bgSurfaceAlt);
    root.style.setProperty('--hover', bgHover);
    root.style.setProperty('--text', textPrimary);
    root.style.setProperty('--text-2', textSecondary);
    root.style.setProperty('--muted', textMuted);
    root.style.setProperty('--border', border);

    const styleMode = hasFullCustomStudio() ? (ct.surfaceStyle || 'flat') : 'flat';
    if (styleMode !== 'flat') root.setAttribute('data-custom-style', styleMode);
    else root.removeAttribute('data-custom-style');

    const glow = hasFullCustomStudio() ? Math.max(0, Math.min(40, Number(ct.ambientGlow) || 0)) : 0;
    if (glow > 0) {
      root.setAttribute('data-custom-glow', 'on');
      root.style.setProperty('--custom-glow-pct', glow + '%');
    } else {
      root.removeAttribute('data-custom-glow');
      root.style.removeProperty('--custom-glow-pct');
    }
  }

  function applyIdentityCosmetics(prefs) {
    const frameObj = AVATAR_FRAMES.find(function (f) { return f.id === (prefs.avatarFrame || 'none'); }) || AVATAR_FRAMES[0];
    const titleObj = TITLES.find(function (t) { return t.id === (prefs.userTitle || 'none'); }) || TITLES[0];
    const allFrameClasses = AVATAR_FRAMES.map(function (f) { return f.cls; }).filter(Boolean);

    // Aplicar moldura nos avatares do utilizador autenticado (Hub topbar & Sidebar)
    const avatarEls = document.querySelectorAll('#hub-user-avatar, #sidebar-user-avatar, .hub-user-chip .profile-avatar-box, .sidebar-profile .profile-avatar-box');
    avatarEls.forEach(function (el) {
      allFrameClasses.forEach(function (c) { el.classList.remove(c); });
      if (frameObj.cls) el.classList.add(frameObj.cls);
    });

    // Aplicar título discreto em linha limpa por baixo do nome/handle na sidebar e hub
    document.querySelectorAll('.rw-live-title-slot').forEach(function (n) { n.remove(); });
    if (titleObj.id !== 'none') {
      const sidebarMeta = document.querySelector('#sidebar-user-handle') || document.querySelector('#sidebar-user-name');
      if (sidebarMeta && sidebarMeta.parentElement) {
        const sbBadge = document.createElement('span');
        sbBadge.className = 'rw-title-badge rw-live-title-slot';
        sbBadge.textContent = titleObj.label;
        sidebarMeta.parentElement.appendChild(sbBadge);
      }
      const hubName = document.querySelector('#hub-user-name');
      if (hubName) {
        const hubBadge = document.createElement('span');
        hubBadge.className = 'rw-title-badge rw-live-title-slot';
        hubBadge.textContent = titleObj.label;
        hubBadge.style.marginLeft = '0.35rem';
        hubBadge.style.marginTop = '0';
        hubName.insertAdjacentElement('afterend', hubBadge);
      }
    }
  }

  function restorePrefsAccentIfNeeded(root, prefs) {
    if (!prefs) return;
    if (prefs.accent === 'custom' && /^#[0-9a-f]{6}$/i.test(prefs.customAccent || '')) {
      const hex = prefs.customAccent;
      const onAcc = (1.05 / (relativeLuminance(hex) + 0.05)) >= 4.5 ? '#ffffff' : '#0b0e17';
      root.setAttribute('data-accent', 'custom');
      root.style.setProperty('--accent', hex);
      root.style.setProperty('--on-accent', onAcc);
      root.style.removeProperty('--accent-text');
      root.style.removeProperty('--accent-soft');
    } else {
      root.style.removeProperty('--accent');
      root.style.removeProperty('--on-accent');
      root.style.removeProperty('--accent-text');
      root.style.removeProperty('--accent-soft');
    }
  }

  function applyActiveRewards(prefsInput) {
    const prefs = prefsInput || readPrefs();
    const root = document.documentElement;
    const rt = prefs.rewardTheme || 'none';
    const wasCustom = root.getAttribute('data-rewards-custom-active') === '1';

    clearCustomThemeVars(root, wasCustom);
    if (rt && rt !== 'none') {
      const meta = REWARD_THEMES.find(function (t) { return t.id === rt; });
      if (meta && rt === 'custom') {
        root.setAttribute('data-reward-theme', 'custom');
        root.setAttribute('data-rewards-custom-active', '1');
        applyCustomTheme(root, prefs.customTheme);
      } else if (meta) {
        root.setAttribute('data-reward-theme', rt);
        // Presets de recompensa têm a sua própria paleta; limpar inline accent apenas enquanto o preset está ativo
        root.style.removeProperty('--accent');
        root.style.removeProperty('--on-accent');
        root.style.removeProperty('--accent-text');
        root.style.removeProperty('--accent-soft');
        if (typeof meta.isDark === 'boolean') root.classList.toggle('dark-mode', meta.isDark);
      } else {
        root.removeAttribute('data-reward-theme');
        restorePrefsAccentIfNeeded(root, prefs);
      }
    } else {
      root.removeAttribute('data-reward-theme');
      if (wasCustom || prefs.accent === 'custom') {
        restorePrefsAccentIfNeeded(root, prefs);
      }
    }

    applyIdentityCosmetics(prefs);
  }

  function reconcileEquippedPrefs() {
    const prefs = readPrefs();
    const patch = {};
    let changed = false;

    const rt = REWARD_THEMES.find(function (t) { return t.id === (prefs.rewardTheme || 'none'); });
    if (rt && rt.id !== 'none' && !isRuleUnlocked(rt.unlock)) {
      patch.rewardTheme = 'none';
      changed = true;
    }

    const fr = AVATAR_FRAMES.find(function (f) { return f.id === (prefs.avatarFrame || 'none'); });
    if (fr && fr.id !== 'none' && !isRuleUnlocked(fr.unlock)) {
      patch.avatarFrame = 'none';
      changed = true;
    }

    const ti = TITLES.find(function (t) { return t.id === (prefs.userTitle || 'none'); });
    if (ti && ti.id !== 'none' && !isRuleUnlocked(ti.unlock)) {
      patch.userTitle = 'none';
      changed = true;
    }

    if (window.PortalFocusAudio) {
      const bell = window.PortalFocusAudio.BELLS.find(function (b) { return b.id === (prefs.pomoSound || 'soft'); });
      if (bell && !isRuleUnlocked(bell.unlock)) { patch.pomoSound = 'soft'; changed = true; }
      const amb = window.PortalFocusAudio.AMBIENTS.find(function (a) { return a.id === (prefs.pomoAmbient || 'off'); });
      if (amb && !isRuleUnlocked(amb.unlock)) { patch.pomoAmbient = 'off'; changed = true; }
    }

    if (changed) writePrefsPatch(patch);
    else applyActiveRewards(prefs);
  }

  function syncFromLeaderboard(board, currentProfile) {
    if (!board || !Array.isArray(board.overall) || !currentProfile) return standing;
    const norm = (window.PortalUtils && window.PortalUtils.normName) || function (s) { return String(s || '').trim().toLowerCase(); };
    const myName = norm(currentProfile.display_name);
    const myUser = norm(currentProfile.username);
    const idx = board.overall.findIndex(function (r) {
      return (myName && r.key === myName) || (myUser && norm(r.username) === myUser);
    });
    if (idx >= 0) {
      const row = board.overall[idx];
      standing = {
        rank: row.totalPoints > 0 ? (idx + 1) : null,
        points: Number(row.totalPoints) || 0,
        updatedAt: Date.now(),
      };
    } else {
      standing = { rank: null, points: 0, updatedAt: Date.now() };
    }
    try { localStorage.setItem(STANDING_CACHE_KEY, JSON.stringify(standing)); } catch (e) {}
    reconcileEquippedPrefs();
    return standing;
  }

  function encodeThemeCode(ct) {
    const clean = {
      b: ct.bgBase || '#000000',
      s: Number(ct.surfaceStep) || 12,
      a: ct.accent || '#1fa1db',
      m: ct.surfaceStyle || 'flat',
      g: Number(ct.ambientGlow) || 0,
    };
    return 'LTDIA-T1-' + btoa(JSON.stringify(clean));
  }

  function decodeThemeCode(code) {
    const raw = String(code || '').trim();
    if (!raw.startsWith('LTDIA-T1-')) throw new Error('Código inválido (deve começar por LTDIA-T1-).');
    const obj = JSON.parse(atob(raw.slice(9)));
    if (!/^#[0-9a-f]{6}$/i.test(obj.b || '') || !/^#[0-9a-f]{6}$/i.test(obj.a || '')) {
      throw new Error('Cores hexadecimais inválidas no código.');
    }
    const allowedStyles = ['flat', 'neon', 'glass', 'contrast'];
    return {
      bgBase: obj.b,
      surfaceStep: Math.max(4, Math.min(24, Number(obj.s) || 12)),
      accent: obj.a,
      surfaceStyle: allowedStyles.includes(obj.m) ? obj.m : 'flat',
      ambientGlow: Math.max(0, Math.min(40, Number(obj.g) || 0)),
    };
  }

  /* ==================== UI MODAL · RECOMPENSAS & ESTÚDIO DE TEMA ==================== */

  function ensureModalDom() {
    if (modalMounted) return;
    modalMounted = true;
    const div = document.createElement('div');
    div.id = 'rewards-studio-modal';
    div.className = 'rw-modal-backdrop hidden';
    div.setAttribute('role', 'dialog');
    div.setAttribute('aria-modal', 'true');
    div.setAttribute('aria-labelledby', 'rw-modal-title');
    div.innerHTML =
      '<div class="rw-modal-card">' +
        '<div class="rw-head">' +
          '<div>' +
            '<h2 id="rw-modal-title" style="margin:0;font-size:1.1rem;font-weight:780;">Recompensas do Pódio & Estúdio de Tema</h2>' +
            '<div style="font-size:0.78rem;color:var(--text-muted,#8f98b8);">Sem moedas nem gastar pontos: desbloqueia perks pelo Top 3 e para sempre nos marcos 25 / 50 / 75 / 100 pts.</div>' +
          '</div>' +
          '<button id="rw-close" type="button" class="btn btn-outline btn-sm">Fechar ✕</button>' +
        '</div>' +
        '<div id="rw-tabs" class="rw-tabs">' +
          '<button type="button" class="rw-tab is-active" data-rw-tab="overview">Pódio & Marcos</button>' +
          '<button type="button" class="rw-tab" data-rw-tab="cosmetics">Temas, Molduras & Títulos</button>' +
          '<button type="button" class="rw-tab" data-rw-tab="audio">Sons Pomodoro</button>' +
          '<button type="button" class="rw-tab" data-rw-tab="studio">Estúdio Custom</button>' +
        '</div>' +
        '<div id="rw-body" class="rw-body"></div>' +
      '</div>';
    document.body.appendChild(div);

    div.addEventListener('click', function (e) {
      if (e.target === div || e.target.closest('#rw-close')) {
        div.classList.add('hidden');
        if (window.PortalFocusAudio) window.PortalFocusAudio.stopAmbient();
        return;
      }
      const tabBtn = e.target.closest('[data-rw-tab]');
      if (tabBtn) {
        const nextTab = tabBtn.getAttribute('data-rw-tab');
        if (activeModalTab === 'audio' && nextTab !== 'audio' && window.PortalFocusAudio) {
          window.PortalFocusAudio.stopAmbient();
        }
        activeModalTab = nextTab;
        renderRewardsModal();
        return;
      }
      if (e.target.closest('#rw-ct-reset')) {
        writePrefsPatch({ rewardTheme: 'custom', customTheme: Object.assign({}, DEFAULT_CUSTOM_THEME) });
        renderRewardsModal();
        return;
      }
      const eqTheme = e.target.closest('[data-equip-theme]');
      if (eqTheme && !eqTheme.disabled) {
        const id = eqTheme.getAttribute('data-equip-theme');
        writePrefsPatch({ rewardTheme: id });
        renderRewardsModal();
        return;
      }
      const eqFrame = e.target.closest('[data-equip-frame]');
      if (eqFrame && !eqFrame.disabled) {
        writePrefsPatch({ avatarFrame: eqFrame.getAttribute('data-equip-frame') });
        renderRewardsModal();
        return;
      }
      const eqTitle = e.target.closest('[data-equip-title]');
      if (eqTitle && !eqTitle.disabled) {
        writePrefsPatch({ userTitle: eqTitle.getAttribute('data-equip-title') });
        renderRewardsModal();
        return;
      }
      const eqBell = e.target.closest('[data-equip-bell]');
      if (eqBell && !eqBell.disabled) {
        const bid = eqBell.getAttribute('data-equip-bell');
        writePrefsPatch({ pomoSound: bid });
        if (window.PortalFocusAudio) window.PortalFocusAudio.playBell(bid, 0.5);
        renderRewardsModal();
        return;
      }
      const testBell = e.target.closest('[data-test-bell]');
      if (testBell && window.PortalFocusAudio) {
        window.PortalFocusAudio.playBell(testBell.getAttribute('data-test-bell'), 0.5);
        return;
      }
      const eqAmb = e.target.closest('[data-equip-amb]');
      if (eqAmb && !eqAmb.disabled) {
        const aid = eqAmb.getAttribute('data-equip-amb');
        writePrefsPatch({ pomoAmbient: aid });
        if (window.PortalFocusAudio) {
          if (aid === 'off') window.PortalFocusAudio.stopAmbient();
          else window.PortalFocusAudio.startAmbient(aid, Number(readPrefs().pomoVolume) || 0.35);
        }
        renderRewardsModal();
        return;
      }
      const stopAmb = e.target.closest('#rw-stop-preview');
      if (stopAmb && window.PortalFocusAudio) {
        window.PortalFocusAudio.stopAmbient();
        return;
      }
      const bgPreset = e.target.closest('[data-ct-bg]');
      if (bgPreset) {
        updateCustomThemeField('bgBase', bgPreset.getAttribute('data-ct-bg'));
        return;
      }
      const styleBtn = e.target.closest('[data-ct-style]');
      if (styleBtn && !styleBtn.disabled) {
        updateCustomThemeField('surfaceStyle', styleBtn.getAttribute('data-ct-style'));
        return;
      }
      if (e.target.closest('#rw-export-code')) {
        const prefs = readPrefs();
        const code = encodeThemeCode(Object.assign({}, DEFAULT_CUSTOM_THEME, prefs.customTheme || {}));
        if (navigator.clipboard) navigator.clipboard.writeText(code).catch(function () {});
        const inp = document.getElementById('rw-code-input');
        if (inp) inp.value = code;
        return;
      }
      if (e.target.closest('#rw-import-code')) {
        const inp = document.getElementById('rw-code-input');
        if (!inp || !inp.value.trim()) return;
        try {
          const decoded = decodeThemeCode(inp.value);
          writePrefsPatch({ rewardTheme: 'custom', customTheme: decoded });
          renderRewardsModal();
        } catch (err) {
          inp.placeholder = err.message;
          inp.value = '';
        }
      }
    });

    div.addEventListener('input', function (e) {
      if (e.target.id === 'rw-ct-bg-picker') {
        updateCustomThemeField('bgBase', e.target.value, true);
        const lbl = document.getElementById('rw-ct-bg-hex');
        if (lbl) lbl.textContent = String(e.target.value || '').toUpperCase();
      } else if (e.target.id === 'rw-ct-accent-picker') {
        updateCustomThemeField('accent', e.target.value, true);
        const lbl = document.getElementById('rw-ct-accent-hex');
        if (lbl) lbl.textContent = String(e.target.value || '').toUpperCase();
      } else if (e.target.id === 'rw-ct-surface-step') {
        updateCustomThemeField('surfaceStep', Number(e.target.value), true);
        const lbl = document.getElementById('rw-ct-step-val');
        if (lbl) lbl.textContent = e.target.value + '%';
      } else if (e.target.id === 'rw-ct-glow') {
        updateCustomThemeField('ambientGlow', Number(e.target.value), true);
        const lbl = document.getElementById('rw-ct-glow-val');
        if (lbl) lbl.textContent = e.target.value + '%';
      } else if (e.target.id === 'rw-vol-range') {
        const v = Number(e.target.value) / 100;
        writePrefsPatch({ pomoVolume: v });
        const lbl = document.getElementById('rw-vol-val');
        if (lbl) lbl.textContent = e.target.value + '%';
        if (window.PortalFocusAudio) window.PortalFocusAudio.setVolume(v);
      }
    });

    document.addEventListener('keydown', function (e) {
      if (e.key === 'Escape' && !div.classList.contains('hidden')) {
        div.classList.add('hidden');
        if (window.PortalFocusAudio) window.PortalFocusAudio.stopAmbient();
      }
    });
  }

  function updateCustomThemeField(key, val, skipFullRerender) {
    if (!isRuleUnlocked('m100_or_top2')) return;
    const prefs = readPrefs();
    const ct = Object.assign({}, DEFAULT_CUSTOM_THEME, prefs.customTheme || {});
    ct[key] = val;
    writePrefsPatch({ rewardTheme: 'custom', customTheme: ct });
    if (!skipFullRerender) renderRewardsModal();
  }

  function renderRewardsModal() {
    ensureModalDom();
    const prefs = readPrefs();
    const pts = Number(standing.points) || 0;
    const rank = Number(standing.rank) || null;
    const rankTxt = rank === 1 ? '🥇 1.º Lugar (Acesso Total)' : rank === 2 ? '🥈 2.º Lugar (Tier Prata)' : rank === 3 ? '🥉 3.º Lugar (Tier Bronze)' : (rank ? (rank + '.º Lugar (Marcos Permanentes)') : 'Sem classificação no Pódio');

    document.querySelectorAll('#rw-tabs [data-rw-tab]').forEach(function (b) {
      b.classList.toggle('is-active', b.getAttribute('data-rw-tab') === activeModalTab);
    });

    const body = document.getElementById('rw-body');

    if (activeModalTab === 'overview') {
      const nextMs = MILESTONES.find(function (m) { return pts < m.pts; });
      body.innerHTML =
        '<div class="rw-status-banner">' +
          '<div><strong style="font-size:1rem;">' + esc(rankTxt) + '</strong>' +
          '<div style="font-size:0.8rem;color:var(--text-secondary,#c9d0e4);">Tens <strong>' + pts + ' pontos</strong> lifetime no Pódio' + (nextMs ? (' · faltam ' + (nextMs.pts - pts) + ' pts para o marco "' + nextMs.label + '" (' + nextMs.pts + ' pts)') : ' · todos os marcos permanentes desbloqueados!') + '</div></div>' +
          '<span class="rw-title-badge">' + pts + ' pts</span>' +
        '</div>' +
        '<div><strong style="font-size:0.84rem;display:block;margin-bottom:0.45rem;">Marcos Permanentes (nunca se perdem)</strong>' +
        '<div class="rw-milestone-grid">' +
          MILESTONES.map(function (m) {
            const ok = pts >= m.pts;
            return '<div class="rw-ms-card' + (ok ? ' is-unlocked' : '') + '">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;"><strong>' + m.pts + ' pts</strong><span style="font-size:0.72rem;font-weight:700;">' + (ok ? '✓ Ativo' : 'Bloqueado') + '</span></div>' +
              '<div style="font-size:0.82rem;font-weight:700;">' + esc(m.label) + '</div>' +
              '<div style="font-size:0.73rem;color:var(--text-muted,#8f98b8);">' + esc(m.desc) + '</div>' +
            '</div>';
          }).join('') +
        '</div></div>' +
        '<div><strong style="font-size:0.84rem;display:block;margin-bottom:0.45rem;">Perks Dinâmicos do Top 3 (enquanto mantiveres o lugar)</strong>' +
        '<div class="rw-item-grid">' +
          '<div class="rw-item-card' + (rank === 1 ? ' is-equipped' : '') + '"><strong>🥇 1.º Lugar · Campeão</strong><span style="font-size:0.76rem;color:var(--text-secondary);">Acesso total a todos os temas, sons, Estúdio de Tema Completo (Neon/Vidro/Glow + Código), Moldura Ouro e título N.º 1.</span></div>' +
          '<div class="rw-item-card' + (rank === 2 ? ' is-equipped' : '') + '"><strong>🥈 2.º Lugar · Vice-Líder</strong><span style="font-size:0.76rem;color:var(--text-secondary);">Todos os 4 temas exclusivos, todos os sons (incl. Binaural 40 Hz), Estúdio de Tema Base, Moldura Prata e título Vice-Líder.</span></div>' +
          '<div class="rw-item-card' + (rank === 3 ? ' is-equipped' : '') + '"><strong>🥉 3.º Lugar · Pódio</strong><span style="font-size:0.76rem;color:var(--text-secondary);">Mocha & Tokyo Night, Sino Tibetano, Chuva em Sintra, Binaural 14 Hz, Moldura Bronze e título Top 3.</span></div>' +
        '</div></div>';
      return;
    }

    if (activeModalTab === 'cosmetics') {
      const curTheme = prefs.rewardTheme || 'none';
      const curFrame = prefs.avatarFrame || 'none';
      const curTitle = prefs.userTitle || 'none';

      body.innerHTML =
        '<div><strong style="font-size:0.84rem;display:block;margin-bottom:0.45rem;">Temas Exclusivos</strong>' +
        '<div class="rw-item-grid">' +
          REWARD_THEMES.map(function (t) {
            const unlocked = isRuleUnlocked(t.unlock);
            const eq = curTheme === t.id;
            return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (!unlocked ? ' is-locked' : '') + '">' +
              '<div style="display:flex;justify-content:space-between;align-items:center;gap:0.4rem;"><strong>' + esc(t.label) + '</strong><span class="rw-swatches">' + t.swatches.map(function (s) { return '<span class="rw-swatch" style="background:' + s + '"></span>'; }).join('') + '</span></div>' +
              '<div style="font-size:0.75rem;color:var(--text-muted);">' + esc(t.desc) + '</div>' +
              '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-theme="' + t.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? 'Equipado ✓' : (unlocked ? 'Aplicar' : ('🔒 ' + getRuleLabel(t.unlock)))) + '</button>' +
            '</div>';
          }).join('') +
        '</div></div>' +

        '<div><strong style="font-size:0.84rem;display:block;margin-bottom:0.45rem;">Molduras de Avatar (pré-visualização com o teu avatar)</strong>' +
        '<div class="rw-item-grid">' +
          (function () {
            const srcAv = document.querySelector('#sidebar-user-avatar, #hub-user-avatar');
            const imgEl = srcAv ? srcAv.querySelector('img') : null;
            const bgCss = srcAv && srcAv.style && srcAv.style.background ? srcAv.style.background : 'var(--accent,#2563eb)';
            const avInner = imgEl && imgEl.src ? ('<img src="' + esc(imgEl.src) + '" alt="">') : esc((srcAv && srcAv.textContent && srcAv.textContent.trim()) || '🎓');
            return AVATAR_FRAMES.map(function (f) {
              const unlocked = isRuleUnlocked(f.unlock);
              const eq = curFrame === f.id;
              return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (!unlocked ? ' is-locked' : '') + '">' +
                '<div style="display:flex;align-items:center;gap:0.65rem;"><span class="rw-preview-avatar ' + f.cls + '" style="background:' + esc(bgCss) + ';">' + avInner + '</span><strong>' + esc(f.label) + '</strong></div>' +
                '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-frame="' + f.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? 'Equipada ✓' : (unlocked ? 'Equipar' : ('🔒 ' + getRuleLabel(f.unlock)))) + '</button>' +
              '</div>';
            }).join('');
          })() +
        '</div></div>' +

        '<div><strong style="font-size:0.84rem;display:block;margin-bottom:0.45rem;">Títulos LTDIA</strong>' +
        '<div class="rw-item-grid">' +
          TITLES.map(function (t) {
            const unlocked = isRuleUnlocked(t.unlock);
            const eq = curTitle === t.id;
            return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (!unlocked ? ' is-locked' : '') + '">' +
              '<div><span class="rw-title-badge">' + esc(t.label) + '</span></div>' +
              '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-title="' + t.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? 'Equipado ✓' : (unlocked ? 'Equipar' : ('🔒 ' + getRuleLabel(t.unlock)))) + '</button>' +
            '</div>';
          }).join('') +
        '</div></div>';
      return;
    }

    if (activeModalTab === 'audio') {
      const fa = window.PortalFocusAudio;
      const curBell = prefs.pomoSound || 'soft';
      const curAmb = prefs.pomoAmbient || 'off';
      const curVol = Math.round((Number(prefs.pomoVolume) || 0.35) * 100);

      body.innerHTML =
        '<div class="rw-control-box">' +
          '<div style="display:flex;justify-content:space-between;align-items:center;gap:0.5rem;">' +
            '<strong>Volume dos sons Pomodoro (<span id="rw-vol-val">' + curVol + '%</span>)</strong>' +
            '<button id="rw-stop-preview" type="button" class="btn btn-outline btn-sm">Parar prévia</button>' +
          '</div>' +
          '<input id="rw-vol-range" type="range" min="5" max="100" value="' + curVol + '">' +
        '</div>' +
        '<div><strong style="font-size:0.84rem;display:block;margin-bottom:0.45rem;">Sino de Fim de Bloco (Web Audio · 0 KB)</strong>' +
        '<div class="rw-item-grid">' +
          (fa ? fa.BELLS : []).map(function (b) {
            const unlocked = isRuleUnlocked(b.unlock);
            const eq = curBell === b.id;
            return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (!unlocked ? ' is-locked' : '') + '">' +
              '<div><strong>' + esc(b.label) + '</strong><div style="font-size:0.75rem;color:var(--text-muted);">' + esc(b.desc) + '</div></div>' +
              '<div style="display:flex;gap:0.35rem;">' +
                '<button type="button" class="btn btn-sm btn-outline" data-test-bell="' + b.id + '">Ouvir</button>' +
                '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" style="flex:1;" data-equip-bell="' + b.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? 'Ativo ✓' : (unlocked ? 'Escolher' : ('🔒 ' + getRuleLabel(b.unlock)))) + '</button>' +
              '</div>' +
            '</div>';
          }).join('') +
        '</div></div>' +
        '<div><strong style="font-size:0.84rem;display:block;margin-bottom:0.45rem;">Som Ambiente Durante Foco (50 min)</strong>' +
        '<div class="rw-item-grid">' +
          (fa ? fa.AMBIENTS : []).map(function (a) {
            const unlocked = isRuleUnlocked(a.unlock);
            const eq = curAmb === a.id;
            return '<div class="rw-item-card' + (eq ? ' is-equipped' : '') + (!unlocked ? ' is-locked' : '') + '">' +
              '<div><strong>' + esc(a.label) + '</strong><div style="font-size:0.75rem;color:var(--text-muted);">' + esc(a.desc) + '</div></div>' +
              '<button type="button" class="btn btn-sm ' + (eq ? 'btn-primary' : 'btn-outline') + '" data-equip-amb="' + a.id + '"' + (!unlocked ? ' disabled' : '') + '>' + (eq ? 'Selecionado ✓' : (unlocked ? 'Usar & Ouvir' : ('🔒 ' + getRuleLabel(a.unlock)))) + '</button>' +
            '</div>';
          }).join('') +
        '</div></div>';
      return;
    }

    // Tab: Estúdio Custom
    const canBase = isRuleUnlocked('m100_or_top2');
    const canFull = hasFullCustomStudio();
    const ct = Object.assign({}, DEFAULT_CUSTOM_THEME, prefs.customTheme || {});

    if (!canBase) {
      body.innerHTML =
        '<div class="rw-status-banner">' +
          '<div><strong>🔒 Estúdio de Tema Customizável bloqueado</strong>' +
          '<div style="font-size:0.8rem;color:var(--text-secondary);">Desbloqueia no <strong>2.º Lugar</strong> (Modo Base), no <strong>1.º Lugar</strong> (Modo Completo) ou para sempre ao atingir <strong>100 pontos</strong> no Pódio.</div></div>' +
        '</div>';
      return;
    }

    body.innerHTML =
      '<div class="rw-studio-grid">' +
        '<div class="rw-control-box">' +
          '<strong>1. Base & Fundo (contraste WCAG automático)</strong>' +
          '<div style="display:flex;align-items:center;gap:0.6rem;">' +
            '<input id="rw-ct-bg-picker" type="color" value="' + esc(ct.bgBase) + '" style="width:44px;height:34px;border:0;background:transparent;cursor:pointer;">' +
            '<code id="rw-ct-bg-hex" style="font-size:0.82rem;">' + esc(ct.bgBase.toUpperCase()) + '</code>' +
          '</div>' +
          '<div class="rw-preset-row">' +
            '<button type="button" class="rw-chip-btn" data-ct-bg="#000000">AMOLED #000</button>' +
            '<button type="button" class="rw-chip-btn" data-ct-bg="#0b0e17">Obsidian</button>' +
            '<button type="button" class="rw-chip-btn" data-ct-bg="#111827">Slate</button>' +
            '<button type="button" class="rw-chip-btn" data-ct-bg="#f4efe6">Papel</button>' +
          '</div>' +
        '</div>' +
        '<div class="rw-control-box">' +
          '<strong>2. Elevação dos Cartões & Cor de Acento</strong>' +
          '<label style="font-size:0.78rem;display:flex;flex-direction:column;gap:0.25rem;"><span>Contraste das superfícies (<span id="rw-ct-step-val">' + ct.surfaceStep + '%</span>)</span>' +
            '<input id="rw-ct-surface-step" type="range" min="4" max="24" value="' + ct.surfaceStep + '">' +
          '</label>' +
          '<div style="display:flex;align-items:center;gap:0.6rem;">' +
            '<input id="rw-ct-accent-picker" type="color" value="' + esc(ct.accent) + '" style="width:44px;height:34px;border:0;background:transparent;cursor:pointer;">' +
            '<span style="font-size:0.8rem;">Cor de Acento: <code id="rw-ct-accent-hex">' + esc(ct.accent.toUpperCase()) + '</code></span>' +
          '</div>' +
        '</div>' +
        '<div class="rw-control-box">' +
          '<strong>3. Estilo Visual & Brilho ' + (canFull ? '' : '(Exclusivo 1.º Lugar / 100 pts)') + '</strong>' +
          '<div class="rw-preset-row">' +
            [
              { id: 'flat', l: 'Plano' },
              { id: 'neon', l: 'Bordas Neon' },
              { id: 'glass', l: 'Vidro / Blur' },
              { id: 'contrast', l: 'Alto Contraste' },
            ].map(function (st) {
              return '<button type="button" class="rw-chip-btn' + (ct.surfaceStyle === st.id ? ' is-active' : '') + '" data-ct-style="' + st.id + '"' + (!canFull && st.id !== 'flat' ? ' disabled' : '') + '>' + st.l + '</button>';
            }).join('') +
          '</div>' +
          '<label style="font-size:0.78rem;display:flex;flex-direction:column;gap:0.25rem;"><span>Brilho Ambiente (<span id="rw-ct-glow-val">' + (canFull ? ct.ambientGlow : 0) + '%</span>)</span>' +
            '<input id="rw-ct-glow" type="range" min="0" max="40" value="' + (canFull ? ct.ambientGlow : 0) + '"' + (!canFull ? ' disabled' : '') + '>' +
          '</label>' +
        '</div>' +
        '<div class="rw-control-box">' +
          '<strong>4. Partilhar, Importar ou Repor</strong>' +
          '<input id="rw-code-input" type="text" class="control-input" placeholder="Cola aqui um código LTDIA-T1-...">' +
          '<div style="display:flex;gap:0.4rem;flex-wrap:wrap;">' +
            '<button id="rw-export-code" type="button" class="btn btn-outline btn-sm">Copiar código</button>' +
            '<button id="rw-import-code" type="button" class="btn btn-primary btn-sm">Importar</button>' +
            '<button id="rw-ct-reset" type="button" class="btn btn-outline btn-sm">Repor padrão</button>' +
          '</div>' +
        '</div>' +
      '</div>';
  }

  function openRewardsModal(tab) {
    if (tab) activeModalTab = tab;
    ensureModalDom();
    renderRewardsModal();
    document.getElementById('rewards-studio-modal').classList.remove('hidden');
  }

  function hookPortalPrefs() {
    if (!window.PortalPrefs || window.PortalPrefs._rewardsHooked) return;
    window.PortalPrefs._rewardsHooked = true;

    const origApply = window.PortalPrefs.applyPrefs;
    window.PortalPrefs.applyPrefs = function (p) {
      const res = origApply(p);
      applyActiveRewards(res);
      return res;
    };

    const origUpdate = window.PortalPrefs.updatePrefs;
    window.PortalPrefs.updatePrefs = function (patch, onApplied) {
      const nextPatch = Object.assign({}, patch || {});
      // Se o utilizador alterou tema ou cor nas Definições, desativa o rewardTheme para respeitar a escolha
      if (!_internalPrefsApply && (Object.prototype.hasOwnProperty.call(nextPatch, 'theme') || Object.prototype.hasOwnProperty.call(nextPatch, 'accent') || Object.prototype.hasOwnProperty.call(nextPatch, 'customAccent')) && !Object.prototype.hasOwnProperty.call(nextPatch, 'rewardTheme')) {
        nextPatch.rewardTheme = 'none';
      }
      return origUpdate(nextPatch, onApplied);
    };
  }

  function injectHubShortcut() {
    const podiumBtn = document.getElementById('hub-podium-btn');
    if (podiumBtn && !document.getElementById('hub-rewards-btn')) {
      const btn = document.createElement('button');
      btn.id = 'hub-rewards-btn';
      btn.type = 'button';
      btn.className = 'btn btn-outline btn-sm';
      btn.title = 'Recompensas do Pódio & Estúdio de Tema';
      btn.textContent = '★ Recompensas';
      btn.addEventListener('click', function () { openRewardsModal('overview'); });
      podiumBtn.insertAdjacentElement('afterend', btn);
    }
  }

  function init() {
    hookPortalPrefs();
    applyActiveRewards(readPrefs());
    if (document.readyState === 'loading') {
      document.addEventListener('DOMContentLoaded', function () {
        injectHubShortcut();
        applyActiveRewards(readPrefs());
      });
    } else {
      injectHubShortcut();
    }
  }

  window.PortalRewards = {
    MILESTONES: MILESTONES,
    REWARD_THEMES: REWARD_THEMES,
    AVATAR_FRAMES: AVATAR_FRAMES,
    TITLES: TITLES,
    getStanding: function () { return Object.assign({}, standing); },
    isRuleUnlocked: isRuleUnlocked,
    getRuleLabel: getRuleLabel,
    syncFromLeaderboard: syncFromLeaderboard,
    applyActiveRewards: applyActiveRewards,
    openRewardsModal: openRewardsModal,
    encodeThemeCode: encodeThemeCode,
    decodeThemeCode: decodeThemeCode,
  };

  init();
})();
