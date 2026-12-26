-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 25 (v5.4.0) — Cosméticos Públicos do Pódio, Efeitos de Nome & Títulos Secretos
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

alter table public.profiles
  add column if not exists avatar_frame text not null default 'none',
  add column if not exists user_title text not null default 'none',
  add column if not exists name_effect text not null default 'none',
  add column if not exists secret_unlocks jsonb not null default '[]'::jsonb;

create or replace function public.get_public_cosmetics()
returns table (
  user_id uuid,
  username text,
  display_name text,
  avatar_frame text,
  user_title text,
  name_effect text,
  secret_unlocks jsonb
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
    p.id as user_id,
    p.username,
    p.display_name,
    coalesce(nullif(trim(p.avatar_frame), ''), 'none') as avatar_frame,
    coalesce(nullif(trim(p.user_title), ''), 'none') as user_title,
    coalesce(nullif(trim(p.name_effect), ''), 'none') as name_effect,
    coalesce(p.secret_unlocks, '[]'::jsonb) as secret_unlocks
  from public.profiles p
  order by p.display_name asc;
end;
$$;

create or replace function public.set_my_cosmetics(
  p_avatar_frame text default null,
  p_user_title text default null,
  p_name_effect text default null,
  p_secret_unlocks jsonb default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_frame text;
  v_title text;
  v_effect text;
  v_secrets jsonb;
begin
  if v_uid is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  update public.profiles
  set
    avatar_frame = coalesce(nullif(left(trim(p_avatar_frame), 40), ''), avatar_frame),
    user_title = coalesce(nullif(left(trim(p_user_title), 60), ''), user_title),
    name_effect = coalesce(nullif(left(trim(p_name_effect), 40), ''), name_effect),
    secret_unlocks = case
      when p_secret_unlocks is not null and jsonb_typeof(p_secret_unlocks) = 'array' then p_secret_unlocks
      else secret_unlocks
    end
  where id = v_uid
  returning avatar_frame, user_title, name_effect, secret_unlocks
  into v_frame, v_title, v_effect, v_secrets;

  return jsonb_build_object(
    'user_id', v_uid,
    'avatar_frame', coalesce(v_frame, 'none'),
    'user_title', coalesce(v_title, 'none'),
    'name_effect', coalesce(v_effect, 'none'),
    'secret_unlocks', coalesce(v_secrets, '[]'::jsonb)
  );
end;
$$;

revoke all on function public.get_public_cosmetics() from public, anon;
grant execute on function public.get_public_cosmetics() to authenticated;

revoke all on function public.set_my_cosmetics(text, text, text, jsonb) from public, anon;
grant execute on function public.set_my_cosmetics(text, text, text, jsonb) to authenticated;

notify pgrst, 'reload schema';
