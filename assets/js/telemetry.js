// assets/js/telemetry.js — Telemetria Leve de Utilização (v5.8.0 · Assíncrona · Batch · 0 impacto na UI)
(function () {
  'use strict';

  const SID_KEY = 'ltdia_tel_sid_v1';
  const STARTED_KEY_PREFIX = 'ltdia_tel_started_v1_';
  const DEDUP_MS = 15 * 1000;
  const FIRST_FLUSH_MS = 4000;
  const NORMAL_FLUSH_MS = 18000;
  const MAX_BATCH = 8;

  let activeUserId = null;
  let sessionId = null;
  let pageOpenedAt = Date.now();
  let pageActionsCount = 0;
  let hasFlushedOnce = false;
  let flushTimer = null;
  let lifecycleBound = false;
  let pageEndSent = false;
  let lastScreenKey = '';
  let lastCourseId = null;
  const queue = [];
  const dedupMap = new Map();

  function detectMobile() {
    try {
      return window.innerWidth < 768 || Boolean(window.matchMedia && window.matchMedia('(pointer: coarse)').matches);
    } catch (e) {
      return false;
    }
  }

  function getOrCreateSessionId() {
    if (sessionId) return sessionId;
    try {
      const existing = sessionStorage.getItem(SID_KEY);
      if (existing && existing.length >= 4 && existing.length <= 40) {
        sessionId = existing;
        return sessionId;
      }
      const fresh = 's_' + Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
      sessionStorage.setItem(SID_KEY, fresh);
      sessionId = fresh;
      return sessionId;
    } catch (e) {
      sessionId = 's_' + Date.now().toString(36);
      return sessionId;
    }
  }

  function currentPageTag() {
    try {
      const p = String(window.location.pathname || '').toLowerCase();
      if (p.endsWith('material.html')) return 'material';
      if (p.endsWith('simulador.html')) return 'simulador';
      if (p.endsWith('guia.html')) return 'guia';
      return 'hub';
    } catch (e) {
      return 'hub';
    }
  }

  function scheduleFlush() {
    if (flushTimer) return;
    const delay = hasFlushedOnce ? NORMAL_FLUSH_MS : FIRST_FLUSH_MS;
    flushTimer = setTimeout(function () {
      flushTimer = null;
      flush(false);
    }, delay);
  }

  function enqueue(ev) {
    if (!activeUserId || navigator.onLine === false) return;
    queue.push(ev);
    if (queue.length >= MAX_BATCH) {
      if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
      flush(false);
    } else {
      scheduleFlush();
    }
  }

  function track(eventType, opts) {
    if (!activeUserId || !eventType) return;
    const o = opts || {};
    const now = Date.now();
    const courseId = o.courseId ? String(o.courseId).toLowerCase().slice(0, 30) : null;
    const section = o.section ? String(o.section).toLowerCase().slice(0, 30) : null;
    const targetId = o.targetId != null && String(o.targetId).trim() ? String(o.targetId).trim().slice(0, 120) : null;
    const targetLabel = o.targetLabel != null && String(o.targetLabel).trim() ? String(o.targetLabel).trim().slice(0, 160) : null;

    if (eventType !== 'session_end' && eventType !== 'sim_submit' && eventType !== 'guide_block') {
      const dk = [eventType, courseId || '', section || '', targetId || ''].join('|');
      const prevTs = dedupMap.get(dk) || 0;
      if ((now - prevTs) < DEDUP_MS) return;
      dedupMap.set(dk, now);
    }

    if (eventType !== 'session_start' && eventType !== 'session_end' && !(eventType === 'screen_view' && targetId === 'hub')) {
      pageActionsCount += 1;
    }

    const dur = Number.isFinite(Number(o.durationSec)) ? Math.max(0, Math.round(Number(o.durationSec))) : null;
    enqueue({
      session_id: getOrCreateSessionId(),
      event_type: eventType,
      course_id: courseId,
      section: section,
      target_id: targetId,
      target_label: targetLabel,
      duration_sec: dur,
      is_mobile: detectMobile(),
      meta: (o.meta && typeof o.meta === 'object' && !Array.isArray(o.meta)) ? o.meta : {},
      created_at: new Date(now).toISOString(),
    });
  }

  function trackScreen(meta) {
    if (!activeUserId || !meta) return;
    const scr = String(meta.screen || 'hub').toLowerCase();
    const cid = meta.courseId ? String(meta.courseId).toLowerCase() : null;
    const sigla = meta.courseSigla ? String(meta.courseSigla) : (cid ? cid.toUpperCase() : null);
    const sec = meta.section ? String(meta.section).toLowerCase() : null;

    if (scr === 'admin') return;
    const key = [scr, cid || '', sec || ''].join(':');
    if (key === lastScreenKey) return;
    lastScreenKey = key;

    if (scr === 'course' && cid) {
      if (lastCourseId !== cid) {
        lastCourseId = cid;
        track('course_open', {
          courseId: cid,
          section: sec,
          targetId: cid,
          targetLabel: sigla || cid.toUpperCase(),
        });
      }
      if (sec) {
        track('section_view', {
          courseId: cid,
          section: sec,
          targetId: cid + ':' + sec,
          targetLabel: (sigla || cid.toUpperCase()) + ' · ' + sec,
        });
      }
      return;
    }

    if (scr === 'hub') {
      lastCourseId = null;
      track('screen_view', {
        section: 'hub',
        targetId: 'hub',
        targetLabel: 'Hub',
      });
    }
  }

  function flush(useKeepalive) {
    if (!activeUserId || queue.length === 0 || navigator.onLine === false) return;
    if (!window.PortalDB || typeof window.PortalDB.logUsageEvents !== 'function') return;
    const batch = queue.splice(0, 25);
    hasFlushedOnce = true;
    try {
      window.PortalDB.logUsageEvents(batch, Boolean(useKeepalive));
    } catch (e) {}
  }

  function emitPageEnd() {
    if (!activeUserId || pageEndSent) return;
    pageEndSent = true;
    const durSec = Math.max(0, Math.round((Date.now() - pageOpenedAt) / 1000));
    queue.push({
      session_id: getOrCreateSessionId(),
      event_type: 'session_end',
      section: currentPageTag(),
      target_id: currentPageTag(),
      target_label: currentPageTag(),
      duration_sec: durSec,
      is_mobile: detectMobile(),
      meta: { page: currentPageTag(), actions: pageActionsCount },
      created_at: new Date().toISOString(),
    });
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
    flush(true);
  }

  function bindLifecycleOnce() {
    if (lifecycleBound) return;
    lifecycleBound = true;
    window.addEventListener('pagehide', emitPageEnd);
    document.addEventListener('visibilitychange', function () {
      if (document.hidden) {
        flush(true);
      } else {
        pageEndSent = false;
      }
    });
  }

  function init(userId) {
    if (!userId) return;
    const cleanUid = String(userId);
    const switched = activeUserId && activeUserId !== cleanUid;
    activeUserId = cleanUid;
    if (switched) {
      sessionId = null;
      try { sessionStorage.removeItem(SID_KEY); } catch (e) {}
      lastScreenKey = '';
      lastCourseId = null;
      pageOpenedAt = Date.now();
      pageActionsCount = 0;
      pageEndSent = false;
      dedupMap.clear();
    }
    const sid = getOrCreateSessionId();
    bindLifecycleOnce();

    try {
      const flagKey = STARTED_KEY_PREFIX + sid + '_' + cleanUid.slice(0, 8);
      if (sessionStorage.getItem(flagKey) !== '1') {
        sessionStorage.setItem(flagKey, '1');
        track('session_start', {
          section: currentPageTag(),
          targetId: currentPageTag(),
          targetLabel: 'Entrada (' + currentPageTag() + ')',
        });
      }
    } catch (e) {}
  }

  function reset() {
    if (activeUserId && queue.length > 0) flush(true);
    activeUserId = null;
    sessionId = null;
    lastScreenKey = '';
    lastCourseId = null;
    pageActionsCount = 0;
    queue.length = 0;
    dedupMap.clear();
    if (flushTimer) { clearTimeout(flushTimer); flushTimer = null; }
    try { sessionStorage.removeItem(SID_KEY); } catch (e) {}
  }

  window.PortalTelemetry = {
    init: init,
    track: track,
    trackScreen: trackScreen,
    flush: flush,
    reset: reset,
  };
})();
