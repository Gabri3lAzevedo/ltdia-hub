-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 31 (v5.7.2) — Limpeza de Tentativas Legadas de Guias + Pulso Temporada 2
-- Executar UMA vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. Remover registos fantasmas de Ultimate Guias antigos em public.attempts (ex.: 0/23 MAT)
delete from public.attempts
 where simulator_id ~* 'ultimate[-_\s]?guia|ultimate[-_\s]?exame|mat_teste3_ultimate'
    or storage_key  ~* 'ultimate[-_\s]?guia|ultimate[-_\s]?exame|mat_teste3_ultimate';

-- 2. Garantir anúncio oficial da Temporada 2 no Pulso da Turma (caso a Fase 30 não tenha corrido)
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
