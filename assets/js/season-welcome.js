// assets/js/season-welcome.js — Modal de Boas-Vindas da Temporada 2 (3 Páginas · Clean · Botões Flutuantes Tracejados)
(function () {
  'use strict';

  const SEEN_PREFIX = 'ltdia_welcome_s2_v570_';
  const TOTAL_PAGES = 3;

  let mounted = false;
  let currentPage = 1;
  let activeUid = null;
  let activeName = '';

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
      if (p && p.seenSeason2Welcome === true) return true;
    } catch (e) {}
    return false;
  }

  function markSeen(uid) {
    try { localStorage.setItem(seenKeyFor(uid), '1'); } catch (e) {}
    try {
      if (window.PortalPrefs && typeof window.PortalPrefs.updatePrefs === 'function') {
        const nextP = window.PortalPrefs.updatePrefs({ seenSeason2Welcome: true });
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

  function buildPageHtml(pageNum) {
    const firstName = activeName ? activeName.split(' ')[0] : '';
    const greet = firstName ? ('Olá ' + esc(firstName) + ' · ') : '';

    if (pageNum === 1) {
      return (
        '<div class="s2-page-head">' +
          '<span class="s2-kicker">' + greet + 'Temporada 2 · LTDIA Hub</span>' +
          '<h2 id="s2-welcome-title" class="s2-title">Todos a zero. Nova corrida até ao fim do ano.</h2>' +
          '<p class="s2-sub">Começa agora e decorre até ao final do 2.º semestre / ano académico.</p>' +
        '</div>' +
        '<div class="s2-grid-3">' +
          '<div class="s2-mini-card is-accent-cyan">' +
            '<span class="s2-mini-ic" aria-hidden="true">⚡</span>' +
            '<strong>1.ª Faísca aos 5 pts</strong>' +
            '<span>Logo na 1.ª sessão ganhas moldura, título e acesso aos 17 secretos.</span>' +
          '</div>' +
          '<div class="s2-mini-card is-accent-violet">' +
            '<span class="s2-mini-ic" aria-hidden="true">🎨</span>' +
            '<strong>16 Temas & Estilo</strong>' +
            '<span>Molduras animadas, banners públicos, sons ambiente e cutscenes.</span>' +
          '</div>' +
          '<div class="s2-mini-card is-accent-amber">' +
            '<span class="s2-mini-ic" aria-hidden="true">🏆</span>' +
            '<strong>Pódio Reequilibrado</strong>' +
            '<span>Estudar no site conta agora tanto como partilhar materiais.</span>' +
          '</div>' +
        '</div>'
      );
    }

    if (pageNum === 2) {
      return (
        '<div class="s2-page-head">' +
          '<span class="s2-kicker">Pontos & Recompensas</span>' +
          '<h2 id="s2-welcome-title" class="s2-title">Estuda ou partilha — tudo soma.</h2>' +
          '<p class="s2-sub">Escala de 8 marcos permanentes, dos 5 aos 150 pontos.</p>' +
        '</div>' +
        '<div class="s2-grid-2">' +
          '<div class="s2-panel">' +
            '<div class="s2-panel-title">📚 A estudar no Hub</div>' +
            '<div class="s2-row"><span>Simulador HTML (1.ª positiva)</span><strong>+1 pt</strong></div>' +
            '<div class="s2-row"><span>Repetições positivas (até 10×)</span><strong>+0,25 pt</strong></div>' +
            '<div class="s2-row"><span>1.º 20/20 no simulador (≥10 perg.)</span><strong>+1,5 pt</strong></div>' +
            '<div class="s2-row is-sep"><span>Bloco no Ultimate Guia</span><strong>+1 pt</strong></div>' +
            '<div class="s2-row"><span>Fechar Ultimate Guia a 100%</span><strong>+5 pts</strong></div>' +
          '</div>' +
          '<div class="s2-panel">' +
            '<div class="s2-panel-title">🤝 A partilhar com a turma</div>' +
            '<div class="s2-row"><span>Adicionar PowerPoint</span><strong>+0,5 pt</strong></div>' +
            '<div class="s2-row"><span>Resumo ou Teste / Ficha</span><strong>+1 pt</strong></div>' +
            '<div class="s2-row"><span>Ideia implementada no Hub</span><strong>+3 pts</strong></div>' +
            '<div class="s2-scale-box">' +
              '<span class="s2-scale-lbl">8 Marcos Permanentes</span>' +
              '<div class="s2-scale-chips">' +
                '<span class="is-spark">5 ⚡</span><span>15</span><span>25</span><span>40</span><span>55</span><span class="is-67">67 ✨</span><span>105</span><span class="is-150">150 👑</span>' +
              '</div>' +
            '</div>' +
          '</div>' +
        '</div>'
      );
    }

    return (
      '<div class="s2-page-head">' +
        '<span class="s2-kicker">Modo Turma · Novo</span>' +
        '<h2 id="s2-welcome-title" class="s2-title">Estudar juntos dá mais pontos.</h2>' +
        '<p class="s2-sub">Duas novidades para acompanhar a turma em tempo real.</p>' +
      '</div>' +
      '<div class="s2-grid-2">' +
        '<div class="s2-feature-card is-coop">' +
          '<div class="s2-feature-top">' +
            '<span class="s2-feature-ic" aria-hidden="true">⚡</span>' +
            '<span class="s2-pill-tag">+50% Pontos</span>' +
          '</div>' +
          '<strong>Sala de Estudo Co-op</strong>' +
          '<p>Quando estudas num Ultimate Guia com pelo menos 1 colega online na mesma cadeira ou guia, cada bloco passa de <strong>1 pt</strong> para <strong>1,5 pts</strong>.</p>' +
        '</div>' +
        '<div class="s2-feature-card is-pulse">' +
          '<div class="s2-feature-top">' +
            '<span class="s2-feature-ic" aria-hidden="true">🔥</span>' +
            '<span class="s2-pill-tag">1 Clique</span>' +
          '</div>' +
          '<strong>Pulso da Turma</strong>' +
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

    const isFirst = currentPage <= 1;
    const isLast = currentPage >= TOTAL_PAGES;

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
    if (nextMob) nextMob.textContent = isLast ? 'Bora começar ✓' : 'Próximo →';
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
            '</div>' +
            '<div class="s2-top-right">' +
              '<span id="s2-step-label" class="s2-step-label">1 / 3</span>' +
              '<button id="s2-close-btn" type="button" class="s2-close-btn" aria-label="Fechar">✕</button>' +
            '</div>' +
          '</div>' +
          '<div id="s2-stage" class="s2-stage"></div>' +
          '<div class="s2-card-foot">' +
            '<button id="s2-prev-mob" type="button" class="btn btn-outline btn-sm s2-mob-nav" disabled>← Voltar</button>' +
            '<div class="s2-foot-right">' +
              '<button id="s2-open-rewards" type="button" class="btn btn-outline btn-sm hidden">★ Ver Recompensas</button>' +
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
      if (e.target === wrap || e.target.classList.contains('s2-welcome-shell') || e.target.closest('#s2-close-btn')) {
        closeModal(false);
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
        closeModal(false);
      } else if (e.key === 'ArrowRight') {
        e.preventDefault();
        go(1);
      } else if (e.key === 'ArrowLeft') {
        e.preventDefault();
        go(-1);
      }
    });
  }

  function open(force, user, profile) {
    if (user && user.id) activeUid = user.id;
    if (profile && profile.display_name) activeName = profile.display_name;
    if (!force && activeUid && hasSeen(activeUid)) return false;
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
    return open(true, user, profile);
  }

  window.PortalSeasonWelcome = {
    open: open,
    maybeShow: maybeShow,
    hasSeen: hasSeen,
    markSeen: markSeen,
  };
})();
