-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 29 (v5.7.0) — Presença em Guias + Co-op Sala de Estudo (1,5 pts/bloco)
--                    + Pulso da Turma (Novos eventos + Reações 1-clique)
-- Executar UMA vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. ADICIONAR last_guide_id A public.profiles PARA PRESENÇA PRECISA EM ULTIMATE GUIAS
alter table public.profiles
  add column if not exists last_guide_id text;

create index if not exists idx_profiles_online_guide
  on public.profiles (last_guide_id, last_course_id)
  where is_online = true;

-- Atualizar trigger de proteção de public.profiles (alinhado com Fase 19, sem visit_count)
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
      new.last_course_id := old.last_course_id;
      new.last_section := old.last_section;
      new.last_guide_id := old.last_guide_id;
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

-- 2. ATUALIZAR ping_presence PARA SUPORTAR section = 'guia' E p_guide_id
drop function if exists public.ping_presence(text, text, boolean);
drop function if exists public.ping_presence(text, text, boolean, text);

create or replace function public.ping_presence(
  p_course_id text default null,
  p_section text default null,
  p_count_visit boolean default false,
  p_guide_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_now timestamptz := now();
  v_course text;
  v_section text;
  v_guide text;
begin
  if v_uid is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  v_course := nullif(lower(trim(coalesce(p_course_id, ''))), '');
  if v_course is not null and v_course !~ '^[a-z0-9-]{2,20}$' then
    v_course := null;
  end if;

  v_section := nullif(lower(trim(coalesce(p_section, ''))), '');
  if v_section is not null and v_section not in ('hub', 'powerpoint', 'resumos', 'testes', 'exame', 'simulador', 'material', 'guia', 'admin') then
    v_section := null;
  end if;

  v_guide := nullif(trim(coalesce(p_guide_id, '')), '');
  if v_guide is not null and v_guide !~ '^[a-zA-Z0-9._-]{3,80}$' then
    v_guide := null;
  end if;

  perform set_config('app.presence_rpc', '1', true);

  update public.profiles
     set is_online = true,
         last_seen_at = v_now,
         last_course_id = case
           when v_course is not null then v_course
           when v_section in ('hub', 'admin') then null
           else last_course_id
         end,
         last_section = coalesce(v_section, last_section),
         last_guide_id = case
           when v_section = 'guia' and v_guide is not null then v_guide
           when v_section is not null and v_section <> 'guia' then null
           else last_guide_id
         end
   where id = v_uid;

  perform set_config('app.presence_rpc', '0', true);

  return jsonb_build_object(
    'ok', true,
    'last_seen_at', v_now
  );
end;
$$;

revoke all on function public.ping_presence(text, text, boolean, text) from public, anon;
grant execute on function public.ping_presence(text, text, boolean, text) to authenticated;

-- 3. ATUALIZAR get_recent_presence PARA INCLUIR last_guide_id
drop function if exists public.get_recent_presence(integer);

create or replace function public.get_recent_presence(
  p_minutes integer default 1
)
returns table (
  user_id uuid,
  display_name text,
  last_seen_at timestamptz,
  last_course_id text,
  last_section text,
  last_guide_id text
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
    p.last_section,
    p.last_guide_id
  from public.profiles p
  where p.is_online = true
    and p.last_seen_at is not null
    and p.last_seen_at >= now() - make_interval(secs => v_secs)
  order by p.last_seen_at desc;
end;
$$;

revoke all on function public.get_recent_presence(integer) from public, anon;
grant execute on function public.get_recent_presence(integer) to authenticated;

-- 4. ATUALIZAR claim_guide_block_credit COM VALIDAÇÃO SERVER-SIDE DE CO-OP (+1,50 PTS)
drop function if exists public.claim_guide_block_credit(text, integer, integer);
drop function if exists public.claim_guide_block_credit(text, integer, integer, text);

create or replace function public.claim_guide_block_credit(
  p_guide_id text,
  p_step_id integer,
  p_elapsed_sec integer default 0,
  p_course_id text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing numeric(4,2);
  v_existing_coop boolean := false;
  v_last_at timestamptz;
  v_elapsed integer := greatest(0, coalesce(p_elapsed_sec, 0));
  v_wait integer := 0;
  v_course text;
  v_peers_count integer := 0;
  v_peer_names text[] := array[]::text[];
  v_is_coop boolean := false;
  v_pts numeric(4,2) := 1.00;
  v_min_block_sec constant integer := 180;
  v_cooldown_sec constant integer := 120;
begin
  if v_uid is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  if p_guide_id is null or p_guide_id !~ '^[a-z0-9._-]{3,80}$' then
    return jsonb_build_object('ok', false, 'reason', 'invalid_guide');
  end if;

  if p_guide_id in ('template', '_template') then
    return jsonb_build_object('ok', false, 'reason', 'template');
  end if;

  if p_step_id is null or p_step_id < 1 or p_step_id > 100 then
    return jsonb_build_object('ok', false, 'reason', 'invalid_step');
  end if;

  v_course := nullif(lower(trim(coalesce(p_course_id, ''))), '');
  if v_course is not null and v_course !~ '^[a-z0-9-]{2,20}$' then
    v_course := null;
  end if;

  select points, is_coop
    into v_existing, v_existing_coop
    from public.study_guide_block_credits
   where user_id = v_uid
     and guide_id = p_guide_id
     and step_id = p_step_id;

  if found then
    return jsonb_build_object('ok', true, 'already_credited', true, 'points', v_existing, 'is_coop', v_existing_coop);
  end if;

  if v_elapsed < v_min_block_sec then
    return jsonb_build_object('ok', false, 'reason', 'too_fast', 'min_sec', v_min_block_sec, 'elapsed_sec', v_elapsed);
  end if;

  select max(created_at)
    into v_last_at
    from public.study_guide_block_credits
   where user_id = v_uid;

  if v_last_at is not null and (now() - v_last_at) < make_interval(secs => v_cooldown_sec) then
    v_wait := greatest(1, ceil(v_cooldown_sec - extract(epoch from (now() - v_last_at)))::integer);
    return jsonb_build_object('ok', false, 'reason', 'cooldown', 'wait_sec', v_wait);
  end if;

  -- Sala de Estudo Co-op: confirma no servidor >= 1 colega ativo nos últimos 90s no mesmo guia ou cadeira
  select
    count(*)::integer,
    coalesce(array_agg(p.display_name order by p.display_name), array[]::text[])
    into v_peers_count, v_peer_names
    from public.profiles p
   where p.id <> v_uid
     and p.is_online = true
     and p.last_seen_at is not null
     and p.last_seen_at >= now() - interval '90 seconds'
     and (
       p.last_guide_id = p_guide_id
       or (v_course is not null and p.last_course_id = v_course)
     );

  if v_peers_count >= 1 then
    v_is_coop := true;
    v_pts := 1.50;
  end if;

  insert into public.study_guide_block_credits (user_id, guide_id, step_id, points, is_coop, elapsed_sec)
  values (v_uid, p_guide_id, p_step_id, v_pts, v_is_coop, v_elapsed)
  on conflict (user_id, guide_id, step_id) do nothing;

  return jsonb_build_object(
    'ok', true,
    'credited', true,
    'points', v_pts,
    'is_coop', v_is_coop,
    'peers_count', v_peers_count,
    'peer_names', to_jsonb(v_peer_names)
  );
end;
$$;

revoke all on function public.claim_guide_block_credit(text, integer, integer, text) from public, anon;
grant execute on function public.claim_guide_block_credit(text, integer, integer, text) to authenticated;

-- 5. PULSO DA TURMA: ESTENDER action_type DE activity_feed + REAÇÕES 1-CLIQUE (feed_reactions)
do $$
declare
  v_con record;
begin
  for v_con in
    select c.conname
      from pg_constraint c
      join pg_class t on t.oid = c.conrelid
      join pg_namespace n on n.oid = t.relnamespace
     where n.nspname = 'public'
       and t.relname = 'activity_feed'
       and c.contype = 'c'
       and pg_get_constraintdef(c.oid) ilike '%action_type%'
  loop
    execute format('alter table public.activity_feed drop constraint if exists %I', v_con.conname);
  end loop;
end $$;

alter table public.activity_feed
  add constraint activity_feed_action_type_check
  check (action_type in ('powerpoint', 'resumos', 'testes', 'exame', 'ideia', 'aviso', 'perfeito', 'guia', 'marco', 'coop'));

create table if not exists public.feed_reactions (
  feed_id bigint not null references public.activity_feed(id) on delete cascade,
  user_id uuid not null references public.profiles(id) on delete cascade,
  emoji text not null check (emoji in ('🔥', '👑', '💀', '👏', '👍')),
  created_at timestamptz not null default now(),
  primary key (feed_id, user_id, emoji)
);

create index if not exists idx_feed_reactions_feed
  on public.feed_reactions (feed_id);

alter table public.feed_reactions enable row level security;

drop policy if exists "feed_reactions_select_auth" on public.feed_reactions;
create policy "feed_reactions_select_auth" on public.feed_reactions
  for select to authenticated
  using (true);

drop policy if exists "feed_reactions_insert_own" on public.feed_reactions;
create policy "feed_reactions_insert_own" on public.feed_reactions
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "feed_reactions_delete_own_or_admin" on public.feed_reactions;
create policy "feed_reactions_delete_own_or_admin" on public.feed_reactions
  for delete to authenticated
  using (auth.uid() = user_id or public.is_admin());

grant select, insert, delete on public.feed_reactions to authenticated;

do $$
begin
  if not exists (
    select 1 from pg_publication_tables
    where pubname = 'supabase_realtime' and schemaname = 'public' and tablename = 'feed_reactions'
  ) then
    alter publication supabase_realtime add table public.feed_reactions;
  end if;
end $$;

-- 6. RPC DEDUPLICADA PARA REGISTAR EVENTOS DO PULSO DA TURMA (ZERO SPAM)
create or replace function public.log_pulse_event(
  p_action_type text,
  p_summary text,
  p_course_id text default null,
  p_course_sigla text default null,
  p_section text default null,
  p_context_label text default null
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_author text;
  v_type text := lower(trim(coalesce(p_action_type, '')));
  v_sum text := left(trim(coalesce(p_summary, '')), 280);
  v_ctx text := nullif(left(trim(coalesce(p_context_label, '')), 120), '');
  v_recent_exists boolean := false;
  v_new_id bigint;
begin
  if v_uid is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  if v_type not in ('perfeito', 'guia', 'marco', 'coop') or char_length(v_sum) < 4 then
    return jsonb_build_object('ok', false, 'reason', 'invalid');
  end if;

  select display_name into v_author from public.profiles where id = v_uid;
  v_author := coalesce(nullif(trim(v_author), ''), 'Colega');

  -- Anti-spam: não duplicar mesmo tipo + contexto nos últimos 10 minutos
  select exists (
    select 1
      from public.activity_feed f
     where f.user_id = v_uid
       and f.action_type = v_type
       and coalesce(f.context_label, '') = coalesce(v_ctx, '')
       and f.created_at >= now() - interval '10 minutes'
  ) into v_recent_exists;

  if v_recent_exists then
    return jsonb_build_object('ok', true, 'dedup', true);
  end if;

  insert into public.activity_feed (
    user_id, author_name, action_type, course_id, course_sigla, section, context_label, summary, item_count
  ) values (
    v_uid,
    v_author,
    v_type,
    nullif(lower(trim(coalesce(p_course_id, ''))), ''),
    nullif(upper(trim(coalesce(p_course_sigla, ''))), ''),
    nullif(lower(trim(coalesce(p_section, ''))), ''),
    v_ctx,
    v_sum,
    1
  )
  returning id into v_new_id;

  return jsonb_build_object('ok', true, 'id', v_new_id);
end;
$$;

revoke all on function public.log_pulse_event(text, text, text, text, text, text) from public, anon;
grant execute on function public.log_pulse_event(text, text, text, text, text, text) to authenticated;

notify pgrst, 'reload schema';
