-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 15 (v4.5) — Presença Híbrida (Realtime + Heartbeat BD) & Contador de Visitas
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. COLUNAS DE PRESENÇA E VISITAS EM public.profiles
alter table public.profiles
  add column if not exists last_seen_at timestamptz;

alter table public.profiles
  add column if not exists visit_count integer not null default 0;

alter table public.profiles
  add column if not exists last_course_id text;

alter table public.profiles
  add column if not exists last_section text;

create index if not exists idx_profiles_last_seen_at
  on public.profiles (last_seen_at desc nulls last);

-- 2. CONTADOR DIÁRIO E HISTÓRICO DE VISITAS (AGREGADO, LEVE E SEM LOGS INFINITOS)
create table if not exists public.site_visits_daily (
  visit_date date primary key,
  total_visits integer not null default 0 check (total_visits >= 0),
  unique_users uuid[] not null default '{}'::uuid[]
);

alter table public.site_visits_daily enable row level security;

drop policy if exists "site_visits_daily_admin_select" on public.site_visits_daily;
create policy "site_visits_daily_admin_select" on public.site_visits_daily
  for select to authenticated
  using (public.is_admin());

-- 3. PROTEGER AS NOVAS COLUNAS NO TRIGGER BEFORE UPDATE DE public.profiles
-- Apenas a RPC ping_presence (app.presence_rpc = '1') ou um admin podem alterar contadores de visitas/presença
create or replace function public.handle_profile_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if current_setting('app.presence_rpc', true) = '1' then
    return new;
  end if;

  if not public.is_admin() then
    new.id := old.id;
    new.username := old.username;
    new.role := old.role;
    new.created_at := old.created_at;
    new.last_seen_at := old.last_seen_at;
    new.visit_count := old.visit_count;
    new.last_course_id := old.last_course_id;
    new.last_section := old.last_section;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_before_update on public.profiles;
create trigger trg_profiles_before_update
  before update on public.profiles
  for each row execute function public.handle_profile_before_update();

-- 4. RPC: ping_presence — REGISTA ATIVIDADE REAL E CONTA NOVA VISITA (JANELA ANTI-INFLAÇÃO DE 30 MIN)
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

  -- Lock da linha do perfil para evitar contagem duplicada em duas abas abertas ao mesmo tempo
  select p.last_seen_at, coalesce(p.visit_count, 0)
    into v_prev_seen, v_prev_visits
    from public.profiles p
   where p.id = v_uid
   for update;

  if not found then
    return jsonb_build_object('ok', false);
  end if;

  -- Só conta nova visita se passaram >= 30 minutos desde o último heartbeat (ou primeira visita)
  if coalesce(p_count_visit, false)
     and (v_prev_seen is null or (v_now - v_prev_seen) >= interval '30 minutes') then
    v_should_count := true;
  end if;

  v_new_visits := case when v_should_count then v_prev_visits + 1 else v_prev_visits end;

  perform set_config('app.presence_rpc', '1', true);

  update public.profiles
     set last_seen_at = v_now,
         visit_count = v_new_visits,
         last_course_id = case
           when v_course is not null then v_course
           when v_section in ('hub', 'admin') then null
           else last_course_id
         end,
         last_section = coalesce(v_section, last_section)
   where id = v_uid;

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

grant execute on function public.ping_presence(text, text, boolean) to authenticated;

-- 5. RPC: get_recent_presence — FALLBACK PERSISTENTE PARA QUANDO O WEBSOCKET REALTIME FALHA/SUSPENDE
create or replace function public.get_recent_presence(
  p_minutes integer default 3
)
returns table (
  user_id uuid,
  display_name text,
  last_seen_at timestamptz,
  last_course_id text,
  last_section text
)
language sql
stable
security definer
set search_path = public
as $$
  select
    p.id as user_id,
    p.display_name,
    p.last_seen_at,
    p.last_course_id,
    p.last_section
  from public.profiles p
  where p.last_seen_at is not null
    and p.last_seen_at >= now() - make_interval(mins => greatest(1, least(coalesce(p_minutes, 3), 60)))
  order by p.last_seen_at desc;
$$;

grant execute on function public.get_recent_presence(integer) to authenticated;

-- 6. RPC: get_visit_stats — CONTADOR DE VISITAS AGREGADO (TOTAL, HOJE, 7 DIAS E UTILIZADORES ÚNICOS)
create or replace function public.get_visit_stats()
returns jsonb
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_today date := (now() at time zone 'Europe/Lisbon')::date;
  v_total integer := 0;
  v_today_visits integer := 0;
  v_today_unique integer := 0;
  v_7d_visits integer := 0;
  v_7d_unique integer := 0;
begin
  if auth.uid() is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  select coalesce(sum(total_visits), 0)::int
    into v_total
    from public.site_visits_daily;

  select coalesce(total_visits, 0)::int,
         coalesce(array_length(unique_users, 1), 0)::int
    into v_today_visits, v_today_unique
    from public.site_visits_daily
   where visit_date = v_today;

  select coalesce(sum(total_visits), 0)::int
    into v_7d_visits
    from public.site_visits_daily
   where visit_date >= (v_today - 6);

  select count(distinct u)::int
    into v_7d_unique
    from public.site_visits_daily d,
         unnest(d.unique_users) as u
   where d.visit_date >= (v_today - 6);

  return jsonb_build_object(
    'total_visits', coalesce(v_total, 0),
    'visits_today', coalesce(v_today_visits, 0),
    'unique_today', coalesce(v_today_unique, 0),
    'visits_7d', coalesce(v_7d_visits, 0),
    'unique_7d', coalesce(v_7d_unique, 0)
  );
end;
$$;

grant execute on function public.get_visit_stats() to authenticated;

notify pgrst, 'reload schema';
