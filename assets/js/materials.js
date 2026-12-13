(function () {
  'use strict';

  const BUCKET = 'materials';
  const MAX_SIZE_BYTES = 50 * 1024 * 1024; // 50 MB

  const AUDIO_EXTS = ['m4a', 'mp3', 'wav', 'ogg', 'opus', 'aac', 'flac', 'webm'];

  const ALLOWED_EXTS = {
    powerpoint: ['pdf', 'pptx', 'ppt', 'odp', 'docx', 'doc', 'odt', 'rtf'].concat(AUDIO_EXTS),
    resumos: ['pdf', 'html', 'htm', 'docx', 'doc', 'odt', 'rtf'].concat(AUDIO_EXTS),
    testes: ['pdf', 'docx', 'doc', 'odt', 'rtf'],
    exame: ['pdf', 'docx', 'doc', 'odt', 'rtf'],
  };

  const SELECT_WITH_AUDIO = 'id, course_id, section, grupo, titulo, filename, file_ext, mime_type, size_bytes, storage_path, external_url, content_hash, linked_material_id, uploaded_by, author_name, created_at';
  const SELECT_WITH_HASH = 'id, course_id, section, grupo, titulo, filename, file_ext, mime_type, size_bytes, storage_path, external_url, content_hash, uploaded_by, author_name, created_at';
  const SELECT_WITH_LINK = 'id, course_id, section, grupo, titulo, filename, file_ext, mime_type, size_bytes, storage_path, external_url, uploaded_by, author_name, created_at';
  const SELECT_WITH_AUTHOR = 'id, course_id, section, grupo, titulo, filename, file_ext, mime_type, size_bytes, storage_path, uploaded_by, author_name, created_at';
  const SELECT_LEGACY = 'id, course_id, section, grupo, titulo, filename, file_ext, mime_type, size_bytes, storage_path, uploaded_by, created_at';

  let supportsLinkedMaterialColumn = true;
  let supportsContentHashColumn = true;
  let supportsExternalUrlColumn = true;
  let supportsAuthorColumn = true;
  let supportsVotesTable = true;

  function getMaterialSelect() {
    if (supportsLinkedMaterialColumn && supportsContentHashColumn && supportsAuthorColumn && supportsExternalUrlColumn) return SELECT_WITH_AUDIO;
    if (supportsContentHashColumn && supportsAuthorColumn && supportsExternalUrlColumn) return SELECT_WITH_HASH;
    if (supportsAuthorColumn && supportsExternalUrlColumn) return SELECT_WITH_LINK;
    if (supportsAuthorColumn) return SELECT_WITH_AUTHOR;
    return SELECT_LEGACY;
  }

  const U = window.PortalUtils || {};
  const escapeHtml = U.escapeHtml || function (v) { return String(v == null ? '' : v).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;').replace(/'/g, '&#39;'); };
  const safeGet = U.safeGet || function (k) { try { return localStorage.getItem(k); } catch (e) { return null; } };
  const safeSet = U.safeSet || function (k, v) { try { localStorage.setItem(k, v); } catch (e) {} };

  function getExt(filename) {
    const m = String(filename || '').toLowerCase().match(/\.([a-z0-9]+)$/);
    return m ? m[1] : '';
  }

  function sanitizeStorageName(rawName) {
    const ext = getExt(rawName) || 'bin';
    const stem = String(rawName || 'ficheiro').replace(/\.[^.]+$/, '');
    const clean = stem
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-zA-Z0-9._-]+/g, '_')
      .replace(/^[_.-]+|[_.-]+$/g, '')
      .replace(/_{2,}/g, '_')
      .slice(0, 80);
    return `${clean || 'ficheiro'}.${ext}`;
  }

  function cleanDisplayTitle(rawName) {
    const stem = String(rawName || '').replace(/\.[^.]+$/, '').trim();
    const numPrefix = stem.match(/^(\d+)[_\-\s]+(.+)$/);
    if (numPrefix) {
      const rest = numPrefix[2].replace(/_/g, ' ').replace(/\s+/g, ' ').trim();
      return `${numPrefix[1]} · ${rest}`;
    }
    return stem.replace(/_/g, ' ').replace(/\s+/g, ' ').trim() || rawName;
  }

  function formatBytes(bytes) {
    if (typeof bytes !== 'number' || !isFinite(bytes) || bytes <= 0) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1).replace('.', ',')} KB`;
    return `${(bytes / (1024 * 1024)).toFixed(2).replace('.', ',')} MB`;
  }

  const formatDatePt = U.formatDatePt;

  function normalizeExternalUrl(raw) {
    let str = String(raw || '').trim();
    if (!str) return null;
    if (!/^[a-zA-Z][a-zA-Z0-9+.-]*:/.test(str)) {
      if (/^[a-zA-Z0-9-]+(\.[a-zA-Z0-9-]+)+([/?#].*)?$/.test(str)) {
        str = 'https://' + str;
      } else {
        return null;
      }
    }
    try {
      const u = new URL(str);
      if (u.protocol !== 'http:' && u.protocol !== 'https:') return null;
      if (!u.hostname || !u.hostname.includes('.')) return null;
      const href = u.href;
      if (href.length > 2000) return null;
      const host = u.hostname.replace(/^www\./i, '').toLowerCase();
      let provider = host;
      let badgeLabel = 'LINK';
      let badgeCls = 'badge-ext-link';
      if (host === 'docs.google.com') {
        if (/^\/document\//i.test(u.pathname)) { provider = 'Google Docs'; badgeLabel = 'DOCS'; badgeCls = 'badge-ext-doc'; }
        else if (/^\/presentation\//i.test(u.pathname)) { provider = 'Google Slides'; badgeLabel = 'SLIDES'; badgeCls = 'badge-ext-ppt'; }
        else if (/^\/spreadsheets\//i.test(u.pathname)) { provider = 'Google Sheets'; badgeLabel = 'SHEETS'; badgeCls = 'badge-ext-sheets'; }
        else if (/^\/forms\//i.test(u.pathname)) { provider = 'Google Forms'; badgeLabel = 'FORMS'; badgeCls = 'badge-ext-link'; }
        else { provider = 'Google Docs'; badgeLabel = 'DOCS'; badgeCls = 'badge-ext-doc'; }
      } else if (host === 'drive.google.com') {
        provider = 'Google Drive'; badgeLabel = 'DRIVE'; badgeCls = 'badge-ext-drive';
      } else if (host === 'notion.so' || host.endsWith('.notion.site')) {
        provider = 'Notion'; badgeLabel = 'NOTION'; badgeCls = 'badge-ext-link';
      } else if (host === 'onedrive.live.com' || host.endsWith('.sharepoint.com') || host === '1drv.ms') {
        provider = 'OneDrive'; badgeLabel = 'LINK'; badgeCls = 'badge-ext-doc';
      } else if (host === 'canva.com' || host.endsWith('.canva.com')) {
        provider = 'Canva'; badgeLabel = 'CANVA'; badgeCls = 'badge-ext-ppt';
      } else if (host === 'youtube.com' || host === 'youtu.be' || host === 'm.youtube.com') {
        provider = 'YouTube'; badgeLabel = 'VÍDEO'; badgeCls = 'badge-ext-pdf';
      }
      return { url: href, hostname: host, provider, badgeLabel, badgeCls };
    } catch (e) {
      return null;
    }
  }

  function isLinkMaterial(item) {
    return Boolean(item && (String(item.file_ext || '').toLowerCase() === 'link' || item.external_url));
  }

  function isAudioExt(ext) {
    return AUDIO_EXTS.includes(String(ext || '').toLowerCase());
  }

  function isAudioMaterial(item) {
    return Boolean(item && !isLinkMaterial(item) && isAudioExt(item.file_ext));
  }

  function getExtBadgeInfo(ext, item) {
    const e = String(ext || '').toLowerCase();
    if (e === 'link' || (item && item.external_url)) {
      const info = normalizeExternalUrl(item && (item.external_url || item.filename));
      if (info) return { label: info.badgeLabel, cls: info.badgeCls };
      return { label: 'LINK', cls: 'badge-ext-link' };
    }
    if (isAudioExt(e)) return { label: e.toUpperCase(), cls: 'badge-ext-audio' };
    if (e === 'pdf') return { label: 'PDF', cls: 'badge-ext-pdf' };
    if (e === 'pptx' || e === 'ppt' || e === 'odp') return { label: e.toUpperCase(), cls: 'badge-ext-ppt' };
    if (e === 'docx' || e === 'doc' || e === 'odt' || e === 'rtf') return { label: e.toUpperCase(), cls: 'badge-ext-doc' };
    if (e === 'html' || e === 'htm') return { label: 'HTML', cls: 'badge-ext-html' };
    return { label: e.toUpperCase() || 'DOC', cls: 'badge-tipo-oficial' };
  }

  function guessMimeType(ext, fileType) {
    if (ext === 'm4a') return 'audio/mp4';
    if (fileType && fileType !== 'application/octet-stream') return fileType;
    if (ext === 'pdf') return 'application/pdf';
    if (ext === 'pptx') return 'application/vnd.openxmlformats-officedocument.presentationml.presentation';
    if (ext === 'ppt') return 'application/vnd.ms-powerpoint';
    if (ext === 'odp') return 'application/vnd.oasis.opendocument.presentation';
    if (ext === 'docx') return 'application/vnd.openxmlformats-officedocument.wordprocessingml.document';
    if (ext === 'doc') return 'application/msword';
    if (ext === 'odt') return 'application/vnd.oasis.opendocument.text';
    if (ext === 'rtf') return 'application/rtf';
    if (ext === 'html' || ext === 'htm') return 'text/html';
    if (ext === 'mp3') return 'audio/mpeg';
    if (ext === 'wav') return 'audio/wav';
    if (ext === 'ogg') return 'audio/ogg';
    if (ext === 'opus') return 'audio/opus';
    if (ext === 'aac') return 'audio/aac';
    if (ext === 'flac') return 'audio/flac';
    if (ext === 'webm') return 'audio/webm';
    return 'application/octet-stream';
  }

  async function fetchMaterialVotes() {
    if (!window.PortalDB || !supportsVotesTable) return [];
    const client = window.PortalDB.client;
    const pageSize = 1000;
    const all = [];
    for (let page = 0; page < 10; page++) {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      const { data, error } = await client
        .from('material_votes')
        .select('material_id, user_id')
        .range(from, to);
      if (error) {
        if (/material_votes|does not exist|schema cache/i.test(error.message || '')) {
          supportsVotesTable = false;
          return [];
        }
        console.warn('Aviso ao carregar votos de materiais:', error.message);
        return all;
      }
      const chunk = Array.isArray(data) ? data : [];
      if (chunk.length === 0) break;
      all.push.apply(all, chunk);
      if (chunk.length < pageSize) break;
    }
    return all;
  }

  async function toggleMaterialVote(materialId, userId, currentlyVoted) {
    if (!window.PortalDB || !userId || !materialId) return false;
    if (!supportsVotesTable) {
      throw new Error('Executa "supabase/sql/fase6_extras_v25.sql" no Supabase para ativar o botão Útil 👍.');
    }
    const client = window.PortalDB.client;
    if (currentlyVoted) {
      const { error } = await client
        .from('material_votes')
        .delete()
        .eq('material_id', materialId)
        .eq('user_id', userId);
      if (error) throw error;
      return false;
    }
    const { error } = await client
      .from('material_votes')
      .upsert({ material_id: materialId, user_id: userId }, { onConflict: 'material_id,user_id', ignoreDuplicates: true });
    if (error) {
      if (/material_votes|does not exist|schema cache/i.test(error.message || '')) {
        supportsVotesTable = false;
        throw new Error('Executa "supabase/sql/fase6_extras_v25.sql" no Supabase para ativar o botão Útil 👍.');
      }
      throw error;
    }
    return true;
  }

  const SEC_LABEL_MAP = {
    powerpoint: 'PowerPoint',
    resumos: 'Resumos',
    testes: 'Testes de Treino',
    exame: 'Exame Final de Treino',
  };

  function normFileKey(rawName) {
    return String(rawName || '')
      .trim()
      .toLowerCase()
      .replace(/\.[a-z0-9]{1,8}$/i, '')
      .replace(/\s*\(\d+\)\s*$/g, '')
      .replace(/\s*[-_]\s*(?:c[oó]pia|copy)(?:\s*\d+)?\s*$/i, '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, ' ')
      .trim();
  }

  function normUrlKey(rawUrl) {
    const s = String(rawUrl || '').trim();
    if (!s) return '';
    try {
      const u = new URL(s);
      const base = `${u.protocol.toLowerCase()}//${u.host.toLowerCase()}${u.pathname}${u.search}${u.hash}`;
      return base.replace(/\/+$/, '');
    } catch (e) {
      return s.replace(/\/+$/, '');
    }
  }

  async function computeFileSha256(file) {
    if (!file || !window.crypto || !window.crypto.subtle || typeof window.crypto.subtle.digest !== 'function') {
      return null;
    }
    try {
      const buf = await file.arrayBuffer();
      const digest = await window.crypto.subtle.digest('SHA-256', buf);
      const bytes = new Uint8Array(digest);
      let hex = '';
      for (let i = 0; i < bytes.length; i++) {
        hex += bytes[i].toString(16).padStart(2, '0');
      }
      return hex;
    } catch (e) {
      return null;
    }
  }

  async function fetchCourseMaterialsLive(courseId, fallbackItems) {
    const fb = Array.isArray(fallbackItems) ? fallbackItems : [];
    if (!window.PortalDB || !courseId || navigator.onLine === false) return fb;
    try {
      let res = await window.PortalDB.client
        .from('materials')
        .select(getMaterialSelect())
        .eq('course_id', courseId);
      if (res.error && supportsLinkedMaterialColumn && /linked_material_id|column|schema cache/i.test(res.error.message || '')) {
        supportsLinkedMaterialColumn = false;
        res = await window.PortalDB.client
          .from('materials')
          .select(getMaterialSelect())
          .eq('course_id', courseId);
      }
      if (res.error && supportsContentHashColumn && /content_hash|column|schema cache/i.test(res.error.message || '')) {
        supportsContentHashColumn = false;
        res = await window.PortalDB.client
          .from('materials')
          .select(getMaterialSelect())
          .eq('course_id', courseId);
      }
      if (!res.error && Array.isArray(res.data)) {
        return res.data;
      }
    } catch (e) {}
    return fb;
  }

  function formatCleanDbDupError(rawMsg) {
    const m = String(rawMsg || '').match(/DUPLICATE_MATERIAL:\s*(.+)/i);
    if (m && m[1]) return m[1].trim();
    if (/idx_materials_unique_content_hash|duplicate key value/i.test(String(rawMsg || ''))) {
      return 'Este ficheiro já existe nesta secção (conteúdo idêntico).';
    }
    return '';
  }

  function analyzeFileDuplicate({ file, contentHash, titulo, section, courseItems }) {
    const list = Array.isArray(courseItems) ? courseItems : [];
    const fnKey = normFileKey(file && file.name);
    const titleKey = normFileKey(titulo || (file && cleanDisplayTitle(file.name)));
    const fSize = Number(file && file.size) || 0;
    const fHash = contentHash ? String(contentHash).toLowerCase() : '';

    const sameSec = [];
    const otherSec = [];
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!m || isLinkMaterial(m)) continue;
      if (m.section === section) sameSec.push(m);
      else otherSec.push(m);
    }

    // 1. Bloqueio forte na mesma secção: SHA-256 idêntico (mesmo se o ficheiro foi renomeado!)
    if (fHash) {
      const byHash = sameSec.find(function (m) {
        return m.content_hash && String(m.content_hash).toLowerCase() === fHash;
      });
      if (byHash) {
        const who = byHash.author_name || 'Colega';
        return {
          blocked: true,
          reason: `conteúdo idêntico a "${byHash.titulo || byHash.filename}" (por ${who})`,
          match: byHash,
        };
      }
    }

    // 2. Bloqueio forte na mesma secção: nome normalizado + tamanho exato (cobre ficheiros antigos sem hash)
    if (fnKey && fSize > 0) {
      const byNameSize = sameSec.find(function (m) {
        return Number(m.size_bytes) === fSize && normFileKey(m.filename) === fnKey;
      });
      if (byNameSize) {
        const who = byNameSize.author_name || 'Colega';
        return {
          blocked: true,
          reason: `já carregado por ${who} ("${byNameSize.titulo || byNameSize.filename}")`,
          match: byNameSize,
        };
      }
    }

    // 3. Aviso suave: conteúdo idêntico (hash ou nome+tamanho) noutra secção da mesma cadeira
    const crossSec = otherSec.find(function (m) {
      if (fHash && m.content_hash && String(m.content_hash).toLowerCase() === fHash) return true;
      return Boolean(fnKey && fSize > 0 && Number(m.size_bytes) === fSize && normFileKey(m.filename) === fnKey);
    });
    if (crossSec) {
      const secLbl = SEC_LABEL_MAP[crossSec.section] || crossSec.section;
      const who = crossSec.author_name || 'Colega';
      return {
        blocked: false,
        warning: `Ficheiro igual já existe em ${secLbl} (por ${who}). Confirma se queres duplicar aqui.`,
        match: crossSec,
      };
    }

    // 4. Aviso suave: mesmo nome ou título na mesma secção mas tamanho/conteúdo diferente (possível versão atualizada)
    const similarName = sameSec.find(function (m) {
      const mFn = normFileKey(m.filename);
      const mTit = normFileKey(m.titulo);
      return (fnKey && mFn && mFn === fnKey) || (titleKey && mTit && mTit === titleKey);
    });
    if (similarName) {
      const who = similarName.author_name || 'Colega';
      return {
        blocked: false,
        warning: `Já existe "${similarName.titulo || similarName.filename}" (por ${who}, ${formatBytes(similarName.size_bytes)}). Confirma se é uma versão atualizada.`,
        match: similarName,
      };
    }

    return null;
  }

  function analyzeLinkDuplicate({ url, section, courseItems }) {
    const list = Array.isArray(courseItems) ? courseItems : [];
    const targetUrl = normUrlKey(url);
    if (!targetUrl) return null;
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      if (!m || !isLinkMaterial(m)) continue;
      if (m.section === section && normUrlKey(m.external_url) === targetUrl) {
        const who = m.author_name || 'Colega';
        return {
          blocked: true,
          reason: `Este link já existe nesta secção ("${m.titulo}", por ${who}).`,
          match: m,
        };
      }
    }
    return null;
  }

  async function fetchAllMaterials() {
    if (!window.PortalDB) return [];
    const client = window.PortalDB.client;
    const pageSize = 1000;
    const all = [];

    for (let page = 0; page < 10; page++) {
      const from = page * pageSize;
      const to = from + pageSize - 1;
      let res = await client
        .from('materials')
        .select(getMaterialSelect())
        .order('created_at', { ascending: true })
        .range(from, to);

      if (res.error && supportsLinkedMaterialColumn && /linked_material_id|column|schema cache/i.test(res.error.message || '')) {
        supportsLinkedMaterialColumn = false;
        res = await window.PortalDB.client
          .from('materials')
          .select(getMaterialSelect())
          .order('created_at', { ascending: false })
          .range(from, to);
      }
      if (res.error && supportsContentHashColumn && /content_hash|column|schema cache/i.test(res.error.message || '')) {
        supportsContentHashColumn = false;
        res = await window.PortalDB.client
          .from('materials')
          .select(getMaterialSelect())
          .order('created_at', { ascending: false })
          .range(from, to);
      }
      if (res.error && supportsExternalUrlColumn && /external_url/i.test(res.error.message || '')) {
        supportsExternalUrlColumn = false;
        res = await client
          .from('materials')
          .select(getMaterialSelect())
          .order('created_at', { ascending: true })
          .range(from, to);
      }

      if (res.error && supportsAuthorColumn && /author_name/i.test(res.error.message || '')) {
        supportsAuthorColumn = false;
        res = await client
          .from('materials')
          .select(getMaterialSelect())
          .order('created_at', { ascending: true })
          .range(from, to);
      }

      if (res.error) {
        if (/relation .* does not exist|could not find the table/i.test(res.error.message || '')) {
          console.warn('Tabela public.materials ainda não criada no Supabase.');
          return [];
        }
        throw res.error;
      }

      const chunk = Array.isArray(res.data) ? res.data : [];
      if (chunk.length === 0) break;
      all.push.apply(all, chunk);
      if (chunk.length < pageSize) break;
    }

    return all;
  }

  async function uploadSingleMaterial({ file, courseId, section, grupo, titulo, userId, authorName, contentHash, linkedMaterialId, skipLiveCheck }) {
    const ext = getExt(file.name);
    const allowed = ALLOWED_EXTS[section] || [];
    if (!allowed.includes(ext)) {
      throw new Error(`Formato ".${ext || '?'}" não permitido em ${SEC_LABEL_MAP[section] || section}.`);
    }
    if (file.size > MAX_SIZE_BYTES) {
      throw new Error(`"${file.name}" excede o limite de 50 MB.`);
    }

    const finalHash = contentHash !== undefined ? contentHash : (await computeFileSha256(file));

    // Verificação em tempo real contra a BD ANTES de enviar bytes para o Storage
    if (!skipLiveCheck) {
      const liveItems = await fetchCourseMaterialsLive(courseId, []);
      const dupCheck = analyzeFileDuplicate({
        file,
        contentHash: finalHash,
        titulo,
        section,
        courseItems: liveItems,
      });
      if (dupCheck && dupCheck.blocked) {
        throw new Error(`Duplicado bloqueado (${dupCheck.reason}).`);
      }
    }

    const client = window.PortalDB.client;
    const rand = Math.random().toString(36).slice(2, 8);
    const safeName = sanitizeStorageName(file.name);
    const storagePath = `${courseId}/${section}/${Date.now()}_${rand}_${safeName}`;
    const mimeType = guessMimeType(ext, file.type);

    const { error: uploadErr } = await client.storage
      .from(BUCKET)
      .upload(storagePath, file, {
        contentType: mimeType,
        upsert: false,
      });

    if (uploadErr) {
      throw new Error(`Upload falhou (${file.name}): ${uploadErr.message}`);
    }

    const payload = {
      course_id: courseId,
      section,
      grupo: String(grupo || 'Geral').trim() || 'Geral',
      titulo: String(titulo || cleanDisplayTitle(file.name)).trim(),
      filename: file.name,
      file_ext: ext,
      mime_type: mimeType,
      size_bytes: file.size || 0,
      storage_path: storagePath,
      uploaded_by: userId || null,
    };
    if (supportsContentHashColumn && finalHash) {
      payload.content_hash = finalHash;
    }
    if (supportsLinkedMaterialColumn && isAudioExt(ext) && linkedMaterialId) {
      payload.linked_material_id = linkedMaterialId;
    }
    if (supportsAuthorColumn && authorName) {
      payload.author_name = authorName;
    }

    let { data: row, error: dbErr } = await client
      .from('materials')
      .insert(payload)
      .select(getMaterialSelect())
      .single();

    if (dbErr && supportsLinkedMaterialColumn && /linked_material_id|column|schema cache/i.test(dbErr.message || '')) {
      supportsLinkedMaterialColumn = false;
      delete payload.linked_material_id;
      const retryLink = await client
        .from('materials')
        .insert(payload)
        .select(getMaterialSelect())
        .single();
      row = retryLink.data;
      dbErr = retryLink.error;
    }
    if (dbErr && supportsContentHashColumn && /content_hash|column|schema cache/i.test(dbErr.message || '')) {
      supportsContentHashColumn = false;
      delete payload.content_hash;
      const retry = await client
        .from('materials')
        .insert(payload)
        .select(getMaterialSelect())
        .single();
      row = retry.data;
      dbErr = retry.error;
    }

    if (dbErr) {
      await client.storage.from(BUCKET).remove([storagePath]);
      const cleanDup = formatCleanDbDupError(dbErr.message);
      if (cleanDup || dbErr.code === '23505') {
        throw new Error(cleanDup || 'Este ficheiro já existe nesta secção.');
      }
      if (isAudioExt(ext) && /materials_file_ext_check|file_ext/i.test(dbErr.message || '')) {
        throw new Error('Executa "supabase/sql/fase22_audios_materiais_v413.sql" no Supabase SQL Editor para ativar áudios.');
      }
      throw new Error(`Erro ao registar "${file.name}": ${dbErr.message}`);
    }

    return row;
  }

  async function createExternalLinkMaterial({ url, courseId, section, grupo, titulo, userId, authorName }) {
    const norm = normalizeExternalUrl(url);
    if (!norm) {
      throw new Error('Link inválido. Cola um endereço válido (ex.: https://docs.google.com/...).');
    }
    const cleanTitle = String(titulo || '').trim().slice(0, 160);
    if (!cleanTitle) {
      throw new Error('Indica um título para o link.');
    }
    const cleanGroup = String(grupo || 'Geral').trim().slice(0, 80) || 'Geral';
    const liveItems = await fetchCourseMaterialsLive(courseId, []);
    const linkDup = analyzeLinkDuplicate({ url: norm.url, section, courseItems: liveItems });
    if (linkDup && linkDup.blocked) {
      throw new Error(linkDup.reason);
    }
    const rand = Math.random().toString(36).slice(2, 8);
    const payload = {
      course_id: courseId,
      section,
      grupo: cleanGroup,
      titulo: cleanTitle,
      filename: norm.hostname,
      file_ext: 'link',
      mime_type: 'text/uri-list',
      size_bytes: 0,
      storage_path: `link/${courseId}/${section}/${Date.now()}_${rand}`,
      external_url: norm.url,
      uploaded_by: userId || null,
    };
    if (supportsAuthorColumn && authorName) {
      payload.author_name = authorName;
    }

    const { data: row, error } = await window.PortalDB.client
      .from('materials')
      .insert(payload)
      .select(getMaterialSelect())
      .single();

    if (error) {
      const msg = error.message || '';
      const cleanDup = formatCleanDbDupError(msg);
      if (cleanDup || error.code === '23505') {
        throw new Error(cleanDup || 'Este link já existe nesta secção.');
      }
      if (/external_url|materials_file_ext_check|file_ext|schema cache/i.test(msg)) {
        throw new Error('Executa "supabase/sql/fase14_external_links_v44.sql" no Supabase SQL Editor para ativar links externos.');
      }
      throw new Error(`Erro ao guardar link: ${msg}`);
    }
    return row;
  }

  async function updateMaterialMeta(id, patch) {
    const payload = {
      titulo: String(patch.titulo || '').trim(),
      grupo: String(patch.grupo || 'Geral').trim() || 'Geral',
    };
    if (typeof patch.course_id === 'string' && patch.course_id.trim()) {
      payload.course_id = patch.course_id.trim();
    }
    if (typeof patch.section === 'string' && ['powerpoint', 'resumos', 'testes', 'exame'].includes(patch.section)) {
      payload.section = patch.section;
    }
    if (supportsExternalUrlColumn && typeof patch.external_url === 'string' && patch.external_url.trim()) {
      const normUrl = normalizeExternalUrl(patch.external_url);
      if (!normUrl) throw new Error('Link inválido. Usa um endereço http:// ou https:// válido.');
      payload.external_url = normUrl.url;
      payload.filename = normUrl.hostname;
    }
    if (supportsAuthorColumn && typeof patch.author_name === 'string' && patch.author_name.trim()) {
      payload.author_name = patch.author_name.trim();
    }
    if (supportsLinkedMaterialColumn && patch.linked_material_id !== undefined) {
      payload.linked_material_id = patch.linked_material_id || null;
    }
    if (patch.uploaded_by !== undefined) {
      payload.uploaded_by = patch.uploaded_by || null;
    }
    const { data, error } = await window.PortalDB.client
      .from('materials')
      .update(payload)
      .eq('id', id)
      .select(getMaterialSelect())
      .single();
    if (error) throw error;
    return data;
  }

  async function renameMaterialGroup(courseId, section, oldGroup, newGroup) {
    const cleanOld = String(oldGroup || 'Geral').trim() || 'Geral';
    const cleanNew = String(newGroup || '').trim().slice(0, 80);
    if (!cleanNew) throw new Error('O nome da categoria não pode ficar vazio.');
    if (cleanNew === cleanOld) return 0;

    const client = window.PortalDB.client;
    const rpcRes = await client.rpc('rename_material_group', {
      p_course_id: courseId,
      p_section: section,
      p_old_group: cleanOld,
      p_new_group: cleanNew,
    });

    if (!rpcRes.error) {
      return Number(rpcRes.data) || 0;
    }

    // Fallback se a RPC fase11 ainda não tiver sido executada no Supabase (funciona de imediato para MOD e pastas próprias)
    if (/rename_material_group|does not exist|schema cache|404/i.test(rpcRes.error.message || '')) {
      let query = client
        .from('materials')
        .update({ grupo: cleanNew })
        .eq('course_id', courseId)
        .eq('section', section);

      if (cleanOld === 'Geral') {
        query = query.or('grupo.eq.Geral,grupo.is.null');
      } else {
        query = query.eq('grupo', cleanOld);
      }

      const { data, error } = await query.select('id');
      if (error) throw error;
      if (!data || data.length === 0) {
        throw new Error('Sem permissão para renomear ficheiros de outros colegas. Executa "fase11_rename_group_v35.sql" no Supabase.');
      }
      return data.length;
    }

    throw rpcRes.error;
  }

  async function deleteMaterial(item) {
    if (window.PortalDB && typeof window.PortalDB.deleteMaterial === 'function') {
      try {
        await window.PortalDB.deleteMaterial(item.id);
        return;
      } catch (efErr) {
        if (!/HTTP 40[045]|ação|action/i.test((efErr && efErr.message) || '')) {
          throw efErr;
        }
      }
    }
    const client = window.PortalDB.client;
    const { error: dbErr } = await client
      .from('materials')
      .delete()
      .eq('id', item.id);
    if (dbErr) throw dbErr;
    if (item.storage_path && !String(item.storage_path).startsWith('link/')) {
      await client.storage.from(BUCKET).remove([item.storage_path]).catch(function () {});
    }
  }

  async function downloadMaterialFile(item, showToast) {
    try {
      const fname = item.filename || `${item.titulo}.${item.file_ext}`;
      if (showToast) showToast(`A preparar "${fname}"...`);
      const { data: signed, error: signErr } = await window.PortalDB.client.storage
        .from(BUCKET)
        .createSignedUrl(item.storage_path, 60, { download: fname });
      if (!signErr && signed && signed.signedUrl) {
        const a = document.createElement('a');
        a.href = signed.signedUrl;
        a.download = fname;
        a.rel = 'noopener';
        document.body.appendChild(a);
        a.click();
        document.body.removeChild(a);
        return;
      }
      const { data: blob, error } = await window.PortalDB.client.storage
        .from(BUCKET)
        .download(item.storage_path);
      if (error || !blob) throw error || signErr || new Error('Ficheiro indisponível.');
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = fname;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(function () { URL.revokeObjectURL(url); }, 3000);
    } catch (err) {
      if (showToast) showToast(err.message || 'Erro ao descarregar ficheiro.');
    }
  }

  function renderMaterialsSection(container, ctx) {
    // ctx: { course, section, items, isAdmin, userId, authorName, onChange, showToast }
    const allowed = ALLOWED_EXTS[ctx.section] || ['pdf'];
    const acceptAttr = allowed.map(function (e) { return '.' + e; }).join(',');
    const sectionName = ctx.section === 'powerpoint' ? 'PowerPoint' : 'Resumos';
    const formatHint = ctx.section === 'powerpoint' ? 'PDF, PPTX, Word, Áudio (M4A/MP3/WAV) ou Link' : 'PDF, HTML, Word, Áudio (M4A/MP3/WAV) ou Link';
    const canUpload = Boolean(ctx.userId);

    const defaultDir = window.PortalPrefs && window.PortalPrefs.loadPrefs().defaultOrder === 'desc' ? 'desc' : 'asc';
    const localState = {
      search: '',
      orderDir: defaultDir,
      onlyFavs: false,
      onlyUnseen: false,
      sortByVotes: false,
      queue: [], // { file, titulo, ext }
      batchGrupo: '',
      pendingAudioTargetId: null,
      uploading: false,
      progressDone: 0,
      progressTotal: 0,
      error: '',
    };

    const favSet = ctx.matFavorites instanceof Set ? ctx.matFavorites : new Set();
    const seenSet = ctx.matSeen instanceof Set ? ctx.matSeen : new Set();
    const votesList = Array.isArray(ctx.materialVotes) ? ctx.materialVotes : [];
    const votesByMat = new Map();
    const myVotes = new Set();
    for (let vi = 0; vi < votesList.length; vi++) {
      const v = votesList[vi];
      votesByMat.set(v.material_id, (votesByMat.get(v.material_id) || 0) + 1);
      if (ctx.userId && v.user_id === ctx.userId) myVotes.add(v.material_id);
    }

    function getExistingGroups() {
      const set = new Set();
      for (let i = 0; i < ctx.items.length; i++) {
        if (ctx.items[i].grupo) set.add(ctx.items[i].grupo);
      }
      return Array.from(set);
    }

    function getLinkableDocs() {
      return (ctx.items || [])
        .filter(function (m) { return m && !isAudioMaterial(m); })
        .slice()
        .sort(function (a, b) {
          return String(a.titulo || '').localeCompare(String(b.titulo || ''), 'pt', { numeric: true, sensitivity: 'base' });
        });
    }

    function guessLinkedDocId(audioFile) {
      const docs = getLinkableDocs();
      if (!docs.length || !audioFile) return '';
      const aKey = normFileKey(audioFile.name);
      if (!aKey || aKey.length < 3) return '';
      const exact = docs.find(function (d) {
        const dFn = normFileKey(d.filename);
        const dTi = normFileKey(d.titulo);
        return (dFn && dFn === aKey) || (dTi && dTi === aKey);
      });
      if (exact) return exact.id;
      const aTokens = aKey.split(' ').filter(function (t) { return t.length >= 2 || /^\d+$/.test(t); });
      if (!aTokens.length) return '';
      let bestId = '';
      let bestScore = 0;
      for (let i = 0; i < docs.length; i++) {
        const dKey = `${normFileKey(docs[i].filename)} ${normFileKey(docs[i].titulo)}`;
        let hits = 0;
        for (let j = 0; j < aTokens.length; j++) {
          if (dKey.includes(aTokens[j])) hits++;
        }
        const ratio = hits / aTokens.length;
        if (hits >= 2 && ratio >= 0.55 && hits > bestScore) {
          bestScore = hits;
          bestId = docs[i].id;
        }
      }
      return bestId;
    }

    async function addFilesToQueue(fileList, forcedParentId) {
      const arr = Array.from(fileList || []);
      if (!arr.length) return;
      const rejected = [];
      const candidates = [];

      for (let i = 0; i < arr.length; i++) {
        const f = arr[i];
        const ext = getExt(f.name);
        if (!allowed.includes(ext)) {
          rejected.push(f.name);
        } else if (f.size > MAX_SIZE_BYTES) {
          rejected.push(`${f.name} (>50 MB)`);
        } else {
          const audioFlag = isAudioExt(ext);
          const autoLinkId = audioFlag ? (forcedParentId || guessLinkedDocId(f)) : '';
          candidates.push({
            file: f,
            titulo: cleanDisplayTitle(f.name),
            ext,
            isAudio: audioFlag,
            linkedMaterialId: autoLinkId,
            contentHash: null,
            warning: '',
          });
        }
      }

      candidates.sort(function (a, b) {
        return a.file.name.localeCompare(b.file.name, 'pt', { numeric: true, sensitivity: 'base' });
      });

      const [liveItems, hashes] = await Promise.all([
        fetchCourseMaterialsLive(ctx.course.id, ctx.items),
        Promise.all(candidates.map(function (c) { return computeFileSha256(c.file); })),
      ]);

      const blockedDupes = [];
      const accepted = [];
      const seenBatchHashes = new Set();
      const seenBatchKeys = new Set();

      for (let i = 0; i < localState.queue.length; i++) {
        const q = localState.queue[i];
        if (q.contentHash) seenBatchHashes.add(q.contentHash);
        const qk = `${normFileKey(q.file.name)}:${Number(q.file.size) || 0}`;
        seenBatchKeys.add(qk);
      }

      for (let i = 0; i < candidates.length; i++) {
        const cand = candidates[i];
        cand.contentHash = hashes[i] || null;
        const bk = `${normFileKey(cand.file.name)}:${Number(cand.file.size) || 0}`;

        // 1. Repetido na fila/lote atual
        if ((cand.contentHash && seenBatchHashes.has(cand.contentHash)) || (cand.file.size > 0 && seenBatchKeys.has(bk))) {
          blockedDupes.push(`${cand.file.name} (repetido na fila)`);
          continue;
        }

        // 2. Comparar com a BD em tempo real (SHA-256 + nome normalizado/tamanho)
        const check = analyzeFileDuplicate({
          file: cand.file,
          contentHash: cand.contentHash,
          titulo: cand.titulo,
          section: ctx.section,
          courseItems: liveItems,
        });
        if (check && check.blocked) {
          blockedDupes.push(`${cand.file.name} (${check.reason})`);
          continue;
        }
        if (check && check.warning) {
          cand.warning = check.warning;
        }

        if (cand.contentHash) seenBatchHashes.add(cand.contentHash);
        seenBatchKeys.add(bk);
        accepted.push(cand);
      }

      if (forcedParentId && accepted.length > 0 && !localState.batchGrupo) {
        const parentDoc = (ctx.items || []).find(function (m) { return String(m.id) === String(forcedParentId); });
        if (parentDoc && parentDoc.grupo) localState.batchGrupo = parentDoc.grupo;
      }
      localState.queue = localState.queue.concat(accepted);
      const notes = [];
      if (rejected.length) {
        notes.push(`Ignorados (apenas ${formatHint}, máx. 50 MB): ${rejected.slice(0, 4).join(', ')}${rejected.length > 4 ? '...' : ''}`);
      }
      if (blockedDupes.length) {
        notes.push(
          blockedDupes.length === 1
            ? `Duplicado bloqueado: ${blockedDupes[0]}.`
            : `${blockedDupes.length} duplicados bloqueados: ${blockedDupes.slice(0, 3).join('; ')}${blockedDupes.length > 3 ? '...' : ''}.`
        );
      }
      localState.error = notes.join(' · ');
      render();
    }

    async function runBatchUpload() {
      if (!localState.queue.length || localState.uploading) return;
      const grupoInput = container.querySelector('#mat-batch-grupo');
      const grupo = (grupoInput ? grupoInput.value.trim() : localState.batchGrupo.trim()) || 'Geral';
      localState.batchGrupo = grupo;

      container.querySelectorAll('.mat-queue-title').forEach(function (inp) {
        const idx = parseInt(inp.getAttribute('data-qidx'), 10);
        if (!isNaN(idx) && localState.queue[idx]) {
          localState.queue[idx].titulo = inp.value.trim() || localState.queue[idx].titulo;
        }
      });

      localState.uploading = true;
      localState.progressDone = 0;
      localState.progressTotal = localState.queue.length;
      localState.error = '';
      render();

      const failed = [];
      const uploadedRows = [];

      for (let i = 0; i < localState.queue.length; i++) {
        const item = localState.queue[i];
        try {
          let itemGrupo = grupo;
          if (item.isAudio && item.linkedMaterialId) {
            const pDoc = (ctx.items || []).find(function (m) { return String(m.id) === String(item.linkedMaterialId); });
            if (pDoc && pDoc.grupo && (!grupo || grupo === 'Geral')) itemGrupo = pDoc.grupo;
          }
          const row = await uploadSingleMaterial({
            file: item.file,
            courseId: ctx.course.id,
            section: ctx.section,
            grupo: itemGrupo,
            titulo: item.titulo,
            userId: ctx.userId,
            authorName: ctx.authorName,
            contentHash: item.contentHash,
            linkedMaterialId: item.isAudio ? (item.linkedMaterialId || null) : null,
          });
          uploadedRows.push(row);
        } catch (err) {
          failed.push(`${item.file.name}: ${err.message}`);
        }
        localState.progressDone = i + 1;
        const bar = container.querySelector('#mat-upload-bar');
        const lbl = container.querySelector('#mat-upload-label');
        if (bar) bar.style.width = `${Math.round((localState.progressDone / localState.progressTotal) * 100)}%`;
        if (lbl) lbl.textContent = `A carregar ${localState.progressDone} de ${localState.progressTotal}...`;
      }

      localState.uploading = false;
      localState.queue = [];
      if (failed.length) {
        localState.error = `Alguns ficheiros falharam: ${failed.join(' | ')}`;
      }
      if (uploadedRows.length) {
        ctx.showToast(
          uploadedRows.length === 1
            ? '1 ficheiro carregado ✓'
            : `${uploadedRows.length} ficheiros carregados ✓`
        );
        ctx.onChange({ type: 'added', rows: uploadedRows });
      } else {
        render();
      }
    }

    function renderListOnly() {
      const listHost = container.querySelector('#mat-list-host');
      if (!listHost) return;

      const q = localState.search.trim().toLowerCase();
      const filtered = ctx.items.filter(function (item) {
        if (localState.onlyFavs && !favSet.has(String(item.id))) return false;
        if (localState.onlyUnseen && seenSet.has(String(item.id))) return false;
        if (!q) return true;
        return `${item.titulo} ${item.filename} ${item.grupo} ${item.file_ext} ${item.author_name || ''}`.toLowerCase().includes(q);
      });

      if (ctx.items.length === 0) {
        listHost.innerHTML = `
          <div class="empty-state empty-state-soon">
            <div class="empty-icon" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="${ctx.section === 'powerpoint' ? '#i-slides' : '#i-notes'}"></use></svg></div>
            <h2>Sem ${sectionName.toLowerCase()} em ${escapeHtml(ctx.course.sigla)}</h2>
            <p>Arrasta ficheiros (${formatHint}) para a zona acima para partilhares com a turma.</p>
          </div>
        `;
        return;
      }

      if (filtered.length === 0) {
        let emptyHeading = 'Nenhum ficheiro encontrado';
        let emptyDesc = `Nenhum resultado corresponde a "${escapeHtml(localState.search)}".`;
        if (!q) {
          if (localState.onlyFavs && localState.onlyUnseen) {
            emptyHeading = 'Sem materiais fixados por ver';
            emptyDesc = 'Não há ficheiros fixados que ainda estejam marcados como por ver.';
          } else if (localState.onlyFavs) {
            emptyHeading = 'Sem materiais fixados';
            emptyDesc = 'Clica na estrela (☆) junto a qualquer ficheiro para o fixar aqui.';
          } else if (localState.onlyUnseen) {
            emptyHeading = 'Tudo visto nesta secção ✓';
            emptyDesc = 'Já marcaste todos os materiais desta secção como vistos.';
          }
        }
        listHost.innerHTML = `
          <div class="empty-state">
            <div class="empty-icon" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-search"></use></svg></div>
            <h3>${emptyHeading}</h3>
            <p>${emptyDesc}</p>
          </div>
        `;
        return;
      }

      const groupsMap = new Map();
      for (let i = 0; i < filtered.length; i++) {
        const it = filtered[i];
        const g = it.grupo || 'Geral';
        if (!groupsMap.has(g)) groupsMap.set(g, []);
        groupsMap.get(g).push(it);
      }

      const dir = localState.orderDir === 'desc' ? -1 : 1;
      const groups = Array.from(groupsMap.entries()).sort(function (a, b) {
        if (a[0] === 'Geral') return -1;
        if (b[0] === 'Geral') return 1;
        return a[0].localeCompare(b[0], 'pt', { numeric: true, sensitivity: 'base' }) * dir;
      });

      const existingDetails = listHost.querySelectorAll('details.test-accordion[data-group-key]');
      let preservedOpen = null;
      if (existingDetails.length > 0) {
        preservedOpen = new Set();
        existingDetails.forEach(function (d) {
          if (d.open) preservedOpen.add(d.getAttribute('data-group-key'));
        });
      }

      // Identificar o material mais votado da secção (se tiver >= 1 voto)
      let topVotedId = null;
      let maxVotes = 0;
      for (let i = 0; i < ctx.items.length; i++) {
        const vc = votesByMat.get(ctx.items[i].id) || 0;
        if (vc > maxVotes) {
          maxVotes = vc;
          topVotedId = ctx.items[i].id;
        }
      }

      const accMode = (window.PortalPrefs && window.PortalPrefs.loadPrefs().accordionMode) || 'first';
      const expandAll = Boolean(q || localState.onlyFavs || localState.onlyUnseen);

      let html = '<div class="simulators-sections">';
      for (let g = 0; g < groups.length; g++) {
        const groupName = groups[g][0];
        const rawGroupItems = groups[g][1].slice().sort(function (a, b) {
          if (localState.sortByVotes) {
            const diff = (votesByMat.get(b.id) || 0) - (votesByMat.get(a.id) || 0);
            if (diff !== 0) return diff;
          }
          return a.titulo.localeCompare(b.titulo, 'pt', { numeric: true, sensitivity: 'base' }) * dir;
        });

        // Agrupar áudios associados por baixo do respetivo PowerPoint/Resumo pai
        const visibleIdsInGroup = new Set(rawGroupItems.map(function (x) { return String(x.id); }));
        const audiosByParent = new Map();
        const items = [];
        for (let ri = 0; ri < rawGroupItems.length; ri++) {
          const it = rawGroupItems[ri];
          const pid = it.linked_material_id ? String(it.linked_material_id) : '';
          if (isAudioMaterial(it) && pid && visibleIdsInGroup.has(pid)) {
            if (!audiosByParent.has(pid)) audiosByParent.set(pid, []);
            audiosByParent.get(pid).push(it);
          } else {
            items.push(it);
          }
        }

        const isGroupOpen = expandAll
          ? true
          : (preservedOpen !== null
            ? preservedOpen.has(groupName)
            : (accMode === 'all' || (accMode === 'first' && g === 0)));

        const allInGroup = (ctx.items || []).filter(function (x) {
          return (x.grupo || 'Geral') === groupName;
        });
        let firstCreatorId = null;
        let earliestMs = Infinity;
        for (let ai = 0; ai < allInGroup.length; ai++) {
          const ts = new Date(allInGroup[ai].created_at || 0).getTime() || 0;
          if (ts < earliestMs) {
            earliestMs = ts;
            firstCreatorId = allInGroup[ai].uploaded_by || null;
          }
        }
        const canRenameGroup = Boolean(
          ctx.isAdmin ||
          (ctx.userId && allInGroup.length > 0 && (
            firstCreatorId === ctx.userId ||
            allInGroup.every(function (x) { return x.uploaded_by === ctx.userId; })
          ))
        );

        html += `
          <details class="test-accordion" data-group-key="${escapeHtml(groupName)}" ${isGroupOpen ? 'open' : ''}>
            <summary class="test-accordion-summary">
              <div class="test-summary-left">
                <span class="test-chevron" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-chevron-right"></use></svg></span>
                <h3 class="test-summary-title">${escapeHtml(groupName)}</h3>
                ${canRenameGroup ? `<button type="button" class="group-rename-btn" data-mat-rename-group="${escapeHtml(groupName)}" title="Renomear categoria" aria-label="Renomear categoria ${escapeHtml(groupName)}"><svg class="icon" aria-hidden="true"><use href="#i-edit"></use></svg></button>` : ''}
              </div>
              <div class="test-summary-right">
                <span class="test-summary-count">${rawGroupItems.length} ${rawGroupItems.length === 1 ? 'ficheiro' : 'ficheiros'}</span>
              </div>
            </summary>
            <div class="test-accordion-body">
              <div class="simulators-list">
                ${items.map(function (it) {
                  const isLink = isLinkMaterial(it);
                  const isAudio = isAudioMaterial(it);
                  const linkInfo = isLink ? normalizeExternalUrl(it.external_url) : null;
                  const badge = getExtBadgeInfo(it.file_ext, it);
                  const openUrl = `material.html?id=${encodeURIComponent(it.id)}`;
                  const openSameTab = Boolean((window.PortalPWA && window.PortalPWA.isStandalone()) || (window.PortalPrefs && window.PortalPrefs.loadPrefs().openMatSameTab === true));
                  const targetBlankAttr = openSameTab ? '' : ' target="_blank" rel="noopener"';
                  const metaSizeOrHost = isLink
                    ? (linkInfo ? linkInfo.provider : (it.filename || 'Link externo'))
                    : formatBytes(it.size_bytes);
                  const isOwner = Boolean(ctx.userId && it.uploaded_by && it.uploaded_by === ctx.userId);
                  const canManage = Boolean(ctx.isAdmin || isOwner);
                  const isFav = favSet.has(String(it.id));
                  const isSeen = seenSet.has(String(it.id));
                  const voteCount = votesByMat.get(it.id) || 0;
                  const isVoted = myVotes.has(it.id);
                  const linkedAudios = audiosByParent.get(String(it.id)) || [];

                  const subAudiosHtml = linkedAudios.length > 0
                    ? `<div class="mat-audio-sublist">${linkedAudios.map(function (au) {
                        const auBadge = getExtBadgeInfo(au.file_ext, au);
                        const auOwner = Boolean(ctx.userId && au.uploaded_by && au.uploaded_by === ctx.userId);
                        const auCanManage = Boolean(ctx.isAdmin || auOwner);
                        const auVotes = votesByMat.get(au.id) || 0;
                        const auVoted = myVotes.has(au.id);
                        const withSlidesUrl = `material.html?id=${encodeURIComponent(it.id)}&audio=${encodeURIComponent(au.id)}`;
                        const soloAudioUrl = `material.html?id=${encodeURIComponent(au.id)}`;
                        return `
                          <div class="mat-audio-subrow" draggable="true" data-item-id="${escapeHtml(au.id)}" data-ref-type="${escapeHtml(ctx.section)}" data-ref-course="${escapeHtml(ctx.course.id)}" data-ref-sigla="${escapeHtml(ctx.course.sigla)}" data-ref-section="${escapeHtml(ctx.section)}" data-ref-title="${escapeHtml(au.titulo)}">
                            <div class="mat-audio-sub-lead">
                              <span class="mat-audio-branch" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-headphones"></use></svg></span>
                              <span class="badge ${auBadge.cls}">${escapeHtml(auBadge.label)}</span>
                              <div class="mat-audio-sub-info">
                                <span class="mat-audio-sub-title">${escapeHtml(au.titulo)}</span>
                                <span class="mat-audio-sub-meta">${escapeHtml(formatBytes(au.size_bytes))} · ${escapeHtml(formatDatePt(au.created_at))}${au.author_name ? ` · por ${escapeHtml(au.author_name)}` : ''}</span>
                              </div>
                            </div>
                            <div class="mat-audio-sub-actions">
                              <a class="btn btn-outline btn-xs mat-audio-play-slides" data-mat-open="${escapeHtml(au.id)}" href="${escapeHtml(withSlidesUrl)}"${targetBlankAttr} title="Abrir os slides com este áudio em baixo">Ouvir nos slides</a>
                              <a class="btn btn-ghost btn-xs" data-mat-open="${escapeHtml(au.id)}" href="${escapeHtml(soloAudioUrl)}"${targetBlankAttr} title="Abrir apenas o leitor de áudio">Ouvir</a>
                              ${supportsVotesTable ? `<button type="button" class="mat-vote-btn ${auVoted ? 'is-voted' : ''}" data-mat-vote="${escapeHtml(au.id)}" aria-pressed="${auVoted ? 'true' : 'false'}" title="${auVoted ? 'Remover voto Útil' : 'Marcar como Útil'}"><svg class="icon" aria-hidden="true"><use href="#i-thumb"></use></svg><span>${auVotes}</span></button>` : ''}
                              <button type="button" class="icon-btn" data-mat-download="${escapeHtml(au.id)}" title="Descarregar ${escapeHtml(au.filename)}" aria-label="Descarregar áudio"><svg class="icon" aria-hidden="true"><use href="#i-download"></use></svg></button>
                              ${auCanManage ? `
                                <button type="button" class="icon-btn" data-mat-edit="${escapeHtml(au.id)}" title="Editar áudio ou associação" aria-label="Editar áudio"><svg class="icon" aria-hidden="true"><use href="#i-edit"></use></svg></button>
                                <button type="button" class="icon-btn icon-btn-danger" data-mat-delete="${escapeHtml(au.id)}" title="Apagar áudio" aria-label="Apagar áudio"><svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg></button>
                              ` : ''}
                            </div>
                          </div>
                        `;
                      }).join('')}</div>`
                    : '';

                  return `
                    <div class="mat-row-bundle ${linkedAudios.length > 0 ? 'has-linked-audio' : ''}">
                      <article class="mat-row ${isSeen ? 'is-seen' : ''}" draggable="true" data-item-id="${escapeHtml(it.id)}" data-ref-type="${escapeHtml(ctx.section)}" data-ref-course="${escapeHtml(ctx.course.id)}" data-ref-sigla="${escapeHtml(ctx.course.sigla)}" data-ref-section="${escapeHtml(ctx.section)}" data-ref-title="${escapeHtml(it.titulo)}" title="Podes arrastar este item para o Chat">
                        <div class="mat-row-lead">
                          <button type="button" class="star-btn ${isFav ? 'is-fav' : ''}" data-mat-fav="${escapeHtml(it.id)}" aria-label="${isFav ? 'Remover dos fixados' : 'Fixar material'}" title="${isFav ? 'Remover dos fixados' : 'Fixar material'}">${isFav ? '<svg class="icon" aria-hidden="true"><use href="#i-star-fill"></use></svg>' : '<svg class="icon" aria-hidden="true"><use href="#i-star"></use></svg>'}</button>
                          <div class="mat-row-main">
                            <div class="sim-row-header">
                              <span class="badge ${badge.cls}">${escapeHtml(badge.label)}</span>
                              <h3 class="sim-row-title">${escapeHtml(it.titulo)}</h3>
                              ${linkedAudios.length > 0 ? `<a class="mat-audio-pill" href="material.html?id=${encodeURIComponent(it.id)}&audio=${encodeURIComponent(linkedAudios[0].id)}"${targetBlankAttr} title="Abrir este documento com a explicação em áudio"><svg class="icon" aria-hidden="true"><use href="#i-headphones"></use></svg><span>${linkedAudios.length === 1 ? 'Áudio' : `${linkedAudios.length} áudios`}</span></a>` : ''}
                            </div>
                            <div class="sim-meta">
                              <span>${escapeHtml(metaSizeOrHost)}</span>
                              <span>${escapeHtml(formatDatePt(it.created_at))}</span>
                              ${it.author_name ? `<span>por ${escapeHtml(it.author_name)}</span>` : ''}
                              ${topVotedId && it.id === topVotedId && maxVotes > 0 ? '<span class="mat-top-badge"><svg class="icon" aria-hidden="true"><use href="#i-trophy"></use></svg><span>Mais útil</span></span>' : ''}
                              ${isSeen ? '<span class="mat-seen-tag"><svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg><span>Visto</span></span>' : ''}
                            </div>
                          </div>
                        </div>
                        <div class="mat-row-actions">
                          <a class="btn btn-primary btn-sm" data-mat-open="${escapeHtml(it.id)}" href="${escapeHtml(openUrl)}"${targetBlankAttr}>${isAudio ? 'Ouvir' : 'Abrir'}</a>
                          ${canUpload && !isAudio ? `<button type="button" class="icon-btn mat-add-audio-btn" data-mat-add-audio="${escapeHtml(it.id)}" title="Anexar explicação em áudio (NotebookLM, M4A, MP3...)" aria-label="Anexar áudio"><svg class="icon" aria-hidden="true"><use href="#i-headphones"></use></svg></button>` : ''}
                          <button type="button" class="mat-seen-btn ${isSeen ? 'is-seen' : ''}" data-mat-seen="${escapeHtml(it.id)}" aria-pressed="${isSeen ? 'true' : 'false'}" title="${isSeen ? 'Marcar como por ver' : 'Marcar como visto'}" aria-label="Marcar como visto"><svg class="icon" aria-hidden="true"><use href="#i-check"></use></svg></button>
                          ${supportsVotesTable ? `<button type="button" class="mat-vote-btn ${isVoted ? 'is-voted' : ''}" data-mat-vote="${escapeHtml(it.id)}" aria-pressed="${isVoted ? 'true' : 'false'}" title="${isVoted ? 'Remover voto Útil' : 'Marcar como Útil'}"><svg class="icon" aria-hidden="true"><use href="#i-thumb"></use></svg><span>${voteCount}</span></button>` : ''}
                          <button type="button" class="icon-btn row-chat-btn" data-mat-chat="${escapeHtml(it.id)}" title="Enviar no Chat" aria-label="Enviar no Chat">
                            <svg class="icon" aria-hidden="true"><use href="#i-chat"></use></svg>
                          </button>
                          <button type="button" class="icon-btn row-link-btn" data-mat-copy-link="${escapeHtml(it.id)}" title="Copiar link direto" aria-label="Copiar link direto">
                            <svg class="icon" aria-hidden="true"><use href="#i-link"></use></svg>
                          </button>
                          ${isLink && linkInfo ? `
                            <a class="icon-btn" href="${escapeHtml(linkInfo.url)}" target="_blank" rel="noopener noreferrer" data-mat-open="${escapeHtml(it.id)}" title="Abrir diretamente em ${escapeHtml(linkInfo.provider)}" aria-label="Abrir link externo">
                              <svg class="icon" aria-hidden="true"><use href="#i-external"></use></svg>
                            </a>
                          ` : `
                            <button type="button" class="icon-btn" data-mat-download="${escapeHtml(it.id)}" title="Descarregar ${escapeHtml(it.filename)}" aria-label="Descarregar">
                              <svg class="icon" aria-hidden="true"><use href="#i-download"></use></svg>
                            </button>
                          `}
                          ${canManage ? `
                            <button type="button" class="btn btn-outline btn-xs btn-row-action" data-mat-edit="${escapeHtml(it.id)}" title="Editar título ou grupo" aria-label="Editar"><svg class="icon" aria-hidden="true"><use href="#i-edit"></use></svg><span class="action-label">Editar</span></button>
                            <button type="button" class="btn btn-danger-outline btn-xs btn-row-action" data-mat-delete="${escapeHtml(it.id)}" title="Apagar ficheiro" aria-label="Apagar"><svg class="icon" aria-hidden="true"><use href="#i-trash"></use></svg><span class="action-label">Apagar</span></button>
                          ` : ''}
                        </div>
                      </article>
                      ${subAudiosHtml}
                    </div>
                  `;
                }).join('')}
              </div>
            </div>
          </details>
        `;
      }
      html += '</div>';
      listHost.innerHTML = html;
    }

    function render() {
      const existingGroups = getExistingGroups();
      const groupSuggestions = Array.from(new Set(['Geral', 'Aulas', 'Teste 1', 'Teste 2', 'Teste 3', 'Exame'].concat(existingGroups)));
      const useCompactDropzone = ctx.items.length > 0 && localState.queue.length === 0;

      container.innerHTML = `
        <div class="workspace-stack">
          ${canUpload ? `
            <div class="mat-uploader">
              <div id="mat-dropzone" class="dropzone ${useCompactDropzone ? 'mat-dropzone-compact' : 'mat-dropzone'}" tabindex="0" role="button" aria-label="Carregar ficheiros de ${sectionName}">
                <div class="dropzone-icon" aria-hidden="true"><svg class="icon" aria-hidden="true"><use href="#i-folder"></use></svg></div>
                <div class="dropzone-copy">
                  <p class="dropzone-title">Arrasta ${sectionName.toLowerCase()} (${formatHint}) para aqui ou clica para carregar</p>
                  <p class="dropzone-sub">Partilhado com a turma em ${escapeHtml(ctx.course.sigla)} como <strong>${escapeHtml(ctx.authorName || 'Estudante')}</strong> · Máx. 50 MB por ficheiro</p>
                </div>
                <input id="mat-file-input" type="file" accept="${acceptAttr}" multiple class="hidden">
                <input id="mat-quick-audio-input" type="file" accept=".m4a,.mp3,.wav,.ogg,.opus,.aac,.flac,.webm,audio/*" multiple class="hidden">
              </div>

              <div id="mat-link-host" class="inline-link-composer"></div>

              ${localState.error ? `<p class="form-error">${escapeHtml(localState.error)}</p>` : ''}

              ${localState.queue.length > 0 ? `
                <div class="mat-queue-box">
                  <div class="mat-queue-head">
                    <strong>${localState.queue.length} ${localState.queue.length === 1 ? 'ficheiro pronto' : 'ficheiros prontos'} para carregar</strong>
                    <button id="mat-queue-clear" type="button" class="btn btn-ghost btn-xs" ${localState.uploading ? 'disabled' : ''}>Limpar fila</button>
                  </div>

                  <div class="mat-batch-controls">
                    <div class="form-field">
                      <label for="mat-batch-grupo">Grupo / Pasta (aplicado a todos os ficheiros da fila)</label>
                      <input id="mat-batch-grupo" type="text" list="mat-group-list" class="control-input" value="${escapeHtml(localState.batchGrupo || 'Geral')}" placeholder="Ex.: Aulas 1–11, Teste 3, Geral..." ${localState.uploading ? 'disabled' : ''}>
                      <datalist id="mat-group-list">
                        ${groupSuggestions.map(function (g) { return `<option value="${escapeHtml(g)}"></option>`; }).join('')}
                      </datalist>
                    </div>
                  </div>

                  <div class="mat-queue-list">
                    ${(function () {
                      const linkableDocs = getLinkableDocs();
                      return localState.queue.map(function (qItem, idx) {
                        const badge = getExtBadgeInfo(qItem.ext);
                        const linkSelectHtml = qItem.isAudio && linkableDocs.length > 0
                          ? `<div class="mat-queue-link-row">
                              <label for="mat-qlink-${idx}"><svg class="icon" aria-hidden="true"><use href="#i-headphones"></use></svg><span>Associar a:</span></label>
                              <select id="mat-qlink-${idx}" class="control-select mat-queue-link-select" data-qlink="${idx}" ${localState.uploading ? 'disabled' : ''}>
                                <option value="">Nenhum (áudio autónomo)</option>
                                ${linkableDocs.map(function (doc) {
                                  const sel = String(qItem.linkedMaterialId || '') === String(doc.id) ? ' selected' : '';
                                  return `<option value="${escapeHtml(doc.id)}"${sel}>${escapeHtml(doc.titulo)}${doc.grupo && doc.grupo !== 'Geral' ? ` (${escapeHtml(doc.grupo)})` : ''}</option>`;
                                }).join('')}
                              </select>
                            </div>`
                          : '';
                        return `
                          <div class="mat-queue-item-wrap">
                            <div class="mat-queue-item">
                              <span class="badge ${badge.cls}">${escapeHtml(badge.label)}</span>
                              <input type="text" class="control-input mat-queue-title" data-qidx="${idx}" value="${escapeHtml(qItem.titulo)}" ${localState.uploading ? 'disabled' : ''}>
                              <span class="mat-queue-size">${escapeHtml(formatBytes(qItem.file.size))}</span>
                              <button type="button" class="icon-btn icon-btn-subtle" data-qremove="${idx}" aria-label="Remover da fila" ${localState.uploading ? 'disabled' : ''}><svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg></button>
                            </div>
                            ${linkSelectHtml}
                            ${qItem.warning ? `<div class="mat-queue-warn">${escapeHtml(qItem.warning)}</div>` : ''}
                          </div>
                        `;
                      }).join('');
                    })()}
                  </div>

                  ${localState.uploading ? `
                    <div class="mat-upload-progress">
                      <span id="mat-upload-label" class="field-hint">A carregar ${localState.progressDone} de ${localState.progressTotal}...</span>
                      <div class="progress-track">
                        <div id="mat-upload-bar" class="progress-fill perf-neutral" style="width:${Math.round((localState.progressDone / Math.max(1, localState.progressTotal)) * 100)}%;"></div>
                      </div>
                    </div>
                  ` : ''}

                  <div class="publish-actions">
                    <button id="mat-upload-submit" type="button" class="btn btn-primary" ${localState.uploading ? 'disabled' : ''}>
                      ${localState.uploading ? 'A carregar...' : `Carregar ${localState.queue.length} ${localState.queue.length === 1 ? 'ficheiro' : 'ficheiros'}`}
                    </button>
                  </div>
                </div>
              ` : ''}
            </div>
          ` : ''}

          ${ctx.items.length > 0 ? `
            <div class="controls-bar">
              <div class="search-wrap">
                <label for="mat-search-input" class="sr-only">Pesquisar ficheiros</label>
                <svg class="icon search-icon" aria-hidden="true"><use href="#i-search"></use></svg>
                <input id="mat-search-input" type="search" class="control-input" value="${escapeHtml(localState.search)}" placeholder="Pesquisar em ${sectionName} por título, grupo ou autor..." autocomplete="off">
              </div>
              <div class="controls-right">
                <button id="mat-order-toggle" type="button" class="btn btn-outline btn-order-dir" aria-pressed="${localState.orderDir === 'desc' ? 'true' : 'false'}" title="Inverter ordem dos grupos e ficheiros">
                  <svg class="icon" aria-hidden="true"><use href="#i-sort-dir"></use></svg>
                  <span id="mat-order-label">${localState.orderDir === 'desc' ? 'Mais recente' : 'Mais antigo'}</span>
                </button>
                <button id="mat-favs-toggle" type="button" class="btn btn-toggle ${localState.onlyFavs ? 'active' : ''}" aria-pressed="${localState.onlyFavs ? 'true' : 'false'}"><svg class="icon" aria-hidden="true"><use href="#i-star-fill"></use></svg><span>Fixados</span></button>
                <button id="mat-unseen-toggle" type="button" class="btn btn-toggle ${localState.onlyUnseen ? 'active' : ''}" aria-pressed="${localState.onlyUnseen ? 'true' : 'false'}">Por ver</button>
                ${supportsVotesTable ? `<button id="mat-votes-sort" type="button" class="btn btn-toggle ${localState.sortByVotes ? 'active' : ''}" aria-pressed="${localState.sortByVotes ? 'true' : 'false'}" title="Ordenar pelos mais votados como Útil"><svg class="icon" aria-hidden="true"><use href="#i-thumb"></use></svg><span>Mais úteis</span></button>` : ''}
              </div>
            </div>
          ` : ''}

          <div id="mat-list-host"></div>
        </div>
      `;

      renderListOnly();

      const matLinkHost = container.querySelector('#mat-link-host');
      if (matLinkHost && canUpload) {
        mountInlineLinkAdder(matLinkHost, {
          course: ctx.course,
          section: ctx.section,
          existingGroups: groupSuggestions,
          userId: ctx.userId,
          authorName: ctx.authorName,
          showToast: ctx.showToast,
          onAdded: function (row) {
            ctx.items = ctx.items.concat([row]);
            if (typeof ctx.onChange === 'function') {
              ctx.onChange({ type: 'added', rows: [row] });
            } else {
              render();
            }
          },
        });
      }

      const searchInput = container.querySelector('#mat-search-input');
      let matSearchTimer = null;
      if (searchInput) {
        searchInput.addEventListener('input', function (e) {
          localState.search = e.target.value;
          if (matSearchTimer) clearTimeout(matSearchTimer);
          matSearchTimer = setTimeout(renderListOnly, 140);
        });
      }

      const matOrderBtn = container.querySelector('#mat-order-toggle');
      if (matOrderBtn) {
        matOrderBtn.addEventListener('click', function () {
          localState.orderDir = localState.orderDir === 'desc' ? 'asc' : 'desc';
          matOrderBtn.setAttribute('aria-pressed', localState.orderDir === 'desc' ? 'true' : 'false');
          const lbl = container.querySelector('#mat-order-label');
          if (lbl) lbl.textContent = localState.orderDir === 'desc' ? 'Mais recente' : 'Mais antigo';
          renderListOnly();
        });
      }

      const matFavsBtn = container.querySelector('#mat-favs-toggle');
      if (matFavsBtn) {
        matFavsBtn.addEventListener('click', function () {
          localState.onlyFavs = !localState.onlyFavs;
          matFavsBtn.classList.toggle('active', localState.onlyFavs);
          matFavsBtn.setAttribute('aria-pressed', localState.onlyFavs ? 'true' : 'false');
          renderListOnly();
        });
      }

      const matUnseenBtn = container.querySelector('#mat-unseen-toggle');
      if (matUnseenBtn) {
        matUnseenBtn.addEventListener('click', function () {
          localState.onlyUnseen = !localState.onlyUnseen;
          matUnseenBtn.classList.toggle('active', localState.onlyUnseen);
          matUnseenBtn.setAttribute('aria-pressed', localState.onlyUnseen ? 'true' : 'false');
          renderListOnly();
        });
      }

      const matVotesSortBtn = container.querySelector('#mat-votes-sort');
      if (matVotesSortBtn) {
        matVotesSortBtn.addEventListener('click', function () {
          localState.sortByVotes = !localState.sortByVotes;
          matVotesSortBtn.classList.toggle('active', localState.sortByVotes);
          matVotesSortBtn.setAttribute('aria-pressed', localState.sortByVotes ? 'true' : 'false');
          renderListOnly();
        });
      }

      const listHost = container.querySelector('#mat-list-host');
      if (listHost) {
        listHost.addEventListener('click', async function (e) {
          const renameGrpBtn = e.target.closest('[data-mat-rename-group]');
          if (renameGrpBtn) {
            e.preventDefault();
            e.stopPropagation();
            const oldGroup = renameGrpBtn.getAttribute('data-mat-rename-group') || 'Geral';
            const nextRaw = await (window.PortalUI ? window.PortalUI.prompt('Novo nome da categoria / separador:', oldGroup, { title: 'Renomear categoria', confirmLabel: 'Renomear', maxLength: 80 }) : window.prompt('Novo nome da categoria / separador:', oldGroup));
            if (nextRaw === null) return;
            const newGroup = nextRaw.trim().slice(0, 80);
            if (!newGroup || newGroup === oldGroup) return;
            renameGrpBtn.disabled = true;
            try {
              await renameMaterialGroup(ctx.course.id, ctx.section, oldGroup, newGroup);
              ctx.items = (ctx.items || []).map(function (it) {
                return (it.grupo || 'Geral') === oldGroup ? Object.assign({}, it, { grupo: newGroup }) : it;
              });
              if (ctx.showToast) ctx.showToast(`Categoria renomeada para "${newGroup}" ✓`);
              if (typeof ctx.onChange === 'function') {
                ctx.onChange({
                  type: 'renamedGroup',
                  courseId: ctx.course.id,
                  section: ctx.section,
                  oldGroup,
                  newGroup,
                });
              } else {
                renderListOnly();
              }
            } catch (err) {
              if (ctx.showToast) ctx.showToast((err && err.message) || 'Erro ao renomear categoria.');
              renameGrpBtn.disabled = false;
            }
            return;
          }

          const addAudioBtn = e.target.closest('[data-mat-add-audio]');
          if (addAudioBtn) {
            e.preventDefault();
            localState.pendingAudioTargetId = addAudioBtn.getAttribute('data-mat-add-audio') || null;
            const qaInp = container.querySelector('#mat-quick-audio-input');
            if (qaInp) {
              qaInp.value = '';
              qaInp.click();
            }
            return;
          }

          const openLink = e.target.closest('[data-mat-open]');
          if (openLink) {
            const autoMark = Boolean(window.PortalPrefs && window.PortalPrefs.loadPrefs().autoMarkSeen === true);
            if (autoMark) {
              const id = openLink.getAttribute('data-mat-open');
              if (id && !seenSet.has(id)) {
                seenSet.add(id);
                if (typeof ctx.onToggleSeen === 'function') ctx.onToggleSeen(id, true);
                setTimeout(renderListOnly, 0);
              }
            }
            return;
          }

          const favBtn = e.target.closest('[data-mat-fav]');
          if (favBtn) {
            e.preventDefault();
            const id = favBtn.getAttribute('data-mat-fav');
            const next = !favSet.has(id);
            if (next) favSet.add(id);
            else favSet.delete(id);
            if (typeof ctx.onToggleFav === 'function') ctx.onToggleFav(id, next);
            renderListOnly();
            return;
          }

          const seenBtn = e.target.closest('[data-mat-seen]');
          if (seenBtn) {
            e.preventDefault();
            const id = seenBtn.getAttribute('data-mat-seen');
            const next = !seenSet.has(id);
            if (next) seenSet.add(id);
            else seenSet.delete(id);
            if (typeof ctx.onToggleSeen === 'function') ctx.onToggleSeen(id, next);
            renderListOnly();
            return;
          }

          const voteBtn = e.target.closest('[data-mat-vote]');
          if (voteBtn && ctx.userId) {
            e.preventDefault();
            const id = voteBtn.getAttribute('data-mat-vote');
            const wasVoted = myVotes.has(id);
            voteBtn.disabled = true;
            try {
              const nowVoted = await toggleMaterialVote(id, ctx.userId, wasVoted);
              if (nowVoted) {
                myVotes.add(id);
                votesByMat.set(id, (votesByMat.get(id) || 0) + 1);
              } else {
                myVotes.delete(id);
                votesByMat.set(id, Math.max(0, (votesByMat.get(id) || 1) - 1));
              }
              if (typeof ctx.onVoteChange === 'function') ctx.onVoteChange(id, nowVoted);
              renderListOnly();
            } catch (err) {
              if (ctx.showToast) ctx.showToast(err.message || 'Erro ao registar voto.');
              renderListOnly();
            }
            return;
          }

          const chatBtn = e.target.closest('[data-mat-chat]');
          if (chatBtn) {
            const id = chatBtn.getAttribute('data-mat-chat');
            const found = ctx.items.find(function (x) { return x.id === id; });
            if (found && window.PortalCommunity && typeof window.PortalCommunity.attachRefToChat === 'function') {
              window.PortalCommunity.attachRefToChat({
                t: ctx.section,
                c: ctx.course.id,
                s: ctx.course.sigla,
                sec: ctx.section,
                id: found.id,
                n: found.titulo,
              });
              if (ctx.showToast) ctx.showToast(`Anexado ao chat: "${found.titulo}"`);
            }
            return;
          }

          const copyLinkBtn = e.target.closest('[data-mat-copy-link]');
          if (copyLinkBtn) {
            const id = copyLinkBtn.getAttribute('data-mat-copy-link');
            const absUrl = new URL(`material.html?id=${encodeURIComponent(id)}`, window.location.href).href;
            const ok = U.copyTextToClipboard ? await U.copyTextToClipboard(absUrl) : false;
            if (ctx.showToast) ctx.showToast(ok ? 'Link copiado ✓' : 'Não foi possível copiar o link.');
            return;
          }

          const dlBtn = e.target.closest('[data-mat-download]');
          if (dlBtn) {
            const id = dlBtn.getAttribute('data-mat-download');
            const found = ctx.items.find(function (x) { return x.id === id; });
            if (found) downloadMaterialFile(found, ctx.showToast);
            return;
          }

          const editBtn = e.target.closest('[data-mat-edit]');
          if (editBtn) {
            const id = editBtn.getAttribute('data-mat-edit');
            const found = ctx.items.find(function (x) { return x.id === id; });
            if (!found) return;
            if (typeof ctx.onEditRequest === 'function') {
              ctx.onEditRequest(found);
              return;
            }
            const novoTitulo = await (window.PortalUI ? window.PortalUI.prompt('Novo título do ficheiro:', found.titulo, { title: 'Editar ficheiro', confirmLabel: 'Seguinte', maxLength: 160 }) : window.prompt('Novo título do ficheiro:', found.titulo));
            if (novoTitulo === null || !novoTitulo.trim()) return;
            const novoGrupo = await (window.PortalUI ? window.PortalUI.prompt('Grupo / Pasta (ex.: Aulas 1–11, Teste 3, Geral):', found.grupo || 'Geral', { title: 'Editar grupo', confirmLabel: 'Guardar', maxLength: 80 }) : window.prompt('Grupo / Pasta (ex.: Aulas 1–11, Teste 3, Geral):', found.grupo || 'Geral'));
            if (novoGrupo === null) return;
            try {
              const updated = await updateMaterialMeta(found.id, {
                titulo: novoTitulo.trim(),
                grupo: novoGrupo.trim() || 'Geral',
              });
              ctx.showToast('Ficheiro atualizado ✓');
              ctx.onChange({ type: 'updated', row: updated });
            } catch (err) {
              ctx.showToast(err.message || 'Erro ao atualizar ficheiro.');
            }
            return;
          }

          const delBtn = e.target.closest('[data-mat-delete]');
          if (delBtn) {
            const id = delBtn.getAttribute('data-mat-delete');
            const found = ctx.items.find(function (x) { return x.id === id; });
            if (!found) return;
            if (!(await (window.PortalUI ? window.PortalUI.confirm(`Apagar permanentemente "${found.titulo}"?`, { title: 'Apagar ficheiro', danger: true, confirmLabel: 'Apagar' }) : window.confirm(`Apagar permanentemente "${found.titulo}"?`)))) return;
            delBtn.disabled = true;
            delBtn.setAttribute('aria-busy', 'true');
            try {
              await deleteMaterial(found);
              ctx.showToast('Ficheiro apagado ✓');
              ctx.onChange({ type: 'deleted', id: found.id });
            } catch (err) {
              ctx.showToast(err.message || 'Erro ao apagar ficheiro.');
              delBtn.disabled = false;
              delBtn.removeAttribute('aria-busy');
            }
          }
        });
      }

      const dz = container.querySelector('#mat-dropzone');
      const fileInput = container.querySelector('#mat-file-input');
      if (dz && fileInput) {
        dz.addEventListener('click', function () { fileInput.click(); });
        dz.addEventListener('keydown', function (e) {
          if (e.key === 'Enter' || e.key === ' ') {
            e.preventDefault();
            fileInput.click();
          }
        });
        dz.addEventListener('dragover', function (e) {
          e.preventDefault();
          dz.classList.add('is-dragover');
        });
        dz.addEventListener('dragleave', function () {
          dz.classList.remove('is-dragover');
        });
        dz.addEventListener('drop', function (e) {
          e.preventDefault();
          dz.classList.remove('is-dragover');
          if (e.dataTransfer && e.dataTransfer.files) {
            addFilesToQueue(e.dataTransfer.files);
          }
        });
        fileInput.addEventListener('change', function (e) {
          if (e.target.files) addFilesToQueue(e.target.files);
          fileInput.value = '';
        });
      }

      const batchGrupoInput = container.querySelector('#mat-batch-grupo');
      if (batchGrupoInput) {
        batchGrupoInput.addEventListener('input', function (e) {
          localState.batchGrupo = e.target.value;
        });
      }

      container.querySelectorAll('.mat-queue-title').forEach(function (inp) {
        inp.addEventListener('input', function (e) {
          const idx = parseInt(inp.getAttribute('data-qidx'), 10);
          if (!isNaN(idx) && localState.queue[idx]) {
            localState.queue[idx].titulo = e.target.value;
          }
        });
      });

      const clearBtn = container.querySelector('#mat-queue-clear');
      if (clearBtn) {
        clearBtn.addEventListener('click', function () {
          localState.queue = [];
          localState.error = '';
          render();
        });
      }

      const quickAudioInput = container.querySelector('#mat-quick-audio-input');
      if (quickAudioInput) {
        quickAudioInput.addEventListener('change', function (e) {
          const files = e.target.files;
          const targetId = localState.pendingAudioTargetId;
          localState.pendingAudioTargetId = null;
          if (files && files.length) {
            addFilesToQueue(files, targetId).then(function () {
              const qBox = container.querySelector('.mat-queue-box');
              if (qBox) qBox.scrollIntoView({ behavior: 'smooth', block: 'center' });
            });
          }
          quickAudioInput.value = '';
        });
      }

      container.querySelectorAll('[data-qlink]').forEach(function (sel) {
        sel.addEventListener('change', function (e) {
          const idx = parseInt(sel.getAttribute('data-qlink'), 10);
          if (!isNaN(idx) && localState.queue[idx]) {
            localState.queue[idx].linkedMaterialId = e.target.value || '';
          }
        });
      });

      container.querySelectorAll('[data-qremove]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const idx = parseInt(btn.getAttribute('data-qremove'), 10);
          if (!isNaN(idx)) {
            localState.queue.splice(idx, 1);
            render();
          }
        });
      });

      const submitBtn = container.querySelector('#mat-upload-submit');
      if (submitBtn) {
        submitBtn.addEventListener('click', runBatchUpload);
      }
    }

    render();
  }

  function inferDefaultPdfGroup(files, section, existingGroups) {
    if (section === 'exame') {
      const hasExame = (existingGroups || []).find(function (g) { return /exame/i.test(g); });
      return hasExame || 'Exame';
    }
    for (let i = 0; i < (files || []).length; i++) {
      const m = String(files[i].name || '').match(/teste\s*[_\-\s]*(\d+)/i);
      if (m) return `Teste ${m[1]}`;
    }
    const nonGeral = (existingGroups || []).filter(function (g) { return g && g !== 'Geral'; });
    if (nonGeral.length > 0) return nonGeral[0];
    return 'Teste 3';
  }

  function mountPdfBatchQueue(container, ctx) {
    if (!container) return null;
    const sectionName = ctx.section === 'exame' ? 'Exame Final de Treino' : 'Testes de Treino';
    const localState = {
      queue: [],
      batchGrupo: inferDefaultPdfGroup(ctx.initialFiles, ctx.section, ctx.existingGroups),
      uploading: false,
      progressDone: 0,
      progressTotal: 0,
      error: '',
    };

    async function addFiles(fileList) {
      const arr = Array.from(fileList || []);
      if (!arr.length) return;
      const candidates = [];
      const rejected = [];
      for (let i = 0; i < arr.length; i++) {
        const f = arr[i];
        const ext = getExt(f.name);
        const allowedDocExts = ALLOWED_EXTS[ctx.section] || ['pdf', 'docx', 'doc', 'odt', 'rtf'];
        if (!allowedDocExts.includes(ext)) {
          rejected.push(f.name);
        } else if (f.size > MAX_SIZE_BYTES) {
          rejected.push(`${f.name} (>50 MB)`);
        } else {
          candidates.push({ file: f, titulo: cleanDisplayTitle(f.name), ext, contentHash: null, warning: '' });
        }
      }
      candidates.sort(function (a, b) {
        return a.file.name.localeCompare(b.file.name, 'pt', { numeric: true, sensitivity: 'base' });
      });

      const existing = Array.isArray(ctx.existingItems) ? ctx.existingItems : [];
      const [liveItems, hashes] = await Promise.all([
        fetchCourseMaterialsLive(ctx.course.id, existing),
        Promise.all(candidates.map(function (c) { return computeFileSha256(c.file); })),
      ]);

      const blockedDupes = [];
      const accepted = [];
      const seenBatchHashes = new Set();
      const seenBatchKeys = new Set();

      for (let i = 0; i < localState.queue.length; i++) {
        const q = localState.queue[i];
        if (q.contentHash) seenBatchHashes.add(q.contentHash);
        seenBatchKeys.add(`${normFileKey(q.file.name)}:${Number(q.file.size) || 0}`);
      }

      for (let i = 0; i < candidates.length; i++) {
        const cand = candidates[i];
        cand.contentHash = hashes[i] || null;
        const bk = `${normFileKey(cand.file.name)}:${Number(cand.file.size) || 0}`;

        if ((cand.contentHash && seenBatchHashes.has(cand.contentHash)) || (cand.file.size > 0 && seenBatchKeys.has(bk))) {
          blockedDupes.push(`${cand.file.name} (repetido na fila)`);
          continue;
        }

        const check = analyzeFileDuplicate({
          file: cand.file,
          contentHash: cand.contentHash,
          titulo: cand.titulo,
          section: ctx.section,
          courseItems: liveItems,
        });
        if (check && check.blocked) {
          blockedDupes.push(`${cand.file.name} (${check.reason})`);
          continue;
        }
        if (check && check.warning) {
          cand.warning = check.warning;
        }

        if (cand.contentHash) seenBatchHashes.add(cand.contentHash);
        seenBatchKeys.add(bk);
        accepted.push(cand);
      }

      if (localState.queue.length === 0 && accepted.length > 0 && !localState.batchGrupo) {
        localState.batchGrupo = inferDefaultPdfGroup(accepted.map(function (x) { return x.file; }), ctx.section, ctx.existingGroups);
      }
      localState.queue = localState.queue.concat(accepted);

      const notes = [];
      if (rejected.length) {
        notes.push(`Ignorados (apenas PDF ou Word nesta fila, máx. 50 MB): ${rejected.slice(0, 4).join(', ')}${rejected.length > 4 ? '...' : ''}`);
      }
      if (blockedDupes.length) {
        notes.push(
          blockedDupes.length === 1
            ? `Duplicado bloqueado: ${blockedDupes[0]}.`
            : `${blockedDupes.length} duplicados bloqueados: ${blockedDupes.slice(0, 3).join('; ')}${blockedDupes.length > 3 ? '...' : ''}.`
        );
      }
      localState.error = notes.join(' · ');
      render();
    }

    function clearQueue() {
      localState.queue = [];
      localState.error = '';
      container.innerHTML = '';
      container.classList.add('hidden');
      container._pdfQueueApi = null;
      if (typeof ctx.onEmpty === 'function') ctx.onEmpty();
    }

    async function runUpload() {
      if (!localState.queue.length || localState.uploading) return;
      const grupoInp = container.querySelector('#pdf-batch-grupo');
      const grupo = (grupoInp ? grupoInp.value.trim() : localState.batchGrupo.trim()) || (ctx.section === 'exame' ? 'Exame' : 'Geral');
      localState.batchGrupo = grupo;

      container.querySelectorAll('.pdf-queue-title').forEach(function (inp) {
        const idx = parseInt(inp.getAttribute('data-pqidx'), 10);
        if (!isNaN(idx) && localState.queue[idx]) {
          localState.queue[idx].titulo = inp.value.trim() || localState.queue[idx].titulo;
        }
      });

      localState.uploading = true;
      localState.progressDone = 0;
      localState.progressTotal = localState.queue.length;
      localState.error = '';
      render();

      const failed = [];
      const uploadedRows = [];
      for (let i = 0; i < localState.queue.length; i++) {
        const item = localState.queue[i];
        try {
          const row = await uploadSingleMaterial({
            file: item.file,
            courseId: ctx.course.id,
            section: ctx.section,
            grupo,
            titulo: item.titulo,
            userId: ctx.userId,
            authorName: ctx.authorName,
            contentHash: item.contentHash,
          });
          uploadedRows.push(row);
        } catch (err) {
          let msg = (err && err.message) || 'Erro ao carregar.';
          if (/materials_section_check|check constraint/i.test(msg)) {
            msg = 'Executa "supabase/sql/fase8_pdf_testes_exames_v32.sql" no Supabase SQL Editor para permitir PDFs em Testes/Exames.';
          }
          failed.push(`${item.file.name}: ${msg}`);
        }
        localState.progressDone = i + 1;
        const bar = container.querySelector('#pdf-upload-bar');
        const lbl = container.querySelector('#pdf-upload-label');
        if (bar) bar.style.width = `${Math.round((localState.progressDone / localState.progressTotal) * 100)}%`;
        if (lbl) lbl.textContent = `A carregar ${localState.progressDone} de ${localState.progressTotal}...`;
      }

      localState.uploading = false;
      if (uploadedRows.length > 0 && typeof ctx.onUploaded === 'function') {
        ctx.onUploaded(uploadedRows, grupo);
      }
      if (failed.length > 0) {
        localState.queue = [];
        localState.error = failed.join(' | ');
        render();
      } else {
        clearQueue();
      }
    }

    function render() {
      if (localState.queue.length === 0 && !localState.error) {
        clearQueue();
        return;
      }
      container.classList.remove('hidden');
      const defaults = ctx.section === 'exame'
        ? ['Exame', 'Exame 1.ª Época', 'Exame Recurso', 'Soluções', 'Geral']
        : ['Teste 3', 'Teste 2', 'Teste 1', 'Teste 3 · Soluções', 'Soluções', 'Geral'];
      const suggestions = Array.from(new Set(defaults.concat(ctx.existingGroups || [])));

      container.innerHTML = `
        <div class="mat-queue-box">
          <div class="mat-queue-head">
            <strong>${localState.queue.length} ${localState.queue.length === 1 ? 'ficha pronta' : 'fichas prontas'} para ${escapeHtml(ctx.course.sigla)} · ${escapeHtml(sectionName)}</strong>
            <button id="pdf-queue-clear" type="button" class="btn btn-ghost btn-xs" ${localState.uploading ? 'disabled' : ''}>Limpar fila</button>
          </div>

          ${localState.error ? `<p class="form-error">${escapeHtml(localState.error)}</p>` : ''}

          ${localState.queue.length > 0 ? `
            <div class="mat-batch-controls">
              <div class="form-field">
                <label for="pdf-batch-grupo">Teste / Pasta (agrupa junto aos simuladores do mesmo nome)</label>
                <input id="pdf-batch-grupo" type="text" list="pdf-group-list" class="control-input" value="${escapeHtml(localState.batchGrupo)}" placeholder="${ctx.section === 'exame' ? 'Ex.: Exame, Exame 1.ª Época, Soluções...' : 'Ex.: Teste 3, Teste 3 · Soluções, Geral...'}" ${localState.uploading ? 'disabled' : ''}>
                <datalist id="pdf-group-list">
                  ${suggestions.map(function (g) { return `<option value="${escapeHtml(g)}"></option>`; }).join('')}
                </datalist>
              </div>
            </div>

            <div class="mat-queue-list">
              ${localState.queue.map(function (qItem, idx) {
                const qBadge = getExtBadgeInfo(qItem.ext);
                return `
                  <div class="mat-queue-item-wrap">
                    <div class="mat-queue-item">
                      <span class="badge ${qBadge.cls}">${escapeHtml(qBadge.label)}</span>
                      <input type="text" class="control-input pdf-queue-title" data-pqidx="${idx}" value="${escapeHtml(qItem.titulo)}" ${localState.uploading ? 'disabled' : ''}>
                      <span class="mat-queue-size">${escapeHtml(formatBytes(qItem.file.size))}</span>
                      <button type="button" class="icon-btn icon-btn-subtle" data-pqremove="${idx}" aria-label="Remover da fila" ${localState.uploading ? 'disabled' : ''}><svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg></button>
                    </div>
                    ${qItem.warning ? `<div class="mat-queue-warn">${escapeHtml(qItem.warning)}</div>` : ''}
                  </div>
                `;
              }).join('')}
            </div>

            ${localState.uploading ? `
              <div class="mat-upload-progress">
                <span id="pdf-upload-label" class="field-hint">A carregar ${localState.progressDone} de ${localState.progressTotal}...</span>
                <div class="progress-track">
                  <div id="pdf-upload-bar" class="progress-fill perf-neutral" style="width:${Math.round((localState.progressDone / Math.max(1, localState.progressTotal)) * 100)}%;"></div>
                </div>
              </div>
            ` : ''}

            <div class="publish-actions">
              <button id="pdf-upload-submit" type="button" class="btn btn-primary" ${localState.uploading ? 'disabled' : ''}>
                ${localState.uploading ? 'A carregar...' : `Carregar ${localState.queue.length} ${localState.queue.length === 1 ? 'ficheiro' : 'ficheiros'}`}
              </button>
            </div>
          ` : ''}
        </div>
      `;

      const grpInp = container.querySelector('#pdf-batch-grupo');
      if (grpInp) {
        grpInp.addEventListener('input', function (e) { localState.batchGrupo = e.target.value; });
      }
      container.querySelectorAll('.pdf-queue-title').forEach(function (inp) {
        inp.addEventListener('input', function (e) {
          const idx = parseInt(inp.getAttribute('data-pqidx'), 10);
          if (!isNaN(idx) && localState.queue[idx]) localState.queue[idx].titulo = e.target.value;
        });
      });
      const clrBtn = container.querySelector('#pdf-queue-clear');
      if (clrBtn) clrBtn.addEventListener('click', clearQueue);
      container.querySelectorAll('[data-pqremove]').forEach(function (btn) {
        btn.addEventListener('click', function () {
          const idx = parseInt(btn.getAttribute('data-pqremove'), 10);
          if (!isNaN(idx)) {
            localState.queue.splice(idx, 1);
            render();
          }
        });
      });
      const subBtn = container.querySelector('#pdf-upload-submit');
      if (subBtn) subBtn.addEventListener('click', runUpload);
    }

    const api = { addFiles, clear: clearQueue };
    container._pdfQueueApi = api;
    if (ctx.initialFiles && ctx.initialFiles.length) {
      addFiles(ctx.initialFiles);
    }
    return api;
  }

  function mountInlineLinkAdder(container, ctx) {
    if (!container || !ctx || !ctx.course || !ctx.userId) return null;
    const secLabels = {
      powerpoint: 'PowerPoint',
      resumos: 'Resumos',
      testes: 'Testes de Treino',
      exame: 'Exame Final de Treino',
    };
    const secName = secLabels[ctx.section] || ctx.section;
    const isTestOrExam = ctx.section === 'testes' || ctx.section === 'exame';
    const defaultGrupo = ctx.section === 'exame'
      ? 'Exame'
      : (ctx.section === 'testes' ? ((ctx.existingGroups && ctx.existingGroups.find(function (g) { return g && g !== 'Geral'; })) || 'Teste 3') : 'Geral');
    const st = {
      open: false,
      url: '',
      titulo: '',
      grupo: defaultGrupo,
      saving: false,
      error: '',
    };
    const uidPrefix = `mlk-${ctx.course.id}-${ctx.section}`;

    function renderLinkUi() {
      const defaults = isTestOrExam
        ? (ctx.section === 'exame'
            ? ['Exame', 'Exame 1.ª Época', 'Exame Recurso', 'Soluções', 'Geral']
            : ['Teste 3', 'Teste 2', 'Teste 1', 'Soluções', 'Geral'])
        : ['Geral', 'Aulas', 'Teste 1', 'Teste 2', 'Teste 3', 'Exame'];
      const suggestions = Array.from(new Set(defaults.concat(ctx.existingGroups || [])));
      const preview = st.url ? normalizeExternalUrl(st.url) : null;

      container.innerHTML = `
        <div class="mat-link-bar">
          <button type="button" class="btn btn-outline btn-sm mat-link-toggle-btn ${st.open ? 'active' : ''}" data-link-toggle="1" aria-expanded="${st.open ? 'true' : 'false'}">
            <svg class="icon" aria-hidden="true"><use href="#i-link"></use></svg>
            <span>${st.open ? 'Fechar formulário de link' : '+ Adicionar Link (Google Docs, Drive, Web)'}</span>
          </button>
        </div>

        ${st.open ? `
          <form class="mat-link-form-card" data-link-form="1">
            <div class="mat-link-form-head">
              <strong><svg class="icon" aria-hidden="true"><use href="#i-link"></use></svg><span>Adicionar link em ${escapeHtml(ctx.course.sigla)} · ${escapeHtml(secName)}</span></strong>
              <button type="button" class="icon-btn icon-btn-subtle" data-link-close="1" aria-label="Fechar"><svg class="icon" aria-hidden="true"><use href="#i-close"></use></svg></button>
            </div>

            <div class="mat-link-grid">
              <div class="form-field mat-link-span-2">
                <label for="${uidPrefix}-url">Link (Google Docs, Drive, Notion, página web...)</label>
                <input id="${uidPrefix}-url" type="url" class="control-input" value="${escapeHtml(st.url)}" placeholder="https://docs.google.com/document/d/..." maxlength="2000" required ${st.saving ? 'disabled' : ''}>
                <span id="${uidPrefix}-hint" class="mat-link-preview-host">${preview ? `<span class="badge ${preview.badgeCls}">${escapeHtml(preview.badgeLabel)}</span><span>${escapeHtml(preview.provider)}</span>` : 'Dica: no Google Docs usa "Qualquer pessoa com o link pode ver" para abrir direto no portal.'}</span>
              </div>

              <div class="form-field">
                <label for="${uidPrefix}-titulo">Título</label>
                <input id="${uidPrefix}-titulo" type="text" class="control-input" value="${escapeHtml(st.titulo)}" placeholder="Ex.: Resumo Completo · Unidade 5" maxlength="160" required ${st.saving ? 'disabled' : ''}>
              </div>

              <div class="form-field">
                <label for="${uidPrefix}-grupo">${isTestOrExam ? 'Teste / Pasta' : 'Grupo / Pasta'}</label>
                <input id="${uidPrefix}-grupo" type="text" list="${uidPrefix}-glist" class="control-input" value="${escapeHtml(st.grupo)}" placeholder="${isTestOrExam ? 'Ex.: Teste 3, Exame, Geral' : 'Ex.: Aulas, Teste 3, Geral'}" maxlength="80" ${st.saving ? 'disabled' : ''}>
                <datalist id="${uidPrefix}-glist">
                  ${suggestions.map(function (g) { return `<option value="${escapeHtml(g)}"></option>`; }).join('')}
                </datalist>
              </div>
            </div>

            ${st.error ? `<p class="form-error">${escapeHtml(st.error)}</p>` : ''}

            <div class="mat-link-actions">
              <button type="button" class="btn btn-outline btn-sm" data-link-close="1" ${st.saving ? 'disabled' : ''}>Cancelar</button>
              <button type="submit" class="btn btn-primary btn-sm" ${st.saving ? 'disabled' : ''}>${st.saving ? 'A guardar...' : 'Adicionar Link'}</button>
            </div>
          </form>
        ` : ''}
      `;

      const toggleBtn = container.querySelector('[data-link-toggle]');
      if (toggleBtn) {
        toggleBtn.addEventListener('click', function () {
          st.open = !st.open;
          st.error = '';
          renderLinkUi();
          if (st.open) {
            const uInp = container.querySelector(`#${uidPrefix}-url`);
            if (uInp) setTimeout(function () { uInp.focus(); }, 20);
          }
        });
      }

      container.querySelectorAll('[data-link-close]').forEach(function (b) {
        b.addEventListener('click', function () {
          st.open = false;
          st.error = '';
          renderLinkUi();
        });
      });

      const urlInp = container.querySelector(`#${uidPrefix}-url`);
      const titleInp = container.querySelector(`#${uidPrefix}-titulo`);
      const grpInp = container.querySelector(`#${uidPrefix}-grupo`);
      const hintEl = container.querySelector(`#${uidPrefix}-hint`);
      if (urlInp) {
        urlInp.addEventListener('input', function () {
          st.url = urlInp.value;
          const p = normalizeExternalUrl(st.url);
          if (hintEl) {
            hintEl.innerHTML = p
              ? `<span class="badge ${p.badgeCls}">${escapeHtml(p.badgeLabel)}</span><span>${escapeHtml(p.provider)}</span>`
              : 'Dica: no Google Docs usa "Qualquer pessoa com o link pode ver" para abrir direto no portal.';
          }
        });
      }
      if (titleInp) titleInp.addEventListener('input', function () { st.titulo = titleInp.value; });
      if (grpInp) grpInp.addEventListener('input', function () { st.grupo = grpInp.value; });

      const form = container.querySelector('[data-link-form]');
      if (form) {
        form.addEventListener('submit', async function (e) {
          e.preventDefault();
          if (st.saving) return;
          st.url = (urlInp ? urlInp.value : st.url).trim();
          st.titulo = (titleInp ? titleInp.value : st.titulo).trim();
          st.grupo = (grpInp ? grpInp.value : st.grupo).trim() || defaultGrupo;

          const norm = normalizeExternalUrl(st.url);
          if (!norm) {
            st.error = 'Cola um link válido começado por https:// (ex.: Google Docs, Drive, Notion...).';
            renderLinkUi();
            return;
          }
          if (!st.titulo) {
            st.error = 'Escreve um título para o link.';
            renderLinkUi();
            return;
          }

          st.saving = true;
          st.error = '';
          renderLinkUi();
          try {
            const row = await createExternalLinkMaterial({
              url: norm.url,
              courseId: ctx.course.id,
              section: ctx.section,
              grupo: st.grupo,
              titulo: st.titulo,
              userId: ctx.userId,
              authorName: ctx.authorName,
            });
            st.saving = false;
            st.open = false;
            st.url = '';
            st.titulo = '';
            if (ctx.showToast) ctx.showToast('Link adicionado ✓');
            if (typeof ctx.onAdded === 'function') ctx.onAdded(row);
            else renderLinkUi();
          } catch (err) {
            st.saving = false;
            st.error = (err && err.message) || 'Erro ao adicionar link.';
            renderLinkUi();
          }
        });
      }
    }

    renderLinkUi();
    return {
      close: function () {
        if (st.open) { st.open = false; st.error = ''; renderLinkUi(); }
      },
    };
  }

  window.PortalMaterials = {
    BUCKET,
    fetchAllMaterials,
    fetchMaterialVotes,
    toggleMaterialVote,
    uploadSingleMaterial,
    updateMaterialMeta,
    renameMaterialGroup,
    deleteMaterial,
    downloadMaterialFile,
    renderMaterialsSection,
    mountPdfBatchQueue,
    mountInlineLinkAdder,
    createExternalLinkMaterial,
    normalizeExternalUrl,
    AUDIO_EXTS,
    isLinkMaterial,
    isAudioExt,
    isAudioMaterial,
    formatBytes,
    formatDatePt,
    getExtBadgeInfo,
    cleanDisplayTitle,
  };
})();
