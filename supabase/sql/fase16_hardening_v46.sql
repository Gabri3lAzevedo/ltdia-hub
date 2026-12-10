-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 16 (v4.6) — Hardening de RPCs (REVOKE PUBLIC/anon), rename_material_group,
--                  CHECK de links externos e reset de app.presence_rpc
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. FECHAR get_recent_presence A ANÓNIMOS (VALIDAR auth.uid() + REVOKE PUBLIC/anon)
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
    p.display_name,
    p.last_seen_at,
    p.last_course_id,
    p.last_section
  from public.profiles p
  where p.last_seen_at is not null
    and p.last_seen_at >= now() - make_interval(mins => greatest(1, least(coalesce(p_minutes, 3), 60)))
  order by p.last_seen_at desc;
end;
$$;

revoke all on function public.get_recent_presence(integer) from public, anon;
grant execute on function public.get_recent_presence(integer) to authenticated;

-- 2. RESTRINGIR get_visit_stats APENAS A MODERADORES (is_admin())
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
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Apenas o moderador pode consultar estatísticas globais de visitas.';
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

revoke all on function public.get_visit_stats() from public, anon;
grant execute on function public.get_visit_stats() to authenticated;

-- 3. REPOR app.presence_rpc PARA '0' LOGO APÓS O UPDATE EM ping_presence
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
     set last_seen_at = v_now,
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

-- 4. CORRIGIR rename_material_group: NÃO-ADMINS SÓ RENOMEIAM SE TODOS OS FICHEIROS FOREM SEUS E NUNCA 'Geral'
create or replace function public.rename_material_group(
  p_course_id text,
  p_section text,
  p_old_group text,
  p_new_group text
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_is_admin boolean;
  v_old text;
  v_new text;
  v_all_mine boolean;
  v_count integer := 0;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  v_old := coalesce(nullif(trim(p_old_group), ''), 'Geral');
  v_new := trim(coalesce(p_new_group, ''));

  if char_length(v_new) < 1 or char_length(v_new) > 80 then
    raise exception 'O nome da categoria deve ter entre 1 e 80 carateres.';
  end if;

  v_is_admin := public.is_admin();

  if not v_is_admin and lower(v_old) = 'geral' then
    raise exception 'Apenas o moderador pode renomear a categoria Geral.';
  end if;

  select bool_and(m.uploaded_by = v_uid)
    into v_all_mine
    from public.materials m
   where m.course_id = p_course_id
     and m.section = p_section
     and coalesce(nullif(trim(m.grupo), ''), 'Geral') = v_old;

  if v_all_mine is null then
    return 0;
  end if;

  if not (v_is_admin or v_all_mine) then
    raise exception 'Apenas o moderador ou o autor de todos os ficheiros desta categoria pode renomeá-la.';
  end if;

  update public.materials m
     set grupo = v_new
   where m.course_id = p_course_id
     and m.section = p_section
     and coalesce(nullif(trim(m.grupo), ''), 'Geral') = v_old;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

revoke all on function public.rename_material_group(text, text, text, text) from public, anon;
grant execute on function public.rename_material_group(text, text, text, text) to authenticated;

-- 5. REVOGAR PUBLIC/anon EM pin_chat_message
do $$
begin
  if to_regprocedure('public.pin_chat_message(bigint, boolean)') is not null then
    revoke all on function public.pin_chat_message(bigint, boolean) from public, anon;
    grant execute on function public.pin_chat_message(bigint, boolean) to authenticated;
  end if;
end $$;

-- 6. COERÊNCIA DE LINKS EXTERNOS EM public.materials (CHECK + PROTEÇÃO DE filename NO TRIGGER)
alter table public.materials
  drop constraint if exists materials_link_requires_url_chk;

alter table public.materials
  add constraint materials_link_requires_url_chk
  check (
    lower(file_ext) <> 'link'
    or (external_url is not null and trim(external_url) <> '')
  );

create or replace function public.handle_material_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    new.course_id := old.course_id;
    new.section := old.section;
    new.file_ext := old.file_ext;
    new.mime_type := old.mime_type;
    new.size_bytes := old.size_bytes;
    new.storage_path := old.storage_path;
    new.uploaded_by := old.uploaded_by;
    new.created_at := old.created_at;
    if lower(coalesce(old.file_ext, '')) <> 'link' then
      new.filename := old.filename;
      new.external_url := old.external_url;
    else
      if new.external_url is null or trim(new.external_url) = '' then
        new.external_url := old.external_url;
      end if;
      if new.external_url is not distinct from old.external_url then
        new.filename := old.filename;
      end if;
    end if;
    if pg_trigger_depth() <= 1 then
      new.author_name := old.author_name;
    end if;
  end if;
  return new;
end;
$$;

notify pgrst, 'reload schema';
