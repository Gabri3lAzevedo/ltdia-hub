(function () {
  'use strict';

  const POINTS = {
    powerpoint: 0.5,
    resumos: 1,
    simulator: 1,
    idea: 3,
    guideBlock: 1,
    guide: 5,
    simFirstPos: 1,
    simRepeatPos: 0.25,
    simMaxRepeats: 10,
    simPerfect20: 1.5,
    simMaxTotal: 5,
  };

  // IDs de simuladores já existentes antes do reset da Temporada 2 (v5.6.0)
  const PRE_V560_SIM_IDS = new Set(["fad-exame-fad-simuladorfinal-135perg-45exame-v2", "fad-teste-moodle-fad-testeexemplo-30perg-simulador", "fad-teste1-diagn-stico-crisp-dm-m-dulo-2", "fad-teste1-diagn-stico-excel-an-lise-de-dados", "fad-teste1-diagn-stico-interativo-an-lise-de-dados", "fad-teste1-diagn-stico-m-dulo-3-estat-stica-descritiva-outliers", "fad-teste1-diagn-stico-m-dulo-4-probabilidades-excel", "fad-teste1-diagn-stico-m-dulo-5-correla-o-regress-o-linear", "fad-teste1-treino-extra-de-analise-de-dados", "mat-exame-mat-teste3-ultimate-exame", "prog-teste2-simulador-master-teste2-unidade4", "prog-teste2-u4-parte2-pratica-10-exercicios-pc-moodle", "prog-teste2-u4-parte2-pratica-professor-10-exercicios-pc-moodle", "prog-teste2-u4-treino2-50-perguntas-pc-moodle-v4", "prog-teste2-u4-treino3-50-perguntas-pc-moodle-v4", "prog-teste2-u4-treinofinal-15perguntas-pc-moodle-v4", "prog-teste3-simulador-fp-5-6-7-pc", "prog-teste3-u5-6-7-simulador-master-teste3-moodle", "prog-teste3-u5-6-7-simulador1-treino-46perg-teste3", "prog-teste3-u5-6-7-simulador2-treino-46perg-teste3", "prog-teste3-u5-6-7-simuladordesafio-treino-50-15perg-teste3", "prog-teste3-u5-6-7-simuladorfinal-treino-150-15perg-teste3-v2", "tot-teste1-tot-fichas-treino", "tot-teste1-tot-simulador-moodle"]);

  const U = window.PortalUtils || {};
  const escapeHtml = U.escapeHtml;
  const normName = U.normName;
  const formatDatePt = U.formatDatePt;
  const buildAvatarHtml = U.buildAvatarHtml;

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

  let _cachedCompletedGuides = null;
  let _cachedStudySummary = null;
  let _cachedPointsEpochMs = null;

  async function fetchCompletedGuidesSummary(force) {
    if (!force && Array.isArray(_cachedCompletedGuides)) return _cachedCompletedGuides;
    if (!window.PortalDB || !window.PortalDB.client) return [];
    try {
      const { data, error } = await window.PortalDB.client.rpc('get_completed_study_guides_summary');
      if (error) {
        if (/function .* does not exist|could not find|schema cache|404/i.test(error.message || '') || Number(error.status) === 404) {
          _cachedCompletedGuides = [];
        }
        return [];
      }
      _cachedCompletedGuides = Array.isArray(data) ? data : [];
      return _cachedCompletedGuides;
    } catch (e) {
      return [];
    }
  }

  async function fetchStudyPointsSummary(force) {
    if (!force && Array.isArray(_cachedStudySummary)) return _cachedStudySummary;
    if (!window.PortalDB || !window.PortalDB.client) return [];
    try {
      const { data, error } = await window.PortalDB.client.rpc('get_study_points_summary');
      if (error) {
        if (/function .* does not exist|could not find|schema cache|404/i.test(error.message || '') || Number(error.status) === 404) {
          _cachedStudySummary = [];
        }
        return [];
      }
      _cachedStudySummary = Array.isArray(data) ? data : [];
      if (_cachedStudySummary.length > 0 && _cachedStudySummary[0].points_epoch) {
        const ts = Date.parse(_cachedStudySummary[0].points_epoch);
        if (Number.isFinite(ts)) _cachedPointsEpochMs = ts;
      }
      return _cachedStudySummary;
    } catch (e) {
      return [];
    }
  }

  function getCachedStudySummary() {
    return Array.isArray(_cachedStudySummary) ? _cachedStudySummary : [];
  }

  function getCachedPointsEpochMs() {
    return _cachedPointsEpochMs;
  }

  async function fetchFeatureIdeas() {
    if (!window.PortalDB) return [];
    const { data, error } = await window.PortalDB.client
      .from('feature_ideas')
      .select('id, user_id, author_name, titulo, descricao, points, awarded_by, created_at')
      .order('created_at', { ascending: false });

    if (error) {
      if (/relation .* does not exist|could not find the table/i.test(error.message || '')) {
        console.warn('Tabela public.feature_ideas ainda não criada. Executa supabase/sql/fase4b_podio_ideias.sql no Supabase.');
        return [];
      }
      throw error;
    }
    return Array.isArray(data) ? data : [];
  }

  async function awardFeatureIdea({ userId, authorName, titulo, descricao, points }) {
    const cleanTitle = String(titulo || '').trim();
    if (cleanTitle.length < 2) {
      throw new Error('Escreve um título para a ideia (mínimo 2 caracteres).');
    }
    const pts = Math.max(1, Math.min(20, parseInt(points, 10) || POINTS.idea));
    const { data, error } = await window.PortalDB.client
      .from('feature_ideas')
      .insert({
        user_id: userId || null,
        author_name: String(authorName || 'Estudante').trim(),
        titulo: cleanTitle,
        descricao: String(descricao || '').trim() || null,
        points: pts,
      })
      .select('id, user_id, author_name, titulo, descricao, points, awarded_by, created_at')
      .single();
    if (error) {
      if (/feature_ideas|schema cache|does not exist/i.test(error.message || '')) {
        throw new Error('Tabela "public.feature_ideas" não encontrada no Supabase. Abre o SQL Editor, executa "supabase/sql/fase4b_podio_ideias.sql" e tenta novamente.');
      }
      throw error;
    }
    return data;
  }

  async function deleteFeatureIdea(id) {
    const { error } = await window.PortalDB.client
      .from('feature_ideas')
      .delete()
      .eq('id', id);
    if (error) throw error;
  }

  function isAfterEpoch(isoStr, epochMs) {
    if (!Number.isFinite(epochMs)) return true;
    if (!isoStr) return false;
    const t = Date.parse(isoStr);
    return Number.isFinite(t) && t >= epochMs;
  }

  function computeLeaderboard({ materials, simulators, ideas, publicProfiles, completedGuides, studySummary }) {
    const entries = new Map();
    const profileByKey = new Map();

    const studyList = Array.isArray(studySummary)
      ? studySummary
      : (Array.isArray(_cachedStudySummary) ? _cachedStudySummary : []);

    let epochMs = _cachedPointsEpochMs;
    if (studyList.length > 0 && studyList[0].points_epoch) {
      const parsed = Date.parse(studyList[0].points_epoch);
      if (Number.isFinite(parsed)) epochMs = parsed;
    }

    const profilesList = Array.isArray(publicProfiles) ? publicProfiles : [];
    for (let i = 0; i < profilesList.length; i++) {
      const p = profilesList[i];
      const dispKey = normName(p.display_name);
      const userKey = normName(p.username);
      if (dispKey) profileByKey.set(dispKey, p);
      if (userKey && !profileByKey.has(userKey)) profileByKey.set(userKey, p);

      const canonicalKey = dispKey || userKey;
      if (canonicalKey && !entries.has(canonicalKey)) {
        entries.set(canonicalKey, {
          key: canonicalKey,
          display_name: p.display_name || p.username,
          username: p.username || '',
          avatar_bg: p.avatar_bg || '#2563eb',
          avatar_emoji: p.avatar_emoji || '🎓',
          avatar_img: p.avatar_img || null,
          powerpoints: 0,
          resumos: 0,
          simulators: 0,
          ideasCount: 0,
          ideaPoints: 0,
          simStudyPoints: 0,
          simAttemptsCredited: 0,
          simPerfectCount: 0,
          guideBlocksCount: 0,
          guideBlockPoints: 0,
          guidesCount: 0,
          guidePoints: 0,
          studyTotalPoints: 0,
          totalPoints: 0,
        });
      }
    }

    const restrictToActiveProfiles = profilesList.length > 0;

    function ensurePerson(rawName) {
      const clean = String(rawName || '').trim();
      if (!clean) return null;
      const k = normName(clean);
      const matchedProfile = profileByKey.get(k);

      if (restrictToActiveProfiles && !matchedProfile) {
        return null;
      }

      const canonicalKey = matchedProfile
        ? (normName(matchedProfile.display_name) || normName(matchedProfile.username))
        : k;

      if (!entries.has(canonicalKey)) {
        entries.set(canonicalKey, {
          key: canonicalKey,
          display_name: matchedProfile ? (matchedProfile.display_name || matchedProfile.username) : clean,
          username: matchedProfile ? matchedProfile.username : '',
          avatar_bg: (matchedProfile && matchedProfile.avatar_bg) || '#475569',
          avatar_emoji: (matchedProfile && matchedProfile.avatar_emoji) || '🎓',
          avatar_img: (matchedProfile && matchedProfile.avatar_img) || null,
          powerpoints: 0,
          resumos: 0,
          simulators: 0,
          ideasCount: 0,
          ideaPoints: 0,
          simStudyPoints: 0,
          simAttemptsCredited: 0,
          simPerfectCount: 0,
          guideBlocksCount: 0,
          guideBlockPoints: 0,
          guidesCount: 0,
          guidePoints: 0,
          studyTotalPoints: 0,
          totalPoints: 0,
        });
      }
      return entries.get(canonicalKey);
    }

    // 1. Materiais da época v5.6.0 (PPT = 0,5 pt; Resumos e Fichas Testes/Exames = 1 pt)
    const matList = Array.isArray(materials) ? materials : [];
    for (let i = 0; i < matList.length; i++) {
      const m = matList[i];
      if (!isAfterEpoch(m.created_at, epochMs)) continue;
      const person = ensurePerson(m.author_name || 'Gabriel');
      if (!person) continue;
      if (m.section === 'powerpoint') person.powerpoints += 1;
      else if (m.section === 'resumos') person.resumos += 1;
      else if (m.section === 'testes' || m.section === 'exame') person.simulators += 1;
    }

    // 2. Simuladores novos (ignora legado do 1.º semestre em PRE_V560_SIM_IDS; PDFs em testes/exame validam created_at)
    const simList = Array.isArray(simulators) ? simulators : [];
    for (let i = 0; i < simList.length; i++) {
      const s = simList[i];
      if (s && s._isMaterialPdf) {
        if (!isAfterEpoch(s.created_at, epochMs)) continue;
      } else if (s && s.id && PRE_V560_SIM_IDS.has(String(s.id))) {
        continue;
      }
      const person = ensurePerson(s.autor || 'Gabriel');
      if (!person) continue;
      person.simulators += 1;
    }

    // 3. Ideias de funcionalidades aprovadas na época v5.6.0 (+3 pts)
    const ideaList = Array.isArray(ideas) ? ideas : [];
    for (let i = 0; i < ideaList.length; i++) {
      const it = ideaList[i];
      if (!isAfterEpoch(it.created_at, epochMs)) continue;
      const person = ensurePerson(it.author_name);
      if (!person) continue;
      const pts = Number.isFinite(Number(it.points)) ? Number(it.points) : POINTS.idea;
      person.ideasCount += 1;
      person.ideaPoints = roundPts(person.ideaPoints + pts);
    }

    // 4. Pontos de Estudo agregados pelo servidor (Simuladores HTML + Blocos de Guia + Guias 100%)
    if (studyList.length > 0) {
      for (let i = 0; i < studyList.length; i++) {
        const st = studyList[i];
        const person = ensurePerson(st.display_name || st.username);
        if (!person) continue;
        person.simStudyPoints = roundPts(person.simStudyPoints + (Number(st.sim_points) || 0));
        person.simAttemptsCredited += Math.max(0, parseInt(st.sim_attempts_credited, 10) || 0);
        person.simPerfectCount += Math.max(0, parseInt(st.sim_perfect_count, 10) || 0);
        person.guideBlocksCount += Math.max(0, parseInt(st.guide_blocks_count, 10) || 0);
        person.guideBlockPoints = roundPts(person.guideBlockPoints + (Number(st.guide_block_points) || 0));
        person.guidesCount += Math.max(0, parseInt(st.guides_completed, 10) || 0);
        person.guidePoints = roundPts(person.guidePoints + (Number(st.guide_completion_points) || 0));
      }
    } else {
      const guidesList = Array.isArray(completedGuides) ? completedGuides : (Array.isArray(_cachedCompletedGuides) ? _cachedCompletedGuides : []);
      for (let i = 0; i < guidesList.length; i++) {
        const g = guidesList[i];
        const person = ensurePerson(g.display_name || g.username);
        if (!person) continue;
        const cnt = Math.max(0, parseInt(g.guides_completed, 10) || 0);
        person.guidesCount += cnt;
        person.guidePoints = roundPts(person.guidePoints + cnt * POINTS.guide);
      }
    }

    const all = Array.from(entries.values()).map(function (e) {
      e.studyTotalPoints = roundPts(e.simStudyPoints + e.guideBlockPoints + e.guidePoints);
      e.totalPoints = roundPts(
        e.powerpoints * POINTS.powerpoint +
        e.resumos * POINTS.resumos +
        e.simulators * POINTS.simulator +
        e.ideaPoints +
        e.studyTotalPoints
      );
      return e;
    });

    const overall = all.slice().sort(function (a, b) {
      if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
      if (b.studyTotalPoints !== a.studyTotalPoints) return b.studyTotalPoints - a.studyTotalPoints;
      if (b.simulators !== a.simulators) return b.simulators - a.simulators;
      if (b.resumos !== a.resumos) return b.resumos - a.resumos;
      if (b.powerpoints !== a.powerpoints) return b.powerpoints - a.powerpoints;
      return a.display_name.localeCompare(b.display_name, 'pt');
    });

    function rankBy(field) {
      return all
        .filter(function (e) { return e[field] > 0; })
        .sort(function (a, b) {
          if (b[field] !== a[field]) return b[field] - a[field];
          if (b.totalPoints !== a.totalPoints) return b.totalPoints - a.totalPoints;
          return a.display_name.localeCompare(b.display_name, 'pt');
        });
    }

    return {
      pointsEpochMs: epochMs,
      overall,
      top3: overall.filter(function (e) { return e.totalPoints > 0; }).slice(0, 3),
      byCategory: {
        studySims: rankBy('simStudyPoints'),
        guideStudy: rankBy('guideBlockPoints'),
        powerpoints: rankBy('powerpoints'),
        resumos: rankBy('resumos'),
        simulators: rankBy('simulators'),
        ideas: rankBy('ideaPoints'),
        guides: rankBy('guidePoints'),
      },
    };
  }

  function buildPodiumSlot(entry, rank) {
    const medal = rank === 1 ? '🥇' : rank === 2 ? '🥈' : '🥉';
    const cls = rank === 1 ? 'podium-slot is-first' : rank === 2 ? 'podium-slot is-second' : 'podium-slot is-third';
    if (!entry) {
      return `
        <div class="${cls} is-vacant">
          <div class="podium-avatar-wrap">
            <span class="podium-medal" aria-hidden="true">${medal}</span>
            <div class="profile-avatar-box profile-avatar-podium podium-vacant-avatar">?</div>
          </div>
          <strong class="podium-name">Lugar livre</strong>
          <span class="podium-pts">0 pts</span>
          <div class="podium-pedestal"><span>${rank}.º</span></div>
        </div>
      `;
    }
    const rwBanner = window.PortalRewards && typeof window.PortalRewards.getBannerClassFor === 'function' ? window.PortalRewards.getBannerClassFor(entry) : '';
    return `
      <div class="${cls} rw-inspectable" data-inspect-name="${escapeHtml(entry.display_name)}" data-inspect-user="${escapeHtml(entry.username || '')}" title="Clica para inspecionar ${escapeHtml(entry.display_name)}">
        ${rwBanner && rwBanner !== 'rw-banner-none' ? `<div class="podium-slot-banner ${rwBanner}" aria-hidden="true"></div>` : ''}
        <div class="podium-avatar-wrap">
          <span class="podium-medal" aria-hidden="true">${medal}</span>
          ${window.PortalRewards ? window.PortalRewards.decorateAvatarHtml(buildAvatarHtml(entry, 'profile-avatar-podium'), entry) : buildAvatarHtml(entry, 'profile-avatar-podium')}
        </div>
        <strong class="podium-name ${window.PortalRewards ? window.PortalRewards.getNameEffectClassFor(entry) : ''}">${escapeHtml(entry.display_name)}</strong>
        ${window.PortalRewards ? window.PortalRewards.getTitleBadgeHtml(entry, { compact: true }) : ''}
        <span class="podium-pts">${formatPts(entry.totalPoints)} ${entry.totalPoints === 1 ? 'pt' : 'pts'}</span>
        <div class="podium-pedestal"><span>${rank}.º</span></div>
      </div>
    `;
  }

  function buildMiniCategoryCard(title, icon, list, valueFormatter, currentNameKey) {
    const top = list.slice(0, 5);
    return `
      <article class="podium-mini-card">
        <div class="podium-mini-head">
          <span aria-hidden="true">${icon}</span>
          <h4>${escapeHtml(title)}</h4>
        </div>
        ${top.length === 0 ? `
          <p class="podium-mini-empty">Ainda sem pontos</p>
        ` : `
          <ol class="podium-mini-list">
            ${top.map(function (item, idx) {
              const isMe = currentNameKey && item.key === currentNameKey;
              return `
                <li class="${isMe ? 'is-me' : ''}">
                  <span class="podium-mini-rank">${idx + 1}.º</span>
                  ${window.PortalRewards ? window.PortalRewards.decorateAvatarHtml(buildAvatarHtml(item, 'profile-avatar-xs'), item) : buildAvatarHtml(item, 'profile-avatar-xs')}
                  <span class="podium-mini-name ${window.PortalRewards ? window.PortalRewards.getNameEffectClassFor(item) : ''}">${escapeHtml(item.display_name)}</span>
                  <strong class="podium-mini-val">${escapeHtml(valueFormatter(item))}</strong>
                </li>
              `;
            }).join('')}
          </ol>
        `}
      </article>
    `;
  }

  function renderPodiumModal(container, ctx) {
    if (!Array.isArray(ctx.studySummary) && _cachedStudySummary === null) {
      fetchStudyPointsSummary(false).then(function (rows) {
        if (Array.isArray(rows) && container && container.isConnected) {
          renderPodiumModal(container, Object.assign({}, ctx, { studySummary: rows }));
        }
      });
    }
    if (!Array.isArray(ctx.completedGuides) && _cachedCompletedGuides === null) {
      fetchCompletedGuidesSummary(false).then(function (rows) {
        if (Array.isArray(rows) && rows.length > 0 && container && container.isConnected) {
          renderPodiumModal(container, Object.assign({}, ctx, { completedGuides: rows }));
        }
      });
    }
    const board = computeLeaderboard(ctx);
    if (window.PortalRewards && typeof window.PortalRewards.syncFromLeaderboard === 'function' && ctx.currentProfile) {
      window.PortalRewards.syncFromLeaderboard(board, ctx.currentProfile, ctx.publicProfiles);
    }
    if (window.PortalRewards && typeof window.PortalRewards.fetchPublicCosmetics === 'function' && !ctx._cosmeticsFetched) {
      window.PortalRewards.fetchPublicCosmetics(false).then(function () {
        if (container && container.isConnected) {
          renderPodiumModal(container, Object.assign({}, ctx, { _cosmeticsFetched: true }));
        }
      });
    }
    const currentKey = ctx.currentProfile ? normName(ctx.currentProfile.display_name) : '';
    const first = board.top3[0] || null;
    const second = board.top3[1] || null;
    const third = board.top3[2] || null;
    const activeKeys = new Set(board.overall.map(function (e) { return e.key; }));
    const rawIdeasList = Array.isArray(ctx.ideas) ? ctx.ideas : [];
    const ideasList = rawIdeasList.filter(function (it) {
      if (!isAfterEpoch(it.created_at, board.pointsEpochMs)) return false;
      if (activeKeys.size === 0) return true;
      const k = normName(it.author_name);
      return activeKeys.has(k) || board.overall.some(function (e) { return normName(e.username) === k; });
    });

    container.innerHTML = `
      <div class="podium-stack">
        <div class="podium-top-bar">
        <div class="podium-rules-bar">
          <span class="podium-rule-chip">PPT: <strong>0,5 pt</strong></span>
          <span class="podium-rule-chip">Resumo / Sim. Criado: <strong>1 pt</strong></span>
          <span class="podium-rule-chip is-highlight podium-tip-trigger" tabindex="0" aria-describedby="podium-sim-tip">Simulador feito: <strong>até 5 pts</strong><span class="podium-tip-icon" aria-hidden="true">ⓘ</span><span id="podium-sim-tip" class="podium-tooltip" role="tooltip">Por cada simulador HTML: <strong>+1 pt</strong> na 1.ª positiva (≥50%), <strong>+0,25 pt</strong> nas 10 repetições seguintes (máx. 3/dia, intervalo 5m) e <strong>+1,5 pt</strong> no 1.º 20/20 (≥10 perg.). Teto: <strong>5 pts</strong>/simulador.</span></span>
          <span class="podium-rule-chip is-highlight">Bloco Guia: <strong>1 pt</strong> (<strong>1,5</strong> Co-op)</span>
          <span class="podium-rule-chip is-highlight">Guia 100%: <strong>+5 pts</strong></span>
          <span class="podium-rule-chip is-highlight podium-tip-trigger" tabindex="0" aria-describedby="podium-idea-tip">Ideia: <strong>3 pts</strong><span class="podium-tip-icon" aria-hidden="true">ⓘ</span><span id="podium-idea-tip" class="podium-tooltip" role="tooltip">Tens uma ideia de funcionalidade ou melhoria para o site? Diz ao Gabriel — se for adicionada ao LTDIA Hub, ganhas <strong>+3 pontos</strong>!</span></span>
        </div>
        <button type="button" id="podium-open-rewards-btn" class="btn btn-primary btn-sm">★ Recompensas & Tema →</button>
        </div>

        <section class="podium-stage" aria-label="Top 3 Contribuidores">
          ${buildPodiumSlot(second, 2)}
          ${buildPodiumSlot(first, 1)}
          ${buildPodiumSlot(third, 3)}
        </section>

        <section class="podium-section">
          <h4 class="prefs-title">Ranking Geral da Turma (Temporada 2 · v5.6)</h4>
          <div class="admin-table-wrap">
            <table class="admin-table podium-table">
              <thead>
                <tr>
                  <th>#</th>
                  <th>Colega</th>
                  <th>Estudo (Sim.)</th>
                  <th>Blocos / Guias</th>
                  <th>PPT</th>
                  <th>Res. + Sim.</th>
                  <th>Ideias</th>
                  <th>Total</th>
                </tr>
              </thead>
              <tbody>
                ${board.overall.length === 0 ? `
                  <tr><td colspan="8" style="text-align:center;color:var(--text-muted);padding:1.25rem;">Ainda sem pontos registados nesta temporada.</td></tr>
                ` : board.overall.map(function (row, idx) {
                  const isMe = currentKey && row.key === currentKey;
                  const rankBadge = idx === 0 && row.totalPoints > 0 ? '🥇' : idx === 1 && row.totalPoints > 0 ? '🥈' : idx === 2 && row.totalPoints > 0 ? '🥉' : `${idx + 1}.º`;
                  const guidePtsTot = roundPts(row.guideBlockPoints + row.guidePoints);
                  const contribResSim = row.resumos + row.simulators;
                  return `
                    <tr class="${isMe ? 'podium-row-me ' : ''}rw-inspectable" data-inspect-name="${escapeHtml(row.display_name)}" data-inspect-user="${escapeHtml(row.username || '')}" title="Clica para inspecionar ${escapeHtml(row.display_name)}">
                      <td class="podium-rank-cell">${rankBadge}</td>
                      <td>
                        <div class="admin-user-cell">
                          ${window.PortalRewards ? window.PortalRewards.decorateAvatarHtml(buildAvatarHtml(row, 'profile-avatar-sm'), row) : buildAvatarHtml(row, 'profile-avatar-sm')}
                          <div>
                            <strong class="${window.PortalRewards ? window.PortalRewards.getNameEffectClassFor(row) : ''}">${escapeHtml(row.display_name)}</strong>
                            ${isMe ? '<span class="badge badge-tipo-oficial" style="margin-left:0.35rem;">Tu</span>' : ''}
                            ${window.PortalRewards ? ('<div style="margin-top:0.15rem;">' + window.PortalRewards.getTitleBadgeHtml(row, { compact: true }) + '</div>') : ''}
                          </div>
                        </div>
                      </td>
                      <td>${row.simStudyPoints > 0 ? `${formatPts(row.simStudyPoints)} <span class="field-hint">(${row.simAttemptsCredited}${row.simPerfectCount > 0 ? ` · ${row.simPerfectCount}×20` : ''})</span>` : '0'}</td>
                      <td>${guidePtsTot > 0 ? `${formatPts(guidePtsTot)} <span class="field-hint">(${row.guideBlocksCount}B${row.guidesCount > 0 ? ` + ${row.guidesCount}G` : ''})</span>` : '0'}</td>
                      <td>${row.powerpoints > 0 ? `${row.powerpoints} <span class="field-hint">(+${formatPts(row.powerpoints * POINTS.powerpoint)})</span>` : '0'}</td>
                      <td>${contribResSim}</td>
                      <td>${row.ideasCount > 0 ? `${row.ideasCount} <span class="field-hint">(+${formatPts(row.ideaPoints)})</span>` : '0'}</td>
                      <td><strong class="podium-total-pill">${formatPts(row.totalPoints)} ${row.totalPoints === 1 ? 'pt' : 'pts'}</strong></td>
                    </tr>
                  `;
                }).join('')}
              </tbody>
            </table>
          </div>
        </section>

        <section class="podium-section">
          <h4 class="prefs-title">Rankings por Categoria</h4>
          <div class="podium-mini-grid">
            ${buildMiniCategoryCard('Simuladores Feitos', '<svg class="icon" aria-hidden="true"><use href="#i-practice"></use></svg>', board.byCategory.studySims, function (e) { return `${formatPts(e.simStudyPoints)} pts`; }, currentKey)}
            ${buildMiniCategoryCard('Blocos Ultimate Guia', '<svg class="icon" aria-hidden="true"><use href="#i-book"></use></svg>', board.byCategory.guideStudy, function (e) { return `${e.guideBlocksCount}B (+${formatPts(e.guideBlockPoints)})`; }, currentKey)}
            ${buildMiniCategoryCard('PowerPoints (0,5 pt)', '<svg class="icon" aria-hidden="true"><use href="#i-slides"></use></svg>', board.byCategory.powerpoints, function (e) { return `${e.powerpoints} (+${formatPts(e.powerpoints * POINTS.powerpoint)})`; }, currentKey)}
            ${buildMiniCategoryCard('Resumos & Testes Criados', '<svg class="icon" aria-hidden="true"><use href="#i-notes"></use></svg>', board.overall.filter(function (e) { return (e.resumos + e.simulators) > 0; }).sort(function (a, b) { return (b.resumos + b.simulators) - (a.resumos + a.simulators); }), function (e) { return `${e.resumos + e.simulators}`; }, currentKey)}
            ${buildMiniCategoryCard('Ideias (+3 pts)', '<svg class="icon" aria-hidden="true"><use href="#i-bulb"></use></svg>', board.byCategory.ideas, function (e) { return `${e.ideasCount} (+${formatPts(e.ideaPoints)})`; }, currentKey)}
            ${buildMiniCategoryCard('Guias 100% (+5 pts)', '<svg class="icon" aria-hidden="true"><use href="#i-trophy"></use></svg>', board.byCategory.guides, function (e) { return `${e.guidesCount} (+${formatPts(e.guidePoints)})`; }, currentKey)}
          </div>
        </section>

        ${ideasList.length > 0 ? `
          <section class="podium-section">
            <h4 class="prefs-title">Mural de Ideias Implementadas (${ideasList.length})</h4>
            <div class="podium-ideas-list">
              ${ideasList.slice(0, 12).map(function (it) {
                return `
                  <div class="podium-idea-item">
                    <div class="podium-idea-main">
                      <strong><svg class="icon" aria-hidden="true"><use href="#i-bulb"></use></svg><span>${escapeHtml(it.titulo)}</span></strong>
                      ${it.descricao ? `<span class="podium-idea-desc">${escapeHtml(it.descricao)}</span>` : ''}
                    </div>
                    <div class="podium-idea-meta">
                      <span>por <strong>${escapeHtml(it.author_name)}</strong></span>
                      <span class="badge badge-tipo-exame">+${it.points} pts</span>
                      <span class="field-hint">${escapeHtml(formatDatePt(it.created_at))}</span>
                    </div>
                  </div>
                `;
              }).join('')}
            </div>
          </section>
        ` : ''}
      </div>
    `;

    const rwBtn = container.querySelector('#podium-open-rewards-btn');
    if (rwBtn && window.PortalRewards && typeof window.PortalRewards.openRewardsModal === 'function') {
      rwBtn.addEventListener('click', function () {
        window.PortalRewards.openRewardsModal('overview');
      });
    }
    container.querySelectorAll('[data-inspect-name]').forEach(function (el) {
      el.addEventListener('click', function () {
        if (!window.PortalRewards || typeof window.PortalRewards.openInspectModal !== 'function') return;
        window.PortalRewards.openInspectModal({
          display_name: el.getAttribute('data-inspect-name') || '',
          username: el.getAttribute('data-inspect-user') || '',
        });
      });
    });
  }

  window.PortalPodium = {
    POINTS,
    PRE_V560_SIM_IDS,
    roundPts,
    formatPts,
    fetchFeatureIdeas,
    fetchCompletedGuidesSummary,
    fetchStudyPointsSummary,
    getCachedStudySummary,
    getCachedPointsEpochMs,
    awardFeatureIdea,
    deleteFeatureIdea,
    computeLeaderboard,
    renderPodiumModal,
  };
})();
