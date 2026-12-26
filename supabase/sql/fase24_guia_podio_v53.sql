-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 24 (v5.3.0) — Pontos no Pódio por Conclusão de Ultimate Guia (+5 pts)
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

create or replace function public.get_completed_study_guides_summary()
returns table (
  user_id uuid,
  display_name text,
  username text,
  guides_completed integer
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  if auth.uid() is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  return query
  select
    g.user_id,
    p.display_name,
    p.username,
    count(*)::integer as guides_completed
  from public.study_guide_progress g
  join public.profiles p on p.id = g.user_id
  where g.pct >= 100
    and g.guide_id not in ('template', '_template')
  group by g.user_id, p.display_name, p.username
  order by guides_completed desc, p.display_name asc;
end;
$$;

revoke all on function public.get_completed_study_guides_summary() from public, anon;
grant execute on function public.get_completed_study_guides_summary() to authenticated;

notify pgrst, 'reload schema';
