-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 30 (v5.7.1) — Evento Oficial da Temporada 2 no Pulso da Turma
-- Executar UMA vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

do $$
begin
  if not exists (
    select 1
      from public.activity_feed
     where context_label = 'season2_launch_v57'
  ) then
    insert into public.activity_feed (
      user_id,
      author_name,
      action_type,
      course_id,
      course_sigla,
      section,
      context_label,
      summary,
      item_count,
      created_at
    ) values (
      null,
      'Temporada 2',
      'marco',
      null,
      'LTDIA',
      null,
      'season2_launch_v57',
      'Arrancou a Temporada 2! Todos a 0 pts — estuda, acende a 1.ª Faísca (5 pts), ativa Co-op e sobe no Pódio até ao fim do ano!',
      1,
      now()
    );
  end if;
end $$;
