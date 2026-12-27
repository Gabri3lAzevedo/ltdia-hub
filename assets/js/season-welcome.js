// assets/js/season-welcome.js — Modal de Boas-Vindas Temporada 2 v5.7.1 (4 Páginas · Animações em Loop · Obrigatório na 1.ª Visita)
(function () {
  'use strict';

  const SEEN_PREFIX = 'ltdia_welcome_s2_v571_';
  const TOTAL_PAGES = 4;

  let mounted = false;
  let currentPage = 1;
  let activeUid = null;
  let activeName = '';
  let isMandatory = false;

  function esc(v) {
    return String(v == null ? '' : v)
      .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;').replace(/'/g, '&#39;');
  }

  function seenKeyFor(uid) {
    return SEEN_PREFIX + String(uid || 'anon').toLowerCase();
  }

  function hasSeen(uid) {
    try {
      if (localStorage.getItem(seenKeyFor(uid)) === '1') return true;
      const raw = localStorage.getItem('portal_prefs');
      const p = raw ? JSON.parse(raw) : null;
      if (p && p.seenSeason2WelcomeV2 === true) return true;
    } catch (e) {}
    return false;
  }

  function markSeen(uid) {
    try { localStorage.setItem(seenKeyFor(uid), '1'); } catch (e) {}
    try {
      if (window.PortalPrefs && typeof window.PortalPrefs.updatePrefs === 'function') {
        const nextP = window.PortalPrefs.updatePrefs({ seenSeason2WelcomeV2: true });
        if (window.PortalSync && typeof window.PortalSync.syncUserStateToCloud === 'function' && uid) {
          window.PortalSync.syncUserStateToCloud(uid, { prefs: nextP });
        }
      }
    } catch (e) {}
  }

  function playClickSound(kind) {
    if (window.PortalRewards && typeof window.PortalRewards.playUiSound === 'function') {
      window.PortalRewards.playUiSound(kind || 'tab');
    }
  }

  function nudgeNextBtn() {
    const targets = [
      document.getElementById('s2-next-float'),
      document.getElementById('s2-next-mob'),
    ];
    targets.forEach(function (el) {
      if (!el) return;
      el.classList.remove('s2-nudge');
      void el.offsetWidth;
      el.classList.add('s2-nudge');
    });
  }

  function buildPageHtml(pageNum) {
    const firstName = activeName ? activeName.split(' ')[0] : '';
    const greet = firstName ? ('Olá ' + esc(firstName) + ' · ') : '';
    const demoName = firstName ? esc(firstName) : 'O teu perfil';
    const demoInitial = firstName ? esc(firstName.charAt(0).toUpperCase()) : '🎓';

    /* ==================== PÁGINA 1: A IDEIA PRINCIPAL EM 3 SEGUNDOS ==================== */
    if (pageNum === 1) {
      return (
        '<div class="s2-page-head">' +
          '<span class="s2-kicker">' + greet + 'Temporada 2 · LTDIA Hub</span>' +
          '<h2 id="s2-welcome-title" class="s2-title">Estuda no Hub, soma pontos e desbloqueia estilo.</h2>' +
          '<p class="s2-sub">Todos arrancam a <strong>0 pts</strong>. A Temporada 2 começa agora e decorre até ao final do 2.º semestre / ano académico.</p>' +
        '</div>' +

        '<div class="s2-demo-stage s2-demo-hero" aria-hidden="true">' +
          '<div class="s2-flow-row">' +
            '<div class="s2-flow-node s2-fn-1"><span class="s2-fn-ic">📝</span><strong>Estudas ou Partilhas</strong><small>Simuladores, Guias &amp; Docs</small></div>' +
            '<span class="s2-flow-arrow s2-fa-1">→</span>' +
            '<div class="s2-flow-node s2-fn-2"><span class="s2-fn-ic">⚡</span><strong>Somas Pontos</strong><small>Sobes no Pódio da Turma</small></div>' +
            '<span class="s2-flow-arrow s2-fa-2">→</span>' +
            '<div class="s2-flow-node s2-fn-3"><span class="s2-fn-ic">👑</span><strong>Desbloqueias Estilo</strong><small>Temas, Molduras &amp; Cutscenes</small></div>' +
          '</div>' +

          '<div class="s2-profile-morph">' +
            '<div class="s2-pm-avatar">' + demoInitial + '</div>' +
            '<div class="s2-pm-info">' +
              '<div class="s2-pm-name-row">' +
                '<strong class="s2-pm-name">' + demoName + '</strong>' +
                '<span class="s2-pm-badge">⚡ 1.ª Faísca · Em Jogo</span>' +
              '</div>' +
              '<span class="s2-pm-meta">Visível para toda a turma no Pódio, Chat e Pista de Estudo</span>' +
            '</div>' +
            '<span class="s2-pm-pts-pill">0 → 150 pts</span>' +
          '</div>' +
        '</div>' +

        '<div class="s2-grid-3 s2-grid-compact">' +
          '<div class="s2-mini-card is-accent-cyan">' +
            '<strong>⚡ 1.ª Faísca aos 5 pts</strong>' +
            '<span>Prémio imediato logo na 1.ª sessão de estudo.</span>' +
          '</div>' +
          '<div class="s2-mini-card is-accent-violet">' +
            '<strong>🎨 16 Temas · 12 Molduras</strong>' +
            '<span>Banners, efeitos no nome, sons foco e cutscenes.</span>' +
          '</div>' +
          '<div class="s2-mini-card is-accent-amber">' +
            '<strong>🏆 Pódio Reequilibrado</strong>' +
            '<span>Treinar no site vale tanto como partilhar ficheiros.</span>' +
          '</div>' +
        '</div>'
      );
    }

    /* ==================== PÁGINA 2: COMO GANHAR PONTOS (MINI-SIMULADOR EM LOOP) ==================== */
    if (pageNum === 2) {
      return (
        '<div class="s2-page-head">' +
          '<span class="s2-kicker">Como Somar Pontos</span>' +
          '<h2 id="s2-welcome-title" class="s2-title">Cada sessão no site conta para o teu Pódio.</h2>' +
          '<p class="s2-sub">Treina nos simuladores, avança nos Ultimate Guias ou ajuda a turma com materiais.</p>' +
        '</div>' +

        '<div class="s2-demo-stage s2-demo-pts" aria-hidden="true">' +
          '<div class="s2-sim-loop">' +
            '<div class="s2-sim-scene s2-sc-a">' +
              '<span class="s2-sc-ic">🎯</span>' +
              '<div class="s2-sc-copy"><strong>Simulador concluído · 20/20!</strong><span>1.ª positiva (+1 pt) + bónus perfeito (+1,5 pt)</span></div>' +
              '<span class="s2-float-pts is-gold">+2,5 pts</span>' +
            '</div>' +
            '<div class="s2-sim-scene s2-sc-b">' +
              '<span class="s2-sc-ic">📘</span>' +
              '<div class="s2-sc-copy"><strong>Bloco do Ultimate Guia concluído ✓</strong><span>+1 pt a solo · +1,5 pt em Sala de Estudo Co-op</span></div>' +
              '<span class="s2-float-pts is-cyan">+1,5 pt</span>' +
            '</div>' +
          '</div>' +
        '</div>' +

        '<div class="s2-grid-2">' +
          '<div class="s2-panel">' +
            '<div class="s2-panel-title">📚 A estudar no Hub</div>' +
            '<div class="s2-row"><span>Simulador HTML · 1.ª positiva (≥50%)</span><strong>+1 pt</strong></div>' +
            '<div class="s2-row"><span>Repetições positivas (até 10×)</span><strong>+0,25 pt</strong></div>' +
            '<div class="s2-row"><span>1.º 20/20 no simulador (≥10 perg.)</span><strong>+1,5 pt</strong></div>' +
            '<div class="s2-row is-sep"><span>Bloco no Ultimate Guia</span><strong>+1 pt</strong></div>' +
            '<div class="s2-row"><span>Concluir Ultimate Guia a 100%</span><strong>+5 pts</strong></div>' +
          '</div>' +
          '<div class="s2-panel">' +
            '<div class="s2-panel-title">🤝 A partilhar com a turma</div>' +
            '<div class="s2-row"><span>Adicionar PowerPoint</span><strong>+0,5 pt</strong></div>' +
            '<div class="s2-row"><span>Resumo, Ficha ou Simulador criado</span><strong>+1 pt</strong></div>' +
            '<div class="s2-row"><span>Ideia implementada no LTDIA Hub</span><strong>+3 pts</strong></div>' +
            '<div class="s2-tip-note">Teto justo de <strong>5 pts/simulador</strong> e proteção anti-farm ativa para premiar estudo real.</div>' +
          '</div>' +
        '</div>'
      );
    }

    /* ==================== PÁGINA 3: 8 MARCOS & 1.ª FAÍSCA (BARRA ANIMADA EM AÇÃO!) ==================== */
    if (pageNum === 3) {
      return (
        '<div class="s2-page-head">' +
          '<span class="s2-kicker">8 Marcos Permanentes · 5 → 150 pts</span>' +
          '<h2 id="s2-welcome-title" class="s2-title">Acende a 1.ª Faísca e sobe pelos 8 marcos.</h2>' +
          '<p class="s2-sub">À medida que os teus pontos sobem, desbloqueias prémios permanentes e cutscenes exclusivas.</p>' +
        '</div>' +

        '<div class="s2-demo-stage s2-demo-track" aria-hidden="true">' +
          '<div class="s2-track-top">' +
            '<span class="s2-track-live-lbl">Simulação em tempo real · Barra de Marcos</span>' +
            '<span class="s2-track-pts-badge">0 → 5 → 67 → 150 pts</span>' +
          '</div>' +
          '<div class="s2-mini-rail"><div class="s2-mini-fill"></div></div>' +
          '<div class="s2-nodes-row">' +
            '<span class="s2-node s2-n1"><b>5</b><i>⚡</i></span>' +
            '<span class="s2-node s2-n2"><b>15</b><i>🌱</i></span>' +
            '<span class="s2-node s2-n3"><b>25</b><i>🚆</i></span>' +
            '<span class="s2-node s2-n4"><b>40</b><i>⚡</i></span>' +
            '<span class="s2-node s2-n5"><b>55</b><i>🔥</i></span>' +
            '<span class="s2-node s2-n6"><b>67</b><i>✨</i></span>' +
            '<span class="s2-node s2-n7"><b>105</b><i>🏎️</i></span>' +
            '<span class="s2-node s2-n8"><b>150</b><i>👑</i></span>' +
          '</div>' +
          '<div class="s2-unlock-pop-host">' +
            '<div class="s2-unlock-pop s2-up-1"><span>⚡</span><strong>1.ª FAÍSCA (5 pts)!</strong><em>Moldura Faísca Ciano + 17 Secretos abertos</em></div>' +
            '<div class="s2-unlock-pop s2-up-2"><span>✨</span><strong>AURA DO STOR 67 (67 pts)!</strong><em>Tema Aura 67 + Cutscene Mítica</em></div>' +
            '<div class="s2-unlock-pop s2-up-3"><span>👑</span><strong>LENDA LTDIA (150 pts)!</strong><em>Prisma Holográfico + Estúdio Custom v2</em></div>' +
          '</div>' +
        '</div>' +

        '<div class="s2-grid-2">' +
          '<div class="s2-panel is-spark-box">' +
            '<div class="s2-panel-title">⚡ O que é a "1.ª Faísca" (5 pts)?</div>' +
            '<p class="s2-card-copy">É o teu primeiro marco rápido (ex.: 1 simulador com 20/20 + 3 blocos). Entrega logo a moldura <strong>Faísca Ciano</strong>, título inicial e <strong>abre os 17 Títulos Secretos</strong> escondidos pelo Hub.</p>' +
          '</div>' +
          '<div class="s2-panel">' +
            '<div class="s2-panel-title">🏆 Marcos Permanentes + Top 3</div>' +
            '<p class="s2-card-copy">Tudo o que desbloqueias nos 8 marcos fica contigo <strong>para sempre</strong>. Enquanto estiveres no Top 3 do Pódio acendem ainda perks exclusivos (moldura metálica e estilos no Chat).</p>' +
          '</div>' +
        '</div>'
      );
    }

    /* ==================== PÁGINA 4: CO-OP + PULSO DA TURMA + CTA CHAMATIVO ==================== */
    return (
      '<div class="s2-page-head">' +
        '<span class="s2-kicker">Modo Turma · Novo</span>' +
        '<h2 id="s2-welcome-title" class="s2-title">Estudar juntos dá mais pontos.</h2>' +
        '<p class="s2-sub">Duas novidades para sentires a turma ativa em tempo real.</p>' +
      '</div>' +
      '<div class="s2-grid-2">' +
        '<div class="s2-feature-card is-coop">' +
          '<div class="s2-feature-top">' +
            '<span class="s2-feature-ic" aria-hidden="true">⚡</span>' +
            '<span class="s2-pill-tag">+50% Pontos</span>' +
          '</div>' +
          '<strong>Sala de Estudo Co-op</strong>' +
          '<div class="s2-mini-coop-demo" aria-hidden="true">' +
            '<span class="s2-mc-av">Tu</span>' +
            '<span class="s2-mc-link"><i>⚡ +0,5 pt</i></span>' +
            '<span class="s2-mc-av is-peer">Colega</span>' +
          '</div>' +
          '<p>Quando estudas num Ultimate Guia com pelo menos 1 colega online na mesma cadeira ou guia, cada bloco passa de <strong>1 pt</strong> para <strong>1,5 pts</strong>.</p>' +
        '</div>' +
        '<div class="s2-feature-card is-pulse">' +
          '<div class="s2-feature-top">' +
            '<span class="s2-feature-ic" aria-hidden="true">🔥</span>' +
            '<span class="s2-pill-tag">1 Clique</span>' +
          '</div>' +
          '<strong>Pulso da Turma</strong>' +
          '<div class="s2-mini-pulse-demo" aria-hidden="true">' +
            '<span class="s2-mp-txt">🎯 Colega tirou 20/20!</span>' +
            '<span class="s2-mp-react">🔥 <b>+1</b></span>' +
          '</div>' +
          '<p>Vê conquistas, 20/20, marcos e guias terminados diretamente no Hub e reage com 1 clique (🔥 👑 💀 👍).</p>' +
        '</div>' +
      '</div>'
    );
  }

  function render(animDir) {
    const backdrop = document.getElementById('s2-welcome-backdrop');
    if (!backdrop) return;

    const stage = document.getElementById('s2-stage');
    if (stage) {
      stage.innerHTML = buildPageHtml(currentPage);
      if (animDir) {
        stage.classList.remove('s2-slide-next', 's2-slide-prev');
        void stage.offsetWidth;
        stage.classList.add(animDir > 0 ? 's2-slide-next' : 's2-slide-prev');
      }
    }

    const prevFloat = document.getElementById('s2-prev-float');
    const nextFloat = document.getElementById('s2-next-float');
    const prevMob = document.getElementById('s2-prev-mob');
    const nextMob = document.getElementById('s2-next-mob');
    const rwBtn = document.getElementById('s2-open-rewards');
    const closeBtn = document.getElementById('s2-close-btn');

    const isFirst = currentPage <= 1;
    const isLast = currentPage >= TOTAL_PAGES;

    if (closeBtn) closeBtn.classList.toggle('hidden', isMandatory);

    if (prevFloat) {
      prevFloat.disabled = isFirst;
      prevFloat.classList.toggle('is-hidden-side', isFirst);
    }
    if (nextFloat) {
      nextFloat.classList.toggle('is-finish', isLast);
      nextFloat.innerHTML = isLast
        ? '<span>Começar</span><span aria-hidden="true">✓</span>'
        : '<span>Próximo</span><span aria-hidden="true">→</span>';
      nextFloat.setAttribute('aria-label', isLast ? 'Começar' : 'Próxima página');
    }
    if (prevMob) prevMob.disabled = isFirst;
    if (nextMob) nextMob.textContent = isLast ? 'Começar ✓' : 'Próximo →';
    if (rwBtn) rwBtn.classList.toggle('hidden', !isLast);

    backdrop.querySelectorAll('[data-s2-dot]').forEach(function (dot) {
      const n = Number(dot.getAttribute('data-s2-dot'));
      dot.classList.toggle('is-active', n === currentPage);
      dot.setAttribute('aria-current', n === currentPage ? 'step' : 'false');
    });

    const stepLbl = document.getElementById('s2-step-label');
    if (stepLbl) stepLbl.textContent = currentPage + ' / ' + TOTAL_PAGES;
  }

  function closeModal(openRewardsAfter) {
    const backdrop = document.getElementById('s2-welcome-backdrop');
    if (backdrop) backdrop.classList.add('hidden');
    if (activeUid) markSeen(activeUid);
    isMandatory = false;
    if (openRewardsAfter && window.PortalRewards && typeof window.PortalRewards.openRewardsModal === 'function') {
      setTimeout(function () { window.PortalRewards.openRewardsModal('progress'); }, 60);
    }
  }

  function go(delta) {
    const target = currentPage + delta;
    if (target < 1) return;
    if (target > TOTAL_PAGES) {
      playClickSound('equip');
      closeModal(false);
      return;
    }
    playClickSound('tab');
    currentPage = target;
    render(delta);
  }

  function ensureDom() {
    if (mounted) return;
    mounted = true;

    const wrap = document.createElement('div');
    wrap.id = 's2-welcome-backdrop';
    wrap.className = 's2-welcome-backdrop hidden';
    wrap.setAttribute('role', 'dialog');
    wrap.setAttribute('aria-modal', 'true');
    wrap.setAttribute('aria-labelledby', 's2-welcome-title');
    wrap.innerHTML =
      '<div class="s2-welcome-shell">' +
        '<button id="s2-prev-float" type="button" class="s2-nav-float is-prev is-hidden-side" aria-label="Página anterior">' +
          '<span aria-hidden="true">←</span><span>Voltar</span>' +
        '</button>' +
        '<div class="s2-welcome-card">' +
          '<div class="s2-card-top">' +
            '<div class="s2-dots" role="tablist" aria-label="Páginas das novidades">' +
              '<button type="button" class="s2-dot is-active" data-s2-dot="1" aria-label="Página 1"></button>' +
              '<button type="button" class="s2-dot" data-s2-dot="2" aria-label="Página 2"></button>' +
              '<button type="button" class="s2-dot" data-s2-dot="3" aria-label="Página 3"></button>' +
              '<button type="button" class="s2-dot" data-s2-dot="4" aria-label="Página 4"></button>' +
            '</div>' +
            '<div class="s2-top-right">' +
              '<span id="s2-step-label" class="s2-step-label">1 / 4</span>' +
              '<button id="s2-close-btn" type="button" class="s2-close-btn hidden" aria-label="Fechar">✕</button>' +
            '</div>' +
          '</div>' +
          '<div id="s2-stage" class="s2-stage"></div>' +
          '<div class="s2-card-foot">' +
            '<button id="s2-prev-mob" type="button" class="btn btn-outline btn-sm s2-mob-nav" disabled>← Voltar</button>' +
            '<div class="s2-foot-right">' +
              '<button id="s2-open-rewards" type="button" class="s2-cta-rewards hidden"><span>★</span><span>Explorar Recompensas</span><span aria-hidden="true">→</span></button>' +
              '<button id="s2-next-mob" type="button" class="btn btn-primary btn-sm s2-mob-nav">Próximo →</button>' +
            '</div>' +
          '</div>' +
        '</div>' +
        '<button id="s2-next-float" type="button" class="s2-nav-float is-next" aria-label="Próxima página">' +
          '<span>Próximo</span><span aria-hidden="true">→</span>' +
        '</button>' +
      '</div>';

    document.body.appendChild(wrap);

    wrap.addEventListener('click', function (e) {
      if (e.target === wrap || e.target.classList.contains('s2-welcome-shell')) {
        if (isMandatory) {
          nudgeNextBtn();
        } else {
          closeModal(false);
        }
        return;
      }
      if (e.target.closest('#s2-close-btn')) {
        if (!isMandatory) closeModal(false);
        return;
      }
      if (e.target.closest('#s2-prev-float') || e.target.closest('#s2-prev-mob')) {
        go(-1);
        return;
      }
      if (e.target.closest('#s2-next-float') || e.target.closest('#s2-next-mob')) {
        go(1);
        return;
      }
      if (e.target.closest('#s2-open-rewards')) {
        playClickSound('equip');
        closeModal(true);
        return;
      }
      const dot = e.target.closest('[data-s2-dot]');
      if (dot) {
        const target = Number(dot.getAttribute('data-s2-dot')) || 1;
        if (target !== currentPage) {
          const dir = target > currentPage ? 1 : -1;
          playClickSound('tab');
          currentPage = target;
          render(dir);
        }
      }
    });

    document.addEventListener('keydown', function (e) {
      if (wrap.classList.contains('hidden')) return;
      if (e.key === 'Escape') {
        e.preventDefault();
        if (isMandatory) nudgeNextBtn();
        else closeModal(false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      }
    });
  }

  function open(force, user, profile, opts) {
    if (user && user.id) activeUid = user.id;
    if (profile && profile.display_name) activeName = profile.display_name;
    if (!force && activeUid && hasSeen(activeUid)) return false;
    isMandatory = Boolean(opts && opts.mandatory);
    ensureDom();
    currentPage = 1;
    render(0);
    document.getElementById('s2-welcome-backdrop').classList.remove('hidden');
    return true;
  }

  function maybeShow(user, profile) {
    if (!user || !user.id) return false;
    activeUid = user.id;
    activeName = (profile && profile.display_name) || '';
    if (hasSeen(user.id)) return false;
    if (document.querySelector('.modal-backdrop:not(.hidden), .rw-modal-backdrop:not(.hidden)')) return false;
    return open(true, user, profile, { mandatory: true });
  }

  window.PortalSeasonWelcome = {
    open: open,
    maybeShow: maybeShow,
    hasSeen: hasSeen,
    markSeen: markSeen,
  };
})();
