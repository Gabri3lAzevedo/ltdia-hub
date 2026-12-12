-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 18 (v4.9) — Presença Precisa (is_online + leave_presence + janela 90s)
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. COLUNA is_online EM public.profiles + ÍNDICE PARCIAL LEVE
alter table public.profiles
  add column if not exists is_online boolean not null default false;

create index if not exists idx_profiles_online_seen
  on public.profiles (last_seen_at desc)
  where is_online = true;

-- 2. PROTEGER is_online NO TRIGGER BEFORE UPDATE DE public.profiles
-- Mantém id/username/role/created_at SEMPRE bloqueados para não-admins,
-- e só liberta as colunas de presença quando app.presence_rpc = '1'
create or replace function public.handle_profile_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_presence_rpc boolean := (current_setting('app.presence_rpc', true) = '1');
begin
  if not public.is_admin() then
    new.id := old.id;
    new.username := old.username;
    new.role := old.role;
    new.created_at := old.created_at;
    if not v_is_presence_rpc then
      new.last_seen_at := old.last_seen_at;
      new.visit_count := old.visit_count;
      new.last_course_id := old.last_course_id;
      new.last_section := old.last_section;
      new.is_online := old.is_online;
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_before_update on public.profiles;
create trigger trg_profiles_before_update
  before update on public.profiles
  for each row execute function public.handle_profile_before_update();

-- 3. ATUALIZAR ping_presence PARA MARCAR is_online = true
create or replace function public.ping_presence(
  p_course_id text default null,
  p_section text default null,
  p_count_visit boolean default false
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_now timestamptz := now();
  v_today date := (now() at time zone 'Europe/Lisbon')::date;
  v_prev_seen timestamptz;
  v_prev_visits integer;
  v_new_visits integer;
  v_should_count boolean := false;
  v_course text;
  v_section text;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  v_course := nullif(lower(trim(coalesce(p_course_id, ''))), '');
  if v_course is not null and v_course !~ '^[a-z0-9-]{2,20}$' then
    v_course := null;
  end if;

  v_section := nullif(lower(trim(coalesce(p_section, ''))), '');
  if v_section is not null and v_section not in ('hub', 'powerpoint', 'resumos', 'testes', 'exame', 'simulador', 'material', 'admin') then
    v_section := null;
  end if;

  select p.last_seen_at, coalesce(p.visit_count, 0)
    into v_prev_seen, v_prev_visits
    from public.profiles p
   where p.id = v_uid
   for update;

  if not found then
    return jsonb_build_object('ok', false);
  end if;

  if coalesce(p_count_visit, false)
     and (v_prev_seen is null or (v_now - v_prev_seen) >= interval '30 minutes') then
    v_should_count := true;
  end if;

  v_new_visits := case when v_should_count then v_prev_visits + 1 else v_prev_visits end;

  perform set_config('app.presence_rpc', '1', true);

  update public.profiles
     set is_online = true,
         last_seen_at = v_now,
         visit_count = v_new_visits,
         last_course_id = case
           when v_course is not null then v_course
           when v_section in ('hub', 'admin') then null
           else last_course_id
         end,
         last_section = coalesce(v_section, last_section)
   where id = v_uid;

  perform set_config('app.presence_rpc', '0', true);

  if v_should_count then
    insert into public.site_visits_daily (visit_date, total_visits, unique_users)
    values (v_today, 1, array[v_uid])
    on conflict (visit_date) do update
      set total_visits = site_visits_daily.total_visits + 1,
          unique_users = case
            when v_uid = any(site_visits_daily.unique_users) then site_visits_daily.unique_users
            else array_append(site_visits_daily.unique_users, v_uid)
          end;
  end if;

  return jsonb_build_object(
    'ok', true,
    'last_seen_at', v_now,
    'visit_count', v_new_visits,
    'counted', v_should_count
  );
end;
$$;

revoke all on function public.ping_presence(text, text, boolean) from public, anon;
grant execute on function public.ping_presence(text, text, boolean) to authenticated;

-- 4. NOVA RPC leave_presence — MARCA is_online = false IMEDIATAMENTE AO SAIR/INATIVIDADE
create or replace function public.leave_presence()
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  perform set_config('app.presence_rpc', '1', true);

  update public.profiles
     set is_online = false,
         last_seen_at = now()
   where id = v_uid;

  perform set_config('app.presence_rpc', '0', true);

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.leave_presence() from public, anon;
grant execute on function public.leave_presence() to authenticated;

-- 5. ATUALIZAR get_recent_presence: EXIGE is_online = true E JANELA CURTA (90s POR OMISSÃO)
create or replace function public.get_recent_presence(
  p_minutes integer default 1
)
returns table (
  user_id uuid,
  display_name text,
  last_seen_at timestamptz,
  last_course_id text,
  last_section text
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_secs integer;
begin
  if auth.uid() is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  -- p_minutes <= 1 usa 90s (margem segura para heartbeat de 45s sem manter fantasmas 3 min)
  v_secs := case
    when coalesce(p_minutes, 1) <= 1 then 90
    else least(p_minutes * 60, 3600)
  end;

  return query
  select
    p.id as user_id,
    p.display_name,
    p.last_seen_at,
    p.last_course_id,
    p.last_section
  from public.profiles p
  where p.is_online = true
    and p.last_seen_at is not null
    and p.last_seen_at >= now() - make_interval(secs => v_secs)
  order by p.last_seen_at desc;
end;
$$;

revoke all on function public.get_recent_presence(integer) from public, anon;
grant execute on function public.get_recent_presence(integer) to authenticated;

notify pgrst, 'reload schema';
