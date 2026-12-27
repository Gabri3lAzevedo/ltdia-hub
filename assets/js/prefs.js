(function () {
  'use strict';

  const PREFS_KEY = 'portal_prefs';
  const DARK_KEY = 'moodle_sim_dark_mode';

  const THEMES = [
    { id: 'amoled', label: 'Meia-Noite', desc: 'Preto OLED puro', isDark: true, swatches: ['#000000', '#10131d', '#3b82f6'] },
    { id: 'dark', label: 'Escuro Slate', desc: 'Ardósia padrão', isDark: true, swatches: ['#080a12', '#141826', '#2563eb'] },
    { id: 'nord', label: 'Nord', desc: 'Azul ártico suave', isDark: true, swatches: ['#1b202b', '#282f3e', '#88c0d0'] },
    { id: 'dracula', label: 'Drácula', desc: 'Roxo clássico', isDark: true, swatches: ['#242632', '#343748', '#bd93f9'] },
    { id: 'forest', label: 'Floresta', desc: 'Verde profundo', isDark: true, swatches: ['#101c17', '#1d3229', '#34d399'] },
    { id: 'espresso', label: 'Café', desc: 'Castanho quente', isDark: true, swatches: ['#1f1814', '#322721', '#f59e0b'] },
    { id: 'light', label: 'Claro Suave', desc: 'Anti-brilho AA', isDark: false, swatches: ['#dde6f4', '#f8faff', '#2563eb'] },
    { id: 'sepia', label: 'Sépia', desc: 'Papel quente', isDark: false, swatches: ['#e6dbc6', '#faf4e8', '#b45309'] },
    { id: 'mint', label: 'Menta', desc: 'Verde-claro calmo', isDark: false, swatches: ['#d6e9df', '#f4fbf7', '#0d9488'] },
  ];

  const ACCENTS = [
    { id: 'blue', label: 'Azul ISCTE', color: '#2563eb' },
    { id: 'cyan', label: 'Ciano', color: '#0891b2' },
    { id: 'violet', label: 'Violeta', color: '#7c3aed' },
    { id: 'emerald', label: 'Esmeralda', color: '#16a34a' },
    { id: 'amber', label: 'Âmbar', color: '#d97706' },
    { id: 'rose', label: 'Rosa', color: '#db2777' },
  ];

  const NAV_GROUPS = [
    {
      label: 'Interface',
      items: [
        { id: 'themes', label: 'Temas & Cores', icon: 'sparkles' },
        { id: 'layout', label: 'Aparência & Grelha', icon: 'grid' },
        { id: 'features', label: 'Painel & Cartões', icon: 'slides' },
      ],
    },
    {
      label: 'Comportamento',
      items: [
        { id: 'study', label: 'Estudo & Navegação', icon: 'book' },
        { id: 'shortcuts', label: 'Atalhos', icon: 'practice' },
      ],
    },
    {
      label: 'Sistema',
      items: [
        { id: 'system', label: 'Dados & Backup', icon: 'shield' },
      ],
    },
  ];

  const AUDIO_RATES = [
    { id: '0.75', label: '0.75×' },
    { id: '1', label: '1×' },
    { id: '1.25', label: '1.25×' },
    { id: '1.5', label: '1.5×' },
    { id: '1.75', label: '1.75×' },
    { id: '2', label: '2×' },
  ];

  const DEFAULT_PREFS = {
    // Temas & Cores
    theme: 'dark',
    resumosTheme: 'light',       // 'light' (padrão) | 'hub' (seguir tema do Hub) | 'dark'
    lastDarkTheme: 'dark',
    lastLightTheme: 'light',
    accent: 'blue',              // preset id ou 'custom'
    customAccent: '#2563eb',     // hex livre quando accent === 'custom'

    // Aparência & Grelha
    fontScale: 'normal',         // 'small' | 'normal' | 'large'
    fontFamily: 'system',        // 'system' | 'serif' | 'mono'
    contentWidth: 'normal',      // 'normal' | 'wide' | 'full'
    radius: 'normal',            // 'sharp' | 'normal' | 'round'
    density: 'comfortable',      // 'comfortable' | 'compact'
    reduceMotion: false,
    showCourseWatermarks: true,
    hideChatDock: false,

    // Painel & Cartões
    showKpis: true,
    showContinueBanner: true,
    showGrade20: true,
    showHubTimeline: true,
    showPresencePills: true,
    showHubPulse: true,

    // Estudo & Navegação
    defaultOrder: 'desc',        // 'desc' (mais recente) | 'asc' (mais antigo)
    accordionMode: 'first',      // 'first' | 'all' | 'none'
    defaultSection: 'auto',      // 'auto' | 'powerpoint' | 'resumos' | 'testes' | 'exame'
    openSimNewTab: false,
    openMatSameTab: false,
    startViewerFocusMode: false,
    audioDefaultRate: '1',       // '0.75' | '1' | '1.25' | '1.5' | '1.75' | '2'
    enableSingleKeyShortcuts: true,
    autoOpenUpcomingExam: true,
  };

  let activeTab = 'themes'; // 'themes' | 'layout' | 'features' | 'study' | 'shortcuts' | 'system'

  const U = window.PortalUtils || {};
  const safeGet = U.safeGet || function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const safeSet = U.safeSet || function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };
  const escapeHtml = U.escapeHtml || function (v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };

  function getThemeMeta(id) {
    return THEMES.find(function (t) { return t.id === id; }) || THEMES.find(function (t) { return t.id === 'dark'; }) || THEMES[0];
  }

  function getAccentMeta(id) {
    return ACCENTS.find(function (a) { return a.id === id; }) || ACCENTS[0];
  }

  function getNavItemMeta(id) {
    for (let g = 0; g < NAV_GROUPS.length; g++) {
      const items = NAV_GROUPS[g].items;
      for (let i = 0; i < items.length; i++) {
        if (items[i].id === id) return items[i];
      }
    }
    return NAV_GROUPS[0].items[0];
  }

  function hexToRgb(hex) {
    const clean = String(hex || '').replace('#', '').trim();
    if (!/^[0-9a-f]{6}$/i.test(clean)) return { r: 37, g: 99, b: 235 };
    return {
      r: parseInt(clean.slice(0, 2), 16),
      g: parseInt(clean.slice(2, 4), 16),
      b: parseInt(clean.slice(4, 6), 16),
    };
  }

  function computeOnAccentColor(hex) {
    const rgb = hexToRgb(hex);
    const toLin = function (c) {
      const s = c / 255;
      return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4);
    };
    const lum = 0.2126 * toLin(rgb.r) + 0.7152 * toLin(rgb.g) + 0.0722 * toLin(rgb.b);
    const contrastWhite = 1.05 / (lum + 0.05);
    return contrastWhite >= 4.5 ? '#ffffff' : '#0b0e17';
  }

  function applyCustomAccentVars(root, hex) {
    const validHex = /^#[0-9a-f]{6}$/i.test(hex || '') ? hex : '#2563eb';
    root.style.setProperty('--accent', validHex);
    root.style.setProperty('--on-accent', computeOnAccentColor(validHex));
    root.style.removeProperty('--accent-hover');
    root.style.removeProperty('--accent-text');
    root.style.removeProperty('--accent-soft');
  }

  function clearCustomAccentVars(root) {
    root.style.removeProperty('--accent');
    root.style.removeProperty('--on-accent');
    root.style.removeProperty('--accent-hover');
    root.style.removeProperty('--accent-text');
    root.style.removeProperty('--accent-soft');
  }

  let _cachedPrefs = null;
  let _cachedDarkFlag = null;

  function invalidateCache() {
    _cachedPrefs = null;
    _cachedDarkFlag = null;
  }

  function loadPrefs() {
    const darkFlag = safeGet(DARK_KEY);
    if (_cachedPrefs && _cachedDarkFlag === darkFlag) {
      return _cachedPrefs;
    }
    let saved = {};
    try {
      const raw = safeGet(PREFS_KEY);
      if (raw) saved = JSON.parse(raw) || {};
    } catch (e) {
      saved = {};
    }
    const prefs = Object.assign({}, DEFAULT_PREFS, saved);
    delete prefs.autoMarkSeen;

    const meta = getThemeMeta(prefs.theme);
    if (darkFlag === 'false' && meta.isDark) {
      prefs.theme = getThemeMeta(prefs.lastLightTheme).isDark ? 'light' : prefs.lastLightTheme;
    } else if (darkFlag === 'true' && !meta.isDark) {
      prefs.theme = getThemeMeta(prefs.lastDarkTheme).isDark ? prefs.lastDarkTheme : 'dark';
    }
    _cachedPrefs = prefs;
    _cachedDarkFlag = darkFlag;
    return prefs;
  }

  function savePrefs(prefs) {
    const meta = getThemeMeta(prefs.theme);
    const darkStr = meta.isDark ? 'true' : 'false';
    safeSet(DARK_KEY, darkStr);
    safeSet(PREFS_KEY, JSON.stringify(prefs));
    _cachedPrefs = Object.assign({}, DEFAULT_PREFS, prefs);
    _cachedDarkFlag = darkStr;
  }

  function applyPrefs(prefs) {
    const p = prefs || loadPrefs();
    const themeMeta = getThemeMeta(p.theme);
    const root = document.documentElement;

    root.classList.toggle('dark-mode', themeMeta.isDark);
    root.setAttribute('data-theme', themeMeta.id);

    if (p.accent === 'custom') {
      root.setAttribute('data-accent', 'custom');
      applyCustomAccentVars(root, p.customAccent);
    } else {
      const accentMeta = getAccentMeta(p.accent);
      clearCustomAccentVars(root);
      root.setAttribute('data-accent', accentMeta.id);
    }

    root.setAttribute('data-density', p.density === 'compact' ? 'compact' : 'comfortable');
    root.setAttribute('data-font-scale', p.fontScale || 'normal');
    root.setAttribute('data-font-family', p.fontFamily || 'system');
    root.setAttribute('data-width', p.contentWidth || 'normal');
    root.setAttribute('data-radius', p.radius || 'normal');
    root.setAttribute('data-motion', p.reduceMotion ? 'reduced' : 'normal');

    if (p.showCourseWatermarks === false) root.setAttribute('data-watermarks', 'hidden');
    else root.removeAttribute('data-watermarks');

    if (p.hideChatDock) root.setAttribute('data-hide-chat', 'true');
    else root.removeAttribute('data-hide-chat');

    if (p.showHubTimeline === false) root.setAttribute('data-hide-timeline', 'true');
    else root.removeAttribute('data-hide-timeline');

    if (p.showPresencePills === false) root.setAttribute('data-hide-presence', 'true');
    else root.removeAttribute('data-hide-presence');

    if (p.showHubPulse === false) root.setAttribute('data-hide-pulse', 'true');
    else root.removeAttribute('data-hide-pulse');

    const darkStr = themeMeta.isDark ? 'true' : 'false';
    safeSet(DARK_KEY, darkStr);
    _cachedDarkFlag = darkStr;
    if (window.PortalPWA) window.PortalPWA.syncThemeColor(themeMeta.id);
    return p;
  }

  function updatePrefs(patch, onApplied) {
    const current = loadPrefs();
    const next = Object.assign({}, current, patch);
    const meta = getThemeMeta(next.theme);
    if (meta.isDark) next.lastDarkTheme = meta.id;
    else next.lastLightTheme = meta.id;

    savePrefs(next);
    applyPrefs(next);
    if (typeof onApplied === 'function') onApplied(next, meta.isDark);
    return next;
  }

  function resetPrefs(onApplied) {
    const current = loadPrefs();
    const preserved = {};
    if (Array.isArray(current.matFavorites)) preserved.matFavorites = current.matFavorites;
    if (Array.isArray(current.matSeen)) preserved.matSeen = current.matSeen;
    const next = Object.assign({}, DEFAULT_PREFS, preserved);
    savePrefs(next);
    applyPrefs(next);
    if (typeof onApplied === 'function') onApplied(next, true);
    return next;
  }

  function toggleDarkLight(onApplied) {
    const current = loadPrefs();
    const isCurrentlyDark = getThemeMeta(current.theme).isDark;
    const nextTheme = isCurrentlyDark
      ? (getThemeMeta(current.lastLightTheme).isDark ? 'light' : current.lastLightTheme)
      : (getThemeMeta(current.lastDarkTheme).isDark ? current.lastDarkTheme : 'dark');
    return updatePrefs({ theme: nextTheme }, onApplied);
  }

  function iconSvg(name) {
    return `<svg class="icon" aria-hidden="true"><use href="#i-${name}"></use></svg>`;
  }

  function buildSeg(label, key, value, options) {
    const colsClass = options.length >= 6 ? 'seg-cols-6' : `seg-cols-${options.length}`;
    return `
      <div class="prefs-section">
        <h4 class="prefs-title">${escapeHtml(label)}</h4>
        <div class="seg-control ${colsClass}">
          ${options.map(function (opt) {
            return `<button type="button" class="seg-btn ${String(value) === String(opt.id) ? 'active' : ''}" data-pref-key="${key}" data-pref-val="${opt.id}">${escapeHtml(opt.label)}</button>`;
          }).join('')}
        </div>
      </div>
    `;
  }

  function buildToggleRow(key, title, desc, checked) {
    return `
      <label class="pref-toggle-row">
        <span class="pref-toggle-copy">
          <strong>${escapeHtml(title)}</strong>
          <small>${escapeHtml(desc)}</small>
        </span>
        <span class="pref-switch">
          <input type="checkbox" data-pref-toggle="${key}" ${checked ? 'checked' : ''}>
          <span class="pref-switch-track" aria-hidden="true"></span>
        </span>
      </label>
    `;
  }

  function buildShortcutRow(keys, label) {
    const kbdHtml = keys.map(function (k) { return `<kbd class="prefs-kbd">${escapeHtml(k)}</kbd>`; }).join('<span class="prefs-kbd-sep">+</span>');
    return `
      <div class="prefs-shortcut-row">
        <span>${escapeHtml(label)}</span>
        <span class="prefs-kbd-group">${kbdHtml}</span>
      </div>
    `;
  }

  function buildTabBodyHtml(tabId, prefs, act) {
    const customColorVal = /^#[0-9a-f]{6}$/i.test(prefs.customAccent || '') ? prefs.customAccent : '#2563eb';
    const sidebarCollapsed = typeof act.getSidebarCollapsed === 'function' ? Boolean(act.getSidebarCollapsed()) : false;

    if (tabId === 'themes') {
      return `
        <div class="prefs-section">
          <h4 class="prefs-title">Tema visual (${THEMES.length} opções)</h4>
          <div class="theme-cards-grid">
            ${THEMES.map(function (t) {
              const active = prefs.theme === t.id;
              const txtCol = t.isDark ? '#e8ecf8' : '#182235';
              return `
                <button type="button" class="theme-card ${active ? 'active' : ''}" data-pref-key="theme" data-pref-val="${t.id}">
                  <span class="theme-preview" aria-hidden="true" style="--tp-page:${t.swatches[0]};--tp-surface:${t.swatches[1]};--tp-accent:${t.swatches[2]};--tp-text:${txtCol};">
                    <span class="theme-preview-sb"><i></i><i></i><i></i></span>
                    <span class="theme-preview-main">
                      <span class="theme-preview-top"><span class="theme-preview-title"></span><span class="theme-preview-pill"></span></span>
                      <span class="theme-preview-cards"><span></span><span></span></span>
                    </span>
                  </span>
                  <strong>${escapeHtml(t.label)}</strong>
                  <small>${escapeHtml(t.desc)}</small>
                </button>
              `;
            }).join('')}
          </div>
        </div>

        <div class="prefs-section">
          <h4 class="prefs-title">Cor de destaque</h4>
          <div class="accent-pills">
            ${ACCENTS.map(function (a) {
              const active = prefs.accent === a.id;
              return `
                <button type="button" class="accent-pill ${active ? 'active' : ''}" data-pref-key="accent" data-pref-val="${a.id}">
                  <span class="accent-dot" style="background:${a.color};"></span>
                  <span>${escapeHtml(a.label)}</span>
                </button>
              `;
            }).join('')}
            <label class="accent-pill accent-pill-custom ${prefs.accent === 'custom' ? 'active' : ''}" title="Escolher qualquer cor personalizada">
              <input id="pref-custom-accent" type="color" value="${escapeHtml(customColorVal)}" aria-label="Cor de destaque personalizada">
              <span>Livre ${escapeHtml(customColorVal.toUpperCase())}</span>
            </label>
          </div>
        </div>
      `;
    }

    if (tabId === 'layout') {
      return `
        <div class="prefs-grid-2">
          ${buildSeg('Tamanho do texto', 'fontScale', prefs.fontScale, [
            { id: 'small', label: 'Pequeno' },
            { id: 'normal', label: 'Normal' },
            { id: 'large', label: 'Grande' },
          ])}
          ${buildSeg('Tipo de letra', 'fontFamily', prefs.fontFamily, [
            { id: 'system', label: 'Inter' },
            { id: 'serif', label: 'Leitura' },
            { id: 'mono', label: 'Mono' },
          ])}
        </div>

        <div class="prefs-grid-2">
          ${buildSeg('Largura do conteúdo', 'contentWidth', prefs.contentWidth, [
            { id: 'normal', label: 'Normal' },
            { id: 'wide', label: 'Larga' },
            { id: 'full', label: 'Total' },
          ])}
          ${buildSeg('Cantos dos cartões', 'radius', prefs.radius, [
            { id: 'sharp', label: 'Nítidos' },
            { id: 'normal', label: 'Padrão' },
            { id: 'round', label: 'Suaves' },
          ])}
        </div>

        ${buildSeg('Densidade das listas', 'density', prefs.density, [
          { id: 'comfortable', label: 'Confortável' },
          { id: 'compact', label: 'Compacta' },
        ])}

        <div class="prefs-section">
          <h4 class="prefs-title">Detalhes visuais</h4>
          <div class="prefs-toggles">
            ${buildToggleRow('reduceMotion', 'Reduzir animações', 'Desativa transições e efeitos de entrada para resposta instantânea.', prefs.reduceMotion)}
            ${buildToggleRow('showCourseWatermarks', 'Marcas de água nas cadeiras', 'Mostra o ícone decorativo subtil no canto dos cartões das cadeiras.', prefs.showCourseWatermarks !== false)}
            ${buildToggleRow('hideChatDock', 'Ocultar botão flutuante do Chat', 'Esconde o Chat no canto inferior direito para estudo sem distrações.', Boolean(prefs.hideChatDock))}
            ${typeof act.onToggleSidebarDefault === 'function'
              ? buildToggleRow('__sidebarCollapsed', 'Barra lateral recolhida (modo carril)', 'Mantém a barra lateral compacta em computador para ganhar largura útil.', sidebarCollapsed)
              : ''}
          </div>
        </div>
      `;
    }

    if (tabId === 'features') {
      return `
        <div class="prefs-section">
          <h4 class="prefs-title">Elementos visíveis nas cadeiras</h4>
          <div class="prefs-toggles">
            ${buildToggleRow('showKpis', 'Cartões de desempenho (KPIs)', 'Exibe Tentativas, Média e Fixados no topo de Testes e Exame.', prefs.showKpis !== false)}
            ${buildToggleRow('showContinueBanner', 'Banner "Continuar último simulador"', 'Mostra o atalho rápido para retomar o último simulador aberto.', prefs.showContinueBanner !== false)}
            ${buildToggleRow('showGrade20', 'Nota convertida para 0–20', 'Mostra a equivalência (ex.: 16,4/20) ao lado das percentagens.', prefs.showGrade20 !== false)}
          </div>
        </div>

        <div class="prefs-section">
          <h4 class="prefs-title">Ecrã inicial (Hub) & Presença</h4>
          <div class="prefs-toggles">
            ${buildToggleRow('showHubTimeline', 'Barra de próximas avaliações', 'Exibe o calendário dos próximos testes e exames no ecrã inicial.', prefs.showHubTimeline !== false)}
            ${buildToggleRow('showPresencePills', 'Indicador de colegas online', 'Mostra a pílula com colegas ligados no Hub e dentro das cadeiras.', prefs.showPresencePills !== false)}
            ${buildToggleRow('showHubPulse', 'Pulso da Turma no Hub', 'Mostra a barra discreta com conquistas recentes e reações de 1 clique.', prefs.showHubPulse !== false)}
          </div>
        </div>
      `;
    }

    if (tabId === 'study') {
      return `
        <div class="prefs-grid-2">
          ${buildSeg('Ordem padrão das listas', 'defaultOrder', prefs.defaultOrder, [
            { id: 'desc', label: 'Mais recente' },
            { id: 'asc', label: 'Mais antigo' },
          ])}
          ${buildSeg('Grupos e pastas (acordeões)', 'accordionMode', prefs.accordionMode, [
            { id: 'first', label: 'Só o 1.º' },
            { id: 'all', label: 'Todos' },
            { id: 'none', label: 'Fechados' },
          ])}
        </div>

        <div class="prefs-section">
          <h4 class="prefs-title">Secção inicial ao abrir uma cadeira</h4>
          <select id="pref-default-section" class="control-select">
            <option value="auto" ${prefs.defaultSection === 'auto' ? 'selected' : ''}>Automática (prioriza secção com conteúdos)</option>
            <option value="powerpoint" ${prefs.defaultSection === 'powerpoint' ? 'selected' : ''}>PowerPoint</option>
            <option value="resumos" ${prefs.defaultSection === 'resumos' ? 'selected' : ''}>Resumos</option>
            <option value="testes" ${prefs.defaultSection === 'testes' ? 'selected' : ''}>Testes de Treino</option>
            <option value="exame" ${prefs.defaultSection === 'exame' ? 'selected' : ''}>Exame Final de Treino</option>
          </select>
        </div>

        ${buildSeg('Velocidade padrão dos áudios explicativos', 'audioDefaultRate', String(prefs.audioDefaultRate || '1'), AUDIO_RATES)}

        <div class="prefs-section">
          <h4 class="prefs-title">Leitura e abertura de ficheiros</h4>
          <div class="prefs-toggles">
            ${buildToggleRow('openMatSameTab', 'Abrir materiais na mesma aba', 'Abre PowerPoints, PDFs, Resumos e Áudios na aba atual em vez de criar novas abas.', Boolean(prefs.openMatSameTab))}
            ${buildToggleRow('openSimNewTab', 'Abrir simuladores num novo separador', 'Mantém o LTDIA Hub aberto enquanto fazes o simulador ou guia noutra aba.', Boolean(prefs.openSimNewTab))}
            ${buildToggleRow('startViewerFocusMode', 'Iniciar visualizadores em Modo Foco', 'Oculta logo a barra superior ao abrir PDFs, Resumos ou Simuladores (sai com F ou Esc).', Boolean(prefs.startViewerFocusMode))}
            ${buildToggleRow('autoOpenUpcomingExam', 'Abrir logo em Exame/Testes com prova próxima', 'Ao clicar numa cadeira com prova nos próximos 7 dias ou com Ultimate Guia ativo, abre diretamente na secção da prova.', prefs.autoOpenUpcomingExam !== false)}
          </div>
        </div>
      `;
    }

    if (tabId === 'shortcuts') {
      return `
        <div class="prefs-section">
          <h4 class="prefs-title">Controlo de atalhos</h4>
          <div class="prefs-toggles">
            ${buildToggleRow('enableSingleKeyShortcuts', 'Ativar atalhos rápidos de 1 tecla (/ e 1–4)', 'Permite focar a pesquisa com "/" e trocar de secção com 1, 2, 3 e 4.', prefs.enableSingleKeyShortcuts !== false)}
          </div>
        </div>

        <div class="prefs-section">
          <h4 class="prefs-title">Portal principal</h4>
          <div class="prefs-shortcuts-list">
            ${buildShortcutRow(['Ctrl', 'K'], 'Abrir pesquisa global (Command Palette)')}
            ${buildShortcutRow(['/'], 'Focar a barra de pesquisa da secção atual')}
            ${buildShortcutRow(['1'], 'Ir para PowerPoint')}
            ${buildShortcutRow(['2'], 'Ir para Resumos')}
            ${buildShortcutRow(['3'], 'Ir para Testes de Treino')}
            ${buildShortcutRow(['4'], 'Ir para Exame Final de Treino')}
            ${buildShortcutRow(['Esc'], 'Limpar pesquisa ou fechar modal aberto')}
          </div>
        </div>

        <div class="prefs-section">
          <h4 class="prefs-title">Visualizador de Materiais, Simuladores & Áudios</h4>
          <div class="prefs-shortcuts-list">
            ${buildShortcutRow(['F'], 'Ativar ou sair do Modo Foco (ecrã limpo)')}
            ${buildShortcutRow(['←', '→'], 'Saltar para o material anterior ou seguinte')}
            ${buildShortcutRow(['V'], 'Marcar ou desmarcar material como Visto')}
            ${buildShortcutRow(['Espaço'], 'Reproduzir ou pausar o áudio explicativo')}
            ${buildShortcutRow(['J'], 'Recuar 15 segundos no áudio')}
            ${buildShortcutRow(['L'], 'Avançar 15 segundos no áudio')}
          </div>
        </div>
      `;
    }

    // tabId === 'system'
    let localKeysCount = 0;
    try { localKeysCount = localStorage.length; } catch (e) {}
    const themeMeta = getThemeMeta(prefs.theme);
    const seenCount = typeof act.getMatSeenCount === 'function' ? act.getMatSeenCount() : (Array.isArray(prefs.matSeen) ? prefs.matSeen.length : 0);
    const favCount = typeof act.getMatFavCount === 'function' ? act.getMatFavCount() : (Array.isArray(prefs.matFavorites) ? prefs.matFavorites.length : 0);
    const verTxt = window.PORTAL_VERSION || 'v4.14';

    return `
      <div class="prefs-system-card">
        <div class="prefs-system-meta">
          <span>Tema: <strong>${escapeHtml(themeMeta.label)}</strong></span>
          <span>Destaque: <strong>${prefs.accent === 'custom' ? escapeHtml(customColorVal.toUpperCase()) : escapeHtml(getAccentMeta(prefs.accent).label)}</strong></span>
          <span>Vistos: <strong>${seenCount}</strong></span>
          <span>Fixados: <strong>${favCount}</strong></span>
          <span>Cache local: <strong>${localKeysCount} chaves</strong></span>
          <span>Versão: <strong>${escapeHtml(verTxt)}</strong></span>
        </div>
        <p class="field-hint">As definições ficam guardadas na tua conta e sincronizam automaticamente entre dispositivos e visualizadores.</p>
      </div>

      ${(typeof act.onExport === 'function' || typeof act.onImport === 'function') ? `
        <div class="prefs-section">
          <h4 class="prefs-title">Cópia de segurança do progresso</h4>
          <div class="prefs-actions-row">
            ${typeof act.onExport === 'function' ? '<button type="button" id="pref-export-btn" class="btn btn-outline btn-sm">Exportar progresso (.json)</button>' : ''}
            ${typeof act.onImport === 'function' ? '<button type="button" id="pref-import-btn" class="btn btn-outline btn-sm">Importar progresso (.json)</button>' : ''}
          </div>
        </div>
      ` : ''}

      <div class="prefs-section">
        <h4 class="prefs-title">Limpeza rápida</h4>
        <div class="prefs-actions-row">
          ${typeof act.onClearMatSeen === 'function' ? `<button type="button" id="pref-clear-seen-btn" class="btn btn-outline btn-sm" ${seenCount === 0 ? 'disabled' : ''}>Limpar marcadores "Visto" (${seenCount})</button>` : ''}
          <button type="button" id="pref-clear-audio-pos-btn" class="btn btn-outline btn-sm">Repor posições dos áudios</button>
          <button type="button" id="pref-season2-tour-btn" class="btn btn-outline btn-sm">✨ Rever Novidades Temporada 2</button>
          <button type="button" id="pref-reset-btn" class="btn btn-outline btn-sm">Repor definições padrão</button>
        </div>
      </div>

      <div class="prefs-section">
        <h4 class="prefs-title">Aplicação (Telemóvel / PC)</h4>
        ${window.PortalPWA && window.PortalPWA.isStandalone() ? `
          <p class="field-hint">${iconSvg('check')} A correr como aplicação instalada no dispositivo.</p>
        ` : window.PortalPWA && window.PortalPWA.canInstall() ? `
          <p class="field-hint">Instala o LTDIA Hub no ecrã inicial para abrir em modo app, sem barra do browser.</p>
          <div class="prefs-actions-row">
            <button type="button" id="pref-install-app-btn" class="btn btn-primary btn-sm">${iconSvg('download')}<span>Instalar LTDIA Hub</span></button>
          </div>
        ` : window.PortalPWA && window.PortalPWA.isIOS() ? `
          <p class="field-hint">No iPhone/iPad (Safari), toca em <strong>Partilhar</strong> e escolhe <strong>"Adicionar ao ecrã principal"</strong>.</p>
        ` : `
          <p class="field-hint">No menu do browser (⋮), escolhe <strong>"Instalar aplicação"</strong> / <strong>"Adicionar ao ecrã inicial"</strong> para abrir em modo app.</p>
        `}
      </div>

      ${typeof act.onDeleteMyProfile === 'function' ? `
        <div class="prefs-section">
          <h4 class="prefs-title">Conta</h4>
          <p class="field-hint">Elimina permanentemente o teu perfil e histórico pessoal de tentativas. Materiais já partilhados com a turma mantêm-se disponíveis.</p>
          <div class="prefs-actions-row">
            <button type="button" id="pref-delete-account-btn" class="btn btn-danger-outline btn-sm">Eliminar o meu perfil</button>
          </div>
        </div>
      ` : ''}
    `;
  }

  function renderPrefsModal(container, onChange, actions) {
    const act = actions || {};
    const prefs = loadPrefs();
    const activeMeta = getNavItemMeta(activeTab);

    // Construir a shell 2-colunas apenas 1 vez (ou se ainda não existir) — ao mudar de aba a sidebar NUNCA salta!
    let shell = container.querySelector('.prefs-shell');
    if (!shell) {
      const navHtml = NAV_GROUPS.map(function (grp) {
        return `
          <div class="prefs-nav-group">
            <span class="prefs-nav-heading">${escapeHtml(grp.label)}</span>
            ${grp.items.map(function (it) {
              const isAct = it.id === activeTab;
              return `
                <button type="button" role="tab" class="prefs-nav-btn ${isAct ? 'active' : ''}" data-pref-tab="${it.id}" aria-selected="${isAct ? 'true' : 'false'}">
                  <span class="prefs-nav-btn-left">${iconSvg(it.icon)}<span>${escapeHtml(it.label)}</span></span>
                  <span class="prefs-nav-arrow" aria-hidden="true">→</span>
                </button>
              `;
            }).join('')}
          </div>
        `;
      }).join('');

      container.innerHTML = `
        <div class="prefs-shell">
          <aside class="prefs-sidebar" aria-label="Categorias de definições">
            <div class="prefs-sidebar-head">
              ${iconSvg('settings')}
              <h3 id="prefs-modal-title" class="prefs-sidebar-title">Definições</h3>
            </div>
            <nav class="prefs-nav" role="tablist" aria-label="Categorias de definições">
              ${navHtml}
            </nav>
          </aside>
          <section class="prefs-main">
            <header class="prefs-main-head">
              <div class="prefs-main-title-wrap">
                <span id="prefs-active-icon" class="prefs-main-icon">${iconSvg(activeMeta.icon)}</span>
                <h4 id="prefs-active-title" class="prefs-main-title">${escapeHtml(activeMeta.label)}</h4>
              </div>
              <button id="prefs-modal-close" type="button" class="icon-btn icon-btn-subtle prefs-close-btn" aria-label="Fechar definições">${iconSvg('close')}</button>
            </header>
            <div id="prefs-main-scroll" class="prefs-main-scroll"></div>
          </section>
        </div>
      `;
      shell = container.querySelector('.prefs-shell');
    } else {
      // Atualizar apenas o estado ativo da sidebar e o título do painel direito (zero flicker!)
      shell.querySelectorAll('[data-pref-tab]').forEach(function (btn) {
        const isAct = btn.getAttribute('data-pref-tab') === activeTab;
        btn.classList.toggle('active', isAct);
        btn.setAttribute('aria-selected', isAct ? 'true' : 'false');
      });
      const iconHost = shell.querySelector('#prefs-active-icon');
      const titleHost = shell.querySelector('#prefs-active-title');
      if (iconHost) iconHost.innerHTML = iconSvg(activeMeta.icon);
      if (titleHost) titleHost.textContent = activeMeta.label;
    }

    const scrollHost = shell.querySelector('#prefs-main-scroll');
    if (scrollHost) {
      scrollHost.innerHTML = `<div class="prefs-panel-body">${buildTabBodyHtml(activeTab, prefs, act)}</div>`;
      scrollHost.scrollTop = 0;
    }

    const closeBtn = shell.querySelector('#prefs-modal-close');
    if (closeBtn && typeof act.onClose === 'function') {
      closeBtn.onclick = act.onClose;
    }

    container.onclick = async function (e) {
      const tabBtn = e.target.closest('[data-pref-tab]');
      if (tabBtn) {
        const nextTab = tabBtn.getAttribute('data-pref-tab');
        if (nextTab && nextTab !== activeTab) {
          activeTab = nextTab;
          renderPrefsModal(container, onChange, actions);
        }
        return;
      }

      const segBtn = e.target.closest('[data-pref-key]');
      if (segBtn) {
        const key = segBtn.getAttribute('data-pref-key');
        const val = segBtn.getAttribute('data-pref-val');
        const patch = {};
        patch[key] = val;
        updatePrefs(patch, onChange);
        container.querySelectorAll(`[data-pref-key="${key}"]`).forEach(function (btn) {
          btn.classList.toggle('active', btn.getAttribute('data-pref-val') === val);
        });
        if (key === 'accent') {
          const customPill = container.querySelector('.accent-pill-custom');
          if (customPill) customPill.classList.remove('active');
        }
        return;
      }

      if (e.target.closest('#pref-export-btn') && typeof act.onExport === 'function') {
        act.onExport();
        return;
      }

      if (e.target.closest('#pref-import-btn') && typeof act.onImport === 'function') {
        act.onImport();
        return;
      }

      if (e.target.closest('#pref-clear-seen-btn') && typeof act.onClearMatSeen === 'function') {
        const ok = await (window.PortalUI
          ? window.PortalUI.confirm('Remover a marca "Visto" de todos os PowerPoints, Resumos e Fichas? Podes voltar a marcar à medida que reves a matéria.', { title: 'Limpar marcadores "Visto"', confirmLabel: 'Limpar' })
          : window.confirm('Remover a marca "Visto" de todos os materiais?'));
        if (!ok) return;
        act.onClearMatSeen();
        renderPrefsModal(container, onChange, actions);
        return;
      }

      if (e.target.closest('#pref-clear-audio-pos-btn')) {
        let cleared = 0;
        try {
          const keysToDel = [];
          for (let i = 0; i < sessionStorage.length; i++) {
            const k = sessionStorage.key(i);
            if (k && k.startsWith('ltdia_audio_pos_')) keysToDel.push(k);
          }
          keysToDel.forEach(function (k) { sessionStorage.removeItem(k); cleared++; });
        } catch (err) {}
        if (typeof act.showToast === 'function') {
          act.showToast(cleared > 0 ? `Posições de ${cleared} ${cleared === 1 ? 'áudio repostas' : 'áudios repostas'} ✓` : 'Sem posições de áudio guardadas nesta sessão.');
        }
        return;
      }

      if (e.target.closest('#pref-season2-tour-btn')) {
        if (typeof act.onClose === 'function') act.onClose();
        if (window.PortalSeasonWelcome) window.PortalSeasonWelcome.open(true);
        return;
      }

      if (e.target.closest('#pref-reset-btn')) {
        if (!(await (window.PortalUI ? window.PortalUI.confirm('Repor todas as definições visuais e de comportamento para os valores padrão?', { title: 'Repor definições', danger: true, confirmLabel: 'Repor' }) : window.confirm('Repor todas as definições para os valores padrão?')))) return;
        resetPrefs(onChange);
        renderPrefsModal(container, onChange, actions);
        return;
      }

      if (e.target.closest('#pref-install-app-btn') && window.PortalPWA) {
        window.PortalPWA.promptInstall().then(function () {
          renderPrefsModal(container, onChange, actions);
        });
        return;
      }

      if (e.target.closest('#pref-delete-account-btn') && typeof act.onDeleteMyProfile === 'function') {
        act.onDeleteMyProfile();
      }
    };

    container.onchange = function (e) {
      const toggle = e.target.closest('[data-pref-toggle]');
      if (toggle) {
        const key = toggle.getAttribute('data-pref-toggle');
        if (key === '__sidebarCollapsed' && typeof act.onToggleSidebarDefault === 'function') {
          act.onToggleSidebarDefault(toggle.checked);
          return;
        }
        const patch = {};
        patch[key] = toggle.checked;
        updatePrefs(patch, onChange);
        return;
      }

      if (e.target && e.target.id === 'pref-default-section') {
        updatePrefs({ defaultSection: e.target.value }, onChange);
      }
    };

    const customColorInput = container.querySelector('#pref-custom-accent');
    if (customColorInput) {
      customColorInput.addEventListener('input', function (e) {
        const hex = e.target.value;
        updatePrefs({ accent: 'custom', customAccent: hex }, onChange);
        const labelSpan = customColorInput.parentElement && customColorInput.parentElement.querySelector('span');
        if (labelSpan) labelSpan.textContent = `Livre ${hex.toUpperCase()}`;
        container.querySelectorAll('.accent-pill').forEach(function (p) {
          p.classList.toggle('active', p.classList.contains('accent-pill-custom'));
        });
      });
    }
  }

  window.addEventListener('storage', function (e) {
    if (e.key === PREFS_KEY || e.key === DARK_KEY) invalidateCache();
  });

  applyPrefs(loadPrefs());

  window.PortalPrefs = {
    THEMES,
    ACCENTS,
    DEFAULT_PREFS,
    loadPrefs,
    invalidateCache,
    applyPrefs,
    updatePrefs,
    resetPrefs,
    toggleDarkLight,
    renderPrefsModal,
  };
})();
