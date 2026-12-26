-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 27 (v5.5.1) — Cosméticos Públicos no Ecrã "Quem está a estudar?" (anon + authenticated)
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

alter table public.profiles
  add column if not exists avatar_frame text not null default 'none',
  add column if not exists user_title text not null default 'none',
  add column if not exists name_effect text not null default 'none',
  add column if not exists secret_unlocks jsonb not null default '[]'::jsonb,
  add column if not exists profile_banner text not null default 'none',
  add column if not exists chat_accent text not null default 'none';

drop function if exists public.get_public_cosmetics();

create or replace function public.get_public_cosmetics()
returns table (
  user_id uuid,
  username text,
  display_name text,
  avatar_frame text,
  user_title text,
  name_effect text,
  secret_unlocks jsonb,
  profile_banner text,
  chat_accent text
)
language plpgsql
stable
security definer
set search_path = public
as $$
begin
  -- Leitura pública segura (tal como get_public_profiles) para mostrar molduras e efeitos
  -- no ecrã inicial "Quem está a estudar?" antes do login (não expõe emails nem passwords).
  return query
  select
    p.id as user_id,
    p.username,
    p.display_name,
    coalesce(nullif(trim(p.avatar_frame), ''), 'none') as avatar_frame,
    coalesce(nullif(trim(p.user_title), ''), 'none') as user_title,
    coalesce(nullif(trim(p.name_effect), ''), 'none') as name_effect,
    coalesce(p.secret_unlocks, '[]'::jsonb) as secret_unlocks,
    coalesce(nullif(trim(p.profile_banner), ''), 'none') as profile_banner,
    coalesce(nullif(trim(p.chat_accent), ''), 'none') as chat_accent
  from public.profiles p
  order by p.display_name asc;
end;
$$;

revoke all on function public.get_public_cosmetics() from public;
grant execute on function public.get_public_cosmetics() to anon, authenticated;

notify pgrst, 'reload schema';
