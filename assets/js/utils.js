(function () {
  'use strict';

  function escapeHtml(value) {
    if (value === null || value === undefined) return '';
    return String(value)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');
  }

  function safeGet(key) {
    try { return localStorage.getItem(key); } catch (e) { return null; }
  }

  function safeSet(key, val) {
    try { localStorage.setItem(key, val); } catch (e) {}
  }

  function safeRemove(key) {
    try { localStorage.removeItem(key); } catch (e) {}
  }

  function normName(raw) {
    return String(raw || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/\s+/g, ' ');
  }

  function safeHexColor(val, fallback) {
    const clean = String(val || '').trim();
    return /^#[0-9a-f]{6}$/i.test(clean) ? clean : (fallback || '#2563eb');
  }

  function safeAvatarImg(val) {
    const s = String(val || '').trim();
    return /^data:image\/(jpeg|jpg|png|webp|gif);base64,[a-z0-9+/=]+$/i.test(s) ? s : null;
  }

  function renderAvatarInto(container, profileLike) {
    if (!container) return;
    const bg = safeHexColor(profileLike && profileLike.avatar_bg);
    const imgSrc = safeAvatarImg(profileLike && profileLike.avatar_img);
    const hasImg = Boolean(imgSrc);
    container.innerHTML = '';
    container.style.backgroundColor = bg;
    container.style.setProperty('--avatar-ring', bg);
    container.style.borderColor = hasImg ? bg : '';
    container.classList.toggle('has-photo', hasImg);
    if (hasImg) {
      const img = document.createElement('img');
      img.src = imgSrc;
      img.alt = (profileLike && profileLike.display_name) || 'Avatar';
      container.appendChild(img);
    } else {
      container.textContent = (profileLike && profileLike.avatar_emoji) || '🎓';
    }
  }

  function buildAvatarHtml(profileLike, sizeClass) {
    const bg = safeHexColor(profileLike && profileLike.avatar_bg);
    const imgSrc = safeAvatarImg(profileLike && profileLike.avatar_img);
    const baseCls = sizeClass ? `profile-avatar-box ${sizeClass}` : 'profile-avatar-box';
    const cls = imgSrc ? `${baseCls} has-photo` : baseCls;
    if (imgSrc) {
      return `<div class="${cls}" style="--avatar-ring:${bg};background-color:${bg};border-color:${bg};"><img src="${escapeHtml(imgSrc)}" alt="${escapeHtml(profileLike.display_name || 'Avatar')}"></div>`;
    }
    return `<div class="${cls}" style="--avatar-ring:${bg};background-color:${bg};">${escapeHtml((profileLike && profileLike.avatar_emoji) || '🎓')}</div>`;
  }

  function isMobileViewport() {
    return window.innerWidth < 640 ||
      (window.innerWidth < 900 && Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches));
  }

  function formatDatePt(isoStr) {
    if (!isoStr) return '';
    try {
      return new Date(isoStr).toLocaleDateString('pt-PT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
      });
    } catch (e) {
      return '';
    }
  }

  function formatDateTimePt(isoStr) {
    if (!isoStr) return '—';
    try {
      return new Date(isoStr).toLocaleString('pt-PT', {
        day: '2-digit',
        month: '2-digit',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
      });
    } catch (e) {
      return '—';
    }
  }

  function roundPts(v) {
    const n = Number(v);
    if (!Number.isFinite(n)) return 0;
    return Math.round(n * 100) / 100;
  }

  function formatPts(v) {
    const r = roundPts(v);
    if (Number.isInteger(r)) return String(r);
    return r.toFixed(2).replace(/0+$/, '').replace(/\.$/, '').replace('.', ',');
  }

  function countContributions(profile, { materials, simulators, ideas, pointsEpochMs, preV560SimIds, studySummary }) {
    const pKey = normName(profile && profile.display_name);
    const uKey = normName(profile && profile.username);
    const pid = profile && profile.id;
    const matList = Array.isArray(materials) ? materials : [];
    const simList = Array.isArray(simulators) ? simulators : [];
    const ideaList = Array.isArray(ideas) ? ideas : [];
    const epochMs = Number.isFinite(Number(pointsEpochMs)) ? Number(pointsEpochMs) : null;
    const legacyIds = preV560SimIds instanceof Set ? preV560SimIds : null;

    function afterEpoch(iso) {
      if (epochMs === null) return true;
      if (!iso) return false;
      const t = Date.parse(iso);
      return Number.isFinite(t) && t >= epochMs;
    }

    const ppts = matList.filter(function (m) {
      return m.section === 'powerpoint' && afterEpoch(m.created_at) && ((pid && m.uploaded_by === pid) || (pKey && normName(m.author_name) === pKey));
    });
    const resumos = matList.filter(function (m) {
      return m.section === 'resumos' && afterEpoch(m.created_at) && ((pid && m.uploaded_by === pid) || (pKey && normName(m.author_name) === pKey));
    });
    const testMats = matList.filter(function (m) {
      return (m.section === 'testes' || m.section === 'exame') && afterEpoch(m.created_at) && ((pid && m.uploaded_by === pid) || (pKey && normName(m.author_name) === pKey));
    });
    const sims = simList.filter(function (s) {
      if (legacyIds && s && s.id && legacyIds.has(String(s.id))) return false;
      return (pid && s.authorId === pid) || (pKey && normName(s.autor) === pKey);
    });
    const userIdeas = ideaList.filter(function (it) {
      return afterEpoch(it.created_at) && ((pid && it.user_id === pid) || (pKey && normName(it.author_name) === pKey));
    });
    const ideaPts = roundPts(userIdeas.reduce(function (acc, it) {
      return acc + (Number(it.points) || 3);
    }, 0));

    let studyPts = 0;
    if (Array.isArray(studySummary) && studySummary.length > 0) {
      const st = studySummary.find(function (r) {
        return (pid && r.user_id === pid) || (pKey && normName(r.display_name) === pKey) || (uKey && normName(r.username) === uKey);
      });
      if (st) {
        studyPts = roundPts((Number(st.sim_points) || 0) + (Number(st.guide_block_points) || 0) + (Number(st.guide_completion_points) || 0));
      }
    }

    return {
      ppts,
      resumos,
      testMats,
      sims,
      ideas: userIdeas,
      pptsCount: ppts.length,
      resumosCount: resumos.length,
      simsCount: sims.length + testMats.length,
      ideasCount: userIdeas.length,
      ideaPts,
      studyPts,
      totalPts: roundPts(ppts.length * 0.5 + resumos.length + sims.length + testMats.length + ideaPts + studyPts),
    };
  }

  async function copyTextToClipboard(text) {
    const str = String(text || '');
    if (!str) return false;
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === 'function') {
        await navigator.clipboard.writeText(str);
        return true;
      }
    } catch (e) {}
    try {
      const ta = document.createElement('textarea');
      ta.value = str;
      ta.setAttribute('readonly', '');
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      const ok = document.execCommand('copy');
      document.body.removeChild(ta);
      return Boolean(ok);
    } catch (e) {
      return false;
    }
  }

  /* ==================== DIÁLOGOS UNIFICADOS (SEM alert/confirm/prompt NATIVOS) ==================== */
  let activeDialogResolve = null;

  function openUiDialog(opts) {
    const modal = document.getElementById('ui-dialog-modal');
    if (!modal) {
      if (opts.mode === 'prompt') {
        return Promise.resolve(window.prompt(opts.message || '', opts.defaultValue || ''));
      }
      return Promise.resolve(window.confirm(opts.message || ''));
    }

    if (activeDialogResolve) {
      const prev = activeDialogResolve;
      activeDialogResolve = null;
      prev(opts.mode === 'prompt' ? null : false);
    }

    const titleEl = document.getElementById('ui-dialog-title');
    const msgEl = document.getElementById('ui-dialog-msg');
    const formEl = document.getElementById('ui-dialog-form');
    const inputWrap = document.getElementById('ui-dialog-input-wrap');
    const inputEl = document.getElementById('ui-dialog-input');
    const okBtn = document.getElementById('ui-dialog-ok');
    const cancelBtn = document.getElementById('ui-dialog-cancel');
    const closeBtn = document.getElementById('ui-dialog-close');

    titleEl.textContent = opts.title || (opts.mode === 'prompt' ? 'Introduzir valor' : 'Confirmar ação');
    msgEl.textContent = opts.message || '';

    const isPrompt = opts.mode === 'prompt';
    inputWrap.classList.toggle('hidden', !isPrompt);
    if (isPrompt) {
      inputEl.type = opts.inputType || 'text';
      inputEl.value = opts.defaultValue != null ? String(opts.defaultValue) : '';
      inputEl.placeholder = opts.placeholder || '';
      if (opts.maxLength) inputEl.maxLength = opts.maxLength;
      else inputEl.removeAttribute('maxlength');
    }

    okBtn.textContent = opts.confirmLabel || (opts.danger ? 'Apagar' : 'Confirmar');
    cancelBtn.textContent = opts.cancelLabel || 'Cancelar';
    okBtn.className = opts.danger ? 'btn btn-danger btn-sm' : 'btn btn-primary btn-sm';

    modal.classList.remove('hidden');

    return new Promise(function (resolve) {
      activeDialogResolve = resolve;

      function cleanup(val) {
        modal.classList.add('hidden');
        formEl.removeEventListener('submit', onSubmit);
        cancelBtn.removeEventListener('click', onCancel);
        closeBtn.removeEventListener('click', onCancel);
        modal.removeEventListener('click', onBackdrop);
        document.removeEventListener('keydown', onKeydown, true);
        if (activeDialogResolve === resolve) activeDialogResolve = null;
        resolve(val);
      }

      function onSubmit(e) {
        e.preventDefault();
        cleanup(isPrompt ? inputEl.value : true);
      }
      function onCancel() {
        cleanup(isPrompt ? null : false);
      }
      function onBackdrop(e) {
        if (e.target === modal) onCancel();
      }
      function onKeydown(e) {
        if (e.key === 'Escape') {
          e.preventDefault();
          e.stopImmediatePropagation();
          onCancel();
        }
      }

      formEl.addEventListener('submit', onSubmit);
      cancelBtn.addEventListener('click', onCancel);
      closeBtn.addEventListener('click', onCancel);
      modal.addEventListener('click', onBackdrop);
      document.addEventListener('keydown', onKeydown, true);

      modal._cancelUiDialog = onCancel;

      setTimeout(function () {
        if (isPrompt) {
          inputEl.focus();
          if (inputEl.value && inputEl.type === 'text') inputEl.select();
        } else {
          okBtn.focus();
        }
      }, 20);
    });
  }

  function uiConfirm(message, opts) {
    const o = Object.assign({ mode: 'confirm', message: String(message || '') }, opts || {});
    return openUiDialog(o);
  }

  function uiPrompt(message, defaultValue, opts) {
    const o = Object.assign({
      mode: 'prompt',
      message: String(message || ''),
      defaultValue: defaultValue != null ? String(defaultValue) : '',
    }, opts || {});
    return openUiDialog(o);
  }

  function closeUiDialogIfOpen() {
    const modal = document.getElementById('ui-dialog-modal');
    if (modal && !modal.classList.contains('hidden') && typeof modal._cancelUiDialog === 'function') {
      modal._cancelUiDialog();
      return true;
    }
    return false;
  }

  window.PortalUI = {
    confirm: uiConfirm,
    prompt: uiPrompt,
    closeIfOpen: closeUiDialogIfOpen,
  };

  function cleanTitle(rawTitle) {
    let text = String(rawTitle || '').trim();
    text = text.replace(/^Avalia[cç][aã]o\s*:\s*(?:Teste\s*\d+\s*[-–—:]\s*)?/i, '');
    text = text.replace(/^Simulador\s*[-–—:]\s*/i, '');
    return text.trim() || String(rawTitle || '');
  }

  async function loadCatalog(opts) {
    const withTimeline = Boolean(opts && opts.includeTimeline);
    const coursesPromise = fetch('data/courses.json', { cache: 'no-cache' });
    const timelinePromise = withTimeline
      ? fetch('data/timeline.json', { cache: 'no-cache' })
          .then(function (r) { return r.ok ? r.json() : []; })
          .catch(function () { return []; })
      : Promise.resolve([]);

    const [coursesRes, timelineData] = await Promise.all([coursesPromise, timelinePromise]);
    if (!coursesRes.ok) throw new Error(`HTTP ${coursesRes.status} ao carregar data/courses.json`);
    const courses = await coursesRes.json();
    if (!Array.isArray(courses)) throw new Error('data/courses.json deve ser um array JSON.');

    const courseSimArrays = await Promise.all(
      courses.map(async function (course) {
        try {
          const res = await fetch(course.ficheiro, { cache: 'no-cache' });
          if (!res.ok) return [];
          const sims = await res.json();
          if (!Array.isArray(sims)) return [];
          return sims.map(function (sim) {
            return Object.assign({}, sim, {
              courseId: course.id,
              courseSigla: course.sigla,
              courseColor: course.cor,
            });
          });
        } catch (e) {
          return [];
        }
      })
    );

    return {
      courses,
      timeline: Array.isArray(timelineData) ? timelineData : [],
      simulators: courseSimArrays.flat(),
    };
  }

  window.PortalUtils = {
    escapeHtml,
    safeGet,
    safeSet,
    safeRemove,
    normName,
    safeHexColor,
    safeAvatarImg,
    renderAvatarInto,
    buildAvatarHtml,
    isMobileViewport,
    formatDatePt,
    formatDateTimePt,
    roundPts,
    formatPts,
    countContributions,
    copyTextToClipboard,
    cleanTitle,
    loadCatalog,
  };
})();
