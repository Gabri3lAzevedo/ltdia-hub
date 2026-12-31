-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 32 (v5.8.0) — Telemetria Leve de Utilização & Funil (Admin-Only)
-- Executar UMA vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. TABELA DE EVENTOS DE NAVEGAÇÃO (RETENÇÃO AUTOMÁTICA 30 DIAS)
create table if not exists public.usage_events (
  id bigserial primary key,
  user_id uuid not null references public.profiles(id) on delete cascade,
  session_id text not null check (char_length(session_id) between 4 and 40),
  event_type text not null check (event_type in (
    'session_start', 'session_end', 'screen_view',
    'course_open', 'section_view', 'material_open',
    'sim_open', 'sim_submit', 'guide_open', 'guide_block', 'ui_open'
  )),
  course_id text,
  section text,
  target_id text,
  target_label text,
  duration_sec integer check (duration_sec is null or duration_sec between 0 and 86400),
  is_mobile boolean not null default false,
  meta jsonb not null default '{}'::jsonb check (pg_column_size(meta) <= 1024),
  created_at timestamptz not null default now()
);

create index if not exists idx_usage_events_created_at
  on public.usage_events (created_at desc);

create index if not exists idx_usage_events_user_created
  on public.usage_events (user_id, created_at desc);

alter table public.usage_events enable row level security;

drop policy if exists "usage_events_select_admin" on public.usage_events;
create policy "usage_events_select_admin" on public.usage_events
  for select to authenticated
  using (public.is_admin());

drop policy if exists "usage_events_insert_own" on public.usage_events;
create policy "usage_events_insert_own" on public.usage_events
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "usage_events_delete_admin" on public.usage_events;
create policy "usage_events_delete_admin" on public.usage_events
  for delete to authenticated
  using (public.is_admin());

grant select, insert, delete on public.usage_events to authenticated;

-- 2. RPC BATCH ASSÍNCRONA PARA REGISTAR EVENTOS (COM SANITIZAÇÃO E LIMPEZA > 30 DIAS)
create or replace function public.log_usage_events(
  p_events jsonb
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_item jsonb;
  v_type text;
  v_sid text;
  v_course text;
  v_sec text;
  v_tid text;
  v_tlbl text;
  v_dur integer;
  v_mob boolean;
  v_meta jsonb;
  v_ts timestamptz;
  v_inserted integer := 0;
  v_allowed constant text[] := array[
    'session_start', 'session_end', 'screen_view',
    'course_open', 'section_view', 'material_open',
    'sim_open', 'sim_submit', 'guide_open', 'guide_block', 'ui_open'
  ];
begin
  if v_uid is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  if p_events is null or jsonb_typeof(p_events) <> 'array' then
    return jsonb_build_object('ok', false, 'inserted', 0);
  end if;

  for v_item in
    select elem
      from jsonb_array_elements(p_events) with ordinality as t(elem, ord)
     where ord <= 25
  loop
    if jsonb_typeof(v_item) <> 'object' then
      continue;
    end if;

    v_type := lower(trim(coalesce(v_item ->> 'event_type', '')));
    if not (v_type = any(v_allowed)) then
      continue;
    end if;

    v_sid := left(trim(coalesce(v_item ->> 'session_id', '')), 40);
    if char_length(v_sid) < 4 then
      v_sid := 'sess_' || substr(md5(v_uid::text || date_trunc('hour', now())::text), 1, 10);
    end if;

    v_course := nullif(left(lower(trim(coalesce(v_item ->> 'course_id', ''))), 30), '');
    v_sec := nullif(left(lower(trim(coalesce(v_item ->> 'section', ''))), 30), '');
    v_tid := nullif(left(trim(coalesce(v_item ->> 'target_id', '')), 120), '');
    v_tlbl := nullif(left(trim(coalesce(v_item ->> 'target_label', '')), 160), '');
    v_mob := coalesce((v_item ->> 'is_mobile')::boolean, false);

    v_dur := null;
    if (v_item ->> 'duration_sec') ~ '^\d+$' then
      v_dur := greatest(0, least(86400, (v_item ->> 'duration_sec')::integer));
    end if;

    v_meta := case
      when jsonb_typeof(v_item -> 'meta') = 'object' and pg_column_size(v_item -> 'meta') <= 900
        then v_item -> 'meta'
      else '{}'::jsonb
    end;

    v_ts := now();
    begin
      if coalesce(v_item ->> 'created_at', '') <> '' then
        v_ts := (v_item ->> 'created_at')::timestamptz;
        -- Impedir datas fora de janela razoável (-1h .. +5m)
        if v_ts < now() - interval '1 hour' or v_ts > now() + interval '5 minutes' then
          v_ts := now();
        end if;
      end if;
    exception when others then
      v_ts := now();
    end;

    insert into public.usage_events (
      user_id, session_id, event_type, course_id, section,
      target_id, target_label, duration_sec, is_mobile, meta, created_at
    ) values (
      v_uid, v_sid, v_type, v_course, v_sec,
      v_tid, v_tlbl, v_dur, v_mob, v_meta, v_ts
    );

    v_inserted := v_inserted + 1;
  end loop;

  -- Limpeza probabilística (~3%) de registos com mais de 30 dias para manter a tabela leve
  if random() < 0.03 then
    delete from public.usage_events
     where created_at < now() - interval '30 days';
  end if;

  return jsonb_build_object('ok', true, 'inserted', v_inserted);
end;
$$;

revoke all on function public.log_usage_events(jsonb) from public, anon;
grant execute on function public.log_usage_events(jsonb) to authenticated;

-- 3. RPC ADMIN-ONLY PARA CONSULTA NO PAINEL DE MODERAÇÃO
drop function if exists public.get_admin_usage_events(integer, integer);

create or replace function public.get_admin_usage_events(
  p_days integer default 14,
  p_limit integer default 1500
)
returns table (
  id bigint,
  user_id uuid,
  display_name text,
  username text,
  role text,
  session_id text,
  event_type text,
  course_id text,
  section text,
  target_id text,
  target_label text,
  duration_sec integer,
  is_mobile boolean,
  meta jsonb,
  created_at timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_days integer := greatest(1, least(30, coalesce(p_days, 14)));
  v_lim integer := greatest(50, least(2500, coalesce(p_limit, 1500)));
begin
  if not public.is_admin() then
    raise exception 'Acesso reservado a moderadores.';
  end if;

  return query
  select
    e.id,
    e.user_id,
    p.display_name,
    p.username,
    p.role,
    e.session_id,
    e.event_type,
    e.course_id,
    e.section,
    e.target_id,
    e.target_label,
    e.duration_sec,
    e.is_mobile,
    e.meta,
    e.created_at
  from public.usage_events e
  join public.profiles p on p.id = e.user_id
  where e.created_at >= now() - make_interval(days => v_days)
  order by e.created_at desc, e.id desc
  limit v_lim;
end;
$$;

revoke all on function public.get_admin_usage_events(integer, integer) from public, anon;
grant execute on function public.get_admin_usage_events(integer, integer) to authenticated;

notify pgrst, 'reload schema';
