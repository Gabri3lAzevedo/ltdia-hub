(function () {
  'use strict';

  const SUPABASE_URL = 'https://eiglbnlnqchacdmhybwr.supabase.co';
  const SUPABASE_KEY = 'sb_publishable_kTKm-j6jmxwfmhj7kTpctA_3okT65KT';
  const INTERNAL_DOMAIN = 'ltdia.iscte.app';

  if (!window.supabase || typeof window.supabase.createClient !== 'function') {
    console.error('SDK do Supabase não carregado.');
    window.PortalDB = null;
    return;
  }

  const client = window.supabase.createClient(SUPABASE_URL, SUPABASE_KEY, {
    auth: {
      persistSession: true,
      autoRefreshToken: true,
      detectSessionInUrl: false,
    },
  });

  function normalizeUsername(raw) {
    const clean = String(raw || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim()
      .replace(/[^a-z0-9._-]+/g, '.')
      .replace(/^[._-]+|[._-]+$/g, '')
      .slice(0, 30);
    return clean;
  }

  function usernameToEmail(username) {
    return `${normalizeUsername(username)}@${INTERNAL_DOMAIN}`;
  }

  async function getPublicProfiles() {
    const { data, error } = await client.rpc('get_public_profiles');
    if (error) throw error;
    return Array.isArray(data) ? data : [];
  }

  async function getAllProfilesForAdmin() {
    const { data, error } = await client
      .from('profiles')
      .select('id, username, display_name, role')
      .order('display_name', { ascending: true });
    if (error) throw error;
    return Array.isArray(data) ? data : [];
  }

  let cachedAccessToken = null;
  try {
    client.auth.onAuthStateChange(function (_ev, sess) {
      cachedAccessToken = (sess && sess.access_token) || null;
    });
  } catch (e) {}

  async function getSession() {
    const { data, error } = await client.auth.getSession();
    if (error) throw error;
    const sess = data.session || null;
    cachedAccessToken = (sess && sess.access_token) || null;
    return sess;
  }

  async function getMyProfile(userId) {
    const { data, error } = await client
      .from('profiles')
      .select('id, username, display_name, avatar_bg, avatar_emoji, avatar_img, role, created_at')
      .eq('id', userId)
      .single();
    if (error) throw error;
    return data;
  }

  async function signInProfile(username, password) {
    const email = usernameToEmail(username);
    const { data, error } = await client.auth.signInWithPassword({ email, password });
    if (error) throw error;
    return data;
  }

  async function signUpProfile({ displayName, password, avatarBg, avatarEmoji, avatarImg }) {
    const cleanName = String(displayName || '').trim();
    const username = normalizeUsername(cleanName);

    if (cleanName.length < 2 || cleanName.length > 40) {
      throw new Error('O nome deve ter entre 2 e 40 caracteres.');
    }
    if (!/^[a-z0-9._-]{2,30}$/.test(username)) {
      throw new Error('Usa letras ou números no nome (mínimo 2 caracteres).');
    }
    if (!password || password.length < 6) {
      throw new Error('A palavra-passe deve ter pelo menos 6 caracteres.');
    }

    const email = usernameToEmail(username);
    const { data, error } = await client.auth.signUp({
      email,
      password,
      options: {
        data: {
          username,
          display_name: cleanName,
          avatar_bg: avatarBg || '#2563eb',
          avatar_emoji: avatarEmoji || '🎓',
        },
      },
    });

    if (error) {
      if (/already registered|already exists/i.test(error.message || '')) {
        throw new Error(`Já existe um perfil com o nome "@${username}". Escolhe outro nome ou entra no perfil existente.`);
      }
      throw error;
    }

    if (!data.session || !data.user) {
      throw new Error('Conta criada, mas sem sessão ativa. Confirma no Supabase que "Confirm email" está desativado e o provider "Email" está ativo.');
    }

    if (avatarImg) {
      const { error: imgErr } = await client
        .from('profiles')
        .update({ avatar_img: avatarImg })
        .eq('id', data.user.id);
      if (imgErr) {
        console.warn('Perfil criado, mas falhou o envio da foto:', imgErr.message);
      }
    }

    return data;
  }

  async function updateMyProfile(userId, patch) {
    const payload = {};
    if (typeof patch.display_name === 'string') payload.display_name = patch.display_name.trim();
    if (typeof patch.avatar_bg === 'string') payload.avatar_bg = patch.avatar_bg;
    if (typeof patch.avatar_emoji === 'string') payload.avatar_emoji = patch.avatar_emoji;
    if (patch.avatar_img !== undefined) payload.avatar_img = patch.avatar_img;

    const { data, error } = await client
      .from('profiles')
      .update(payload)
      .eq('id', userId)
      .select('id, username, display_name, avatar_bg, avatar_emoji, avatar_img, role, created_at')
      .single();
    if (error) throw error;
    return data;
  }

  async function signOut() {
    const { error } = await client.auth.signOut({ scope: 'local' });
    if (error) throw error;
  }

  async function fetchAllAttemptsPaged() {
    const pageSize = 1000;
    const all = [];
    for (let page = 0; page < 20; page++) {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      const { data, error } = await client
        .from('attempts')
        .select('id, user_id, simulator_id, course_id, teste, storage_key, certas, total, pct, tempo_seg, completed_at')
        .order('completed_at', { ascending: false })
        .range(from, to);
      if (error) throw error;
      if (!Array.isArray(data) || data.length === 0) break;
      all.push.apply(all, data);
      if (data.length < pageSize) break;
    }
    return all;
  }

  let supportsPresenceRpc = true;
  let supportsProfilePresenceCols = true;

  async function pingPresence(opts) {
    touchPresenceTab();
    if (!supportsPresenceRpc || navigator.onLine === false) return null;
    const o = opts || {};
    try {
      let res = await client.rpc('ping_presence', {
        p_course_id: o.courseId || null,
        p_section: o.section || null,
        p_count_visit: false,
        p_guide_id: o.guideId || null,
      });
      if (res.error && /function|argument|p_guide_id/i.test(res.error.message || '')) {
        res = await client.rpc('ping_presence', {
          p_course_id: o.courseId || null,
          p_section: o.section || null,
        });
      }
      const { data, error } = res;
      if (error) {
        if (/ping_presence|does not exist|schema cache|404/i.test(error.message || '')) {
          supportsPresenceRpc = false;
        }
        return null;
      }
      return data || null;
    } catch (e) {
      return null;
    }
  }

  const PRESENCE_TABS_KEY = 'ltdia_active_presence_tabs';
  const PRESENCE_TAB_TTL_MS = 95000;
  const PRESENCE_TAB_ID = Date.now().toString(36) + '_' + Math.random().toString(36).slice(2, 8);
  let lastLeaveRpcAt = 0;

  function readActivePresenceTabs(now) {
    try {
      const raw = localStorage.getItem(PRESENCE_TABS_KEY);
      const parsed = raw ? JSON.parse(raw) : {};
      if (!parsed || typeof parsed !== 'object') return {};
      const fresh = {};
      const keys = Object.keys(parsed);
      for (let i = 0; i < keys.length; i++) {
        const k = keys[i];
        const ts = Number(parsed[k]);
        if (Number.isFinite(ts) && (now - ts) < PRESENCE_TAB_TTL_MS) fresh[k] = ts;
      }
      return fresh;
    } catch (e) {
      return null;
    }
  }

  function touchPresenceTab() {
    const now = Date.now();
    lastLeaveRpcAt = 0;
    const tabs = readActivePresenceTabs(now);
    if (!tabs) return;
    tabs[PRESENCE_TAB_ID] = now;
    try { localStorage.setItem(PRESENCE_TABS_KEY, JSON.stringify(tabs)); } catch (e) {}
  }

  function releasePresenceTab(forceClearAll) {
    const now = Date.now();
    const tabs = readActivePresenceTabs(now);
    if (!tabs) return 0;
    if (forceClearAll) {
      try { localStorage.removeItem(PRESENCE_TABS_KEY); } catch (e) {}
      return 0;
    }
    delete tabs[PRESENCE_TAB_ID];
    const remaining = Object.keys(tabs).length;
    try {
      if (remaining > 0) localStorage.setItem(PRESENCE_TABS_KEY, JSON.stringify(tabs));
      else localStorage.removeItem(PRESENCE_TABS_KEY);
    } catch (e) {}
    return remaining;
  }

  function leavePresence(opts) {
    const force = Boolean(opts && opts.force);
    const remainingTabs = releasePresenceTab(force);
    if (!force && remainingTabs > 0) return;
    if (!supportsPresenceRpc || navigator.onLine === false || !cachedAccessToken) return;
    const now = Date.now();
    if (!force && (now - lastLeaveRpcAt) < 2000) return;
    lastLeaveRpcAt = now;
    const preserveLastSeen = !(opts && opts.preserveLastSeen === false);
    try {
      fetch(`${SUPABASE_URL}/rest/v1/rpc/leave_presence`, {
        method: 'POST',
        keepalive: true,
        headers: {
          'Content-Type': 'application/json',
          apikey: SUPABASE_KEY,
          Authorization: `Bearer ${cachedAccessToken}`,
        },
        body: JSON.stringify({ p_preserve_last_seen: preserveLastSeen }),
      }).catch(function () {});
    } catch (e) {}
  }

  let supportsPulseRpc = true;

  async function logPulseEvent(opts) {
    if (!supportsPulseRpc || navigator.onLine === false || !opts || !opts.actionType || !opts.summary) return null;
    try {
      const { data, error } = await client.rpc('log_pulse_event', {
        p_action_type: opts.actionType,
        p_summary: String(opts.summary).slice(0, 280),
        p_course_id: opts.courseId || null,
        p_course_sigla: opts.courseSigla || null,
        p_section: opts.section || null,
        p_context_label: opts.contextLabel || null,
      });
      if (error) {
        if (/log_pulse_event|does not exist|schema cache|404/i.test(error.message || '')) {
          supportsPulseRpc = false;
        }
        return null;
      }
      return data || null;
    } catch (e) {
      return null;
    }
  }

  async function getRecentPresence(minutes) {
    if (!supportsPresenceRpc || navigator.onLine === false) return [];
    try {
      const { data, error } = await client.rpc('get_recent_presence', {
        p_minutes: Number(minutes) || 1,
      });
      if (error) {
        if (/get_recent_presence|does not exist|schema cache|404/i.test(error.message || '')) {
          supportsPresenceRpc = false;
        }
        return [];
      }
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  async function fetchAdminOverview() {
    const fetchProfiles = async function () {
      const richSel = 'id, username, display_name, avatar_bg, avatar_emoji, avatar_img, role, created_at, is_online, last_seen_at, last_course_id, last_section';
      const baseSel = 'id, username, display_name, avatar_bg, avatar_emoji, avatar_img, role, created_at';
      let res = await client
        .from('profiles')
        .select(supportsProfilePresenceCols ? richSel : baseSel)
        .order('created_at', { ascending: true });
      if (res.error && supportsProfilePresenceCols && /is_online|last_seen_at|column|schema cache/i.test(res.error.message || '')) {
        supportsProfilePresenceCols = false;
        res = await client
          .from('profiles')
          .select(baseSel)
          .order('created_at', { ascending: true });
      }
      return res;
    };

    const [profilesRes, attempts] = await Promise.all([
      fetchProfiles(),
      fetchAllAttemptsPaged(),
    ]);

    if (profilesRes.error) throw profilesRes.error;

    return {
      profiles: profilesRes.data || [],
      attempts: attempts || [],
    };
  }

  async function invokePublisher(body) {
    const session = await getSession();
    if (!session || !session.access_token) {
      throw new Error('Sessão expirada. Volta a iniciar sessão.');
    }

    const res = await fetch(`${SUPABASE_URL}/functions/v1/publish-simulator`, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        apikey: SUPABASE_KEY,
        Authorization: `Bearer ${session.access_token}`,
      },
      body: JSON.stringify(body),
    });

    const text = await res.text();
    let parsed = null;
    try {
      parsed = text ? JSON.parse(text) : null;
    } catch (e) {
      parsed = null;
    }

    if (!res.ok) {
      const msg = (parsed && parsed.error) || `Erro HTTP ${res.status} ao contactar Edge Function.`;
      throw new Error(msg);
    }
    return parsed || { ok: true };
  }

  async function publishSimulator(payload) {
    return invokePublisher(Object.assign({ action: 'publish' }, payload));
  }

  async function deleteSimulator(courseId, simulatorId) {
    return invokePublisher({ action: 'delete', courseId, simulatorId });
  }

  async function updateSimulator(courseId, simulatorId, meta) {
    return invokePublisher({ action: 'update_simulator', courseId, simulatorId, meta });
  }

  async function createCourse(payload) {
    return invokePublisher(Object.assign({ action: 'create_course' }, payload));
  }

  async function updateCourse(payload) {
    return invokePublisher(Object.assign({ action: 'update_course' }, payload));
  }

  async function deleteCourse(courseId, force) {
    return invokePublisher({ action: 'delete_course', courseId, force: Boolean(force) });
  }

  async function deleteProfile(targetUserId) {
    return invokePublisher({ action: 'delete_profile', targetUserId: targetUserId || null });
  }

  async function resetProfilePassword(targetUserId, newPassword) {
    return invokePublisher({ action: 'reset_password', targetUserId, newPassword });
  }

  async function deleteMaterial(materialId) {
    return invokePublisher({ action: 'delete_material', materialId });
  }

  let supportsTelemetryRpc = true;

  function logUsageEvents(events, useKeepalive) {
    if (!supportsTelemetryRpc || navigator.onLine === false || !Array.isArray(events) || events.length === 0) return;
    if (useKeepalive && cachedAccessToken) {
      try {
        fetch(`${SUPABASE_URL}/rest/v1/rpc/log_usage_events`, {
          method: 'POST',
          keepalive: true,
          headers: {
            'Content-Type': 'application/json',
            apikey: SUPABASE_KEY,
            Authorization: `Bearer ${cachedAccessToken}`,
          },
          body: JSON.stringify({ p_events: events }),
        }).catch(function () {});
      } catch (e) {}
      return;
    }
    try {
      client.rpc('log_usage_events', { p_events: events }).then(function (res) {
        if (res && res.error && /log_usage_events|does not exist|schema cache|404/i.test(res.error.message || '')) {
          supportsTelemetryRpc = false;
        }
      }).catch(function () {});
    } catch (e) {}
  }

  async function fetchUsageEvents(days, limit) {
    if (!supportsTelemetryRpc || navigator.onLine === false) return [];
    try {
      const { data, error } = await client.rpc('get_admin_usage_events', {
        p_days: Number(days) || 14,
        p_limit: Number(limit) || 1500,
      });
      if (error) {
        if (/get_admin_usage_events|does not exist|schema cache|404/i.test(error.message || '')) {
          supportsTelemetryRpc = false;
        }
        return [];
      }
      return Array.isArray(data) ? data : [];
    } catch (e) {
      return [];
    }
  }

  window.PortalDB = {
    client,
    normalizeUsername,
    usernameToEmail,
    getPublicProfiles,
    getAllProfilesForAdmin,
    getSession,
    getMyProfile,
    signInProfile,
    signUpProfile,
    updateMyProfile,
    signOut,
    fetchAdminOverview,
    publishSimulator,
    deleteSimulator,
    updateSimulator,
    createCourse,
    updateCourse,
    deleteCourse,
    deleteProfile,
    resetProfilePassword,
    deleteMaterial,
    pingPresence,
    leavePresence,
    getRecentPresence,
    logPulseEvent,
    logUsageEvents,
    fetchUsageEvents,
  };
})();
