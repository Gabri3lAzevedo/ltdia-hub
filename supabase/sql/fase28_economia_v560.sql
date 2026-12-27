-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 28 (v5.6.0) — Nova Economia de Pontos + Reset Temporada 2 + Anti-Farm
-- Executar UMA vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. CONFIGURAÇÃO GLOBAL DA ECONOMIA (ÉPOCA DE PONTOS + GUARDA DE RESET ÚNICO)
create table if not exists public.portal_economy_config (
  key text primary key,
  value jsonb not null,
  updated_at timestamptz not null default now()
);

alter table public.portal_economy_config enable row level security;

drop policy if exists "economy_config_select_auth" on public.portal_economy_config;
create policy "economy_config_select_auth" on public.portal_economy_config
  for select to authenticated
  using (true);

grant select on public.portal_economy_config to authenticated;

-- Definir época oficial de arranque da v5.6.0 (não sobrescreve se já existir)
insert into public.portal_economy_config (key, value)
values ('points_epoch', to_jsonb(now()))
on conflict (key) do nothing;

-- Reset único de cosméticos/secretos para todos arrancarem a 0 pts e viverem a "1.ª Faísca"
do $$
begin
  if not exists (
    select 1 from public.portal_economy_config where key = 'v560_reset_done'
  ) then
    update public.profiles
       set avatar_frame = 'none',
           user_title = 'none',
           name_effect = 'none',
           profile_banner = 'none',
           chat_accent = 'none',
           secret_unlocks = '[]'::jsonb;

    insert into public.portal_economy_config (key, value)
    values ('v560_reset_done', jsonb_build_object('at', now(), 'version', '5.6.0'))
    on conflict (key) do nothing;
  end if;
end $$;

-- 2. TABELA DE CRÉDITOS DE BLOCOS DE ULTIMATE GUIA (1.00 PT SOLO | PREPARADA P/ CO-OP 1.50 NA v5.7.0)
create table if not exists public.study_guide_block_credits (
  user_id uuid not null references public.profiles(id) on delete cascade,
  guide_id text not null check (guide_id ~ '^[a-z0-9._-]{3,80}$'),
  step_id integer not null check (step_id between 1 and 100),
  points numeric(4,2) not null default 1.00 check (points in (1.00, 1.50)),
  is_coop boolean not null default false,
  elapsed_sec integer not null default 0 check (elapsed_sec >= 0),
  created_at timestamptz not null default now(),
  primary key (user_id, guide_id, step_id)
);

create index if not exists idx_sgbc_user_created
  on public.study_guide_block_credits (user_id, created_at desc);

alter table public.study_guide_block_credits enable row level security;

drop policy if exists "sgbc_select_own_or_admin" on public.study_guide_block_credits;
create policy "sgbc_select_own_or_admin" on public.study_guide_block_credits
  for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

grant select on public.study_guide_block_credits to authenticated;

-- 3. TABELA DE CONCLUSÕES 100% DE ULTIMATE GUIA (+5 PTS APENAS A PARTIR DA ÉPOCA v5.6.0)
create table if not exists public.study_guide_completions (
  user_id uuid not null references public.profiles(id) on delete cascade,
  guide_id text not null check (guide_id ~ '^[a-z0-9._-]{3,80}$'),
  points numeric(4,2) not null default 5.00 check (points between 0 and 20),
  completed_at timestamptz not null default now(),
  primary key (user_id, guide_id)
);

alter table public.study_guide_completions enable row level security;

drop policy if exists "sgc_select_own_or_admin" on public.study_guide_completions;
create policy "sgc_select_own_or_admin" on public.study_guide_completions
  for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

grant select on public.study_guide_completions to authenticated;

-- Trigger automático: credita +5 pts quando o guia atinge 100% com blocos reais anti-farm (>= 50% dos blocos)
create or replace function public.handle_study_guide_completion_credit()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_epoch timestamptz;
  v_blocks_credited integer := 0;
  v_min_required integer := 1;
begin
  if new.pct < 100 or new.guide_id in ('template', '_template') then
    return new;
  end if;

  select coalesce((value #>> '{}')::timestamptz, '1970-01-01'::timestamptz)
    into v_epoch
    from public.portal_economy_config
   where key = 'points_epoch';

  if new.updated_at < coalesce(v_epoch, '1970-01-01'::timestamptz) then
    return new;
  end if;

  select count(*)::integer
    into v_blocks_credited
    from public.study_guide_block_credits
   where user_id = new.user_id
     and guide_id = new.guide_id
     and created_at >= coalesce(v_epoch, '1970-01-01'::timestamptz);

  v_min_required := greatest(1, ceil(greatest(1, coalesce(new.total_steps, 1)) * 0.5)::integer);

  if v_blocks_credited >= v_min_required then
    insert into public.study_guide_completions (user_id, guide_id, points, completed_at)
    values (new.user_id, new.guide_id, 5.00, now())
    on conflict (user_id, guide_id) do nothing;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_study_guide_completion_credit on public.study_guide_progress;
create trigger trg_study_guide_completion_credit
  after insert or update of pct, completed_steps on public.study_guide_progress
  for each row execute function public.handle_study_guide_completion_credit();

-- 4. RPC ANTI-FARM PARA CREDITAR BLOCO DO ULTIMATE GUIA (+1 PT)
create or replace function public.claim_guide_block_credit(
  p_guide_id text,
  p_step_id integer,
  p_elapsed_sec integer default 0
)
returns jsonb
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
  v_existing numeric(4,2);
  v_last_at timestamptz;
  v_elapsed integer := greatest(0, coalesce(p_elapsed_sec, 0));
  v_wait integer := 0;
  v_min_block_sec constant integer := 180;  -- 3 minutos mínimos no bloco
  v_cooldown_sec constant integer := 120;   -- 2 minutos mínimos entre blocos creditados no servidor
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

  select points
    into v_existing
    from public.study_guide_block_credits
   where user_id = v_uid
     and guide_id = p_guide_id
     and step_id = p_step_id;

  if found then
    return jsonb_build_object('ok', true, 'already_credited', true, 'points', v_existing);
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

  insert into public.study_guide_block_credits (user_id, guide_id, step_id, points, is_coop, elapsed_sec)
  values (v_uid, p_guide_id, p_step_id, 1.00, false, v_elapsed)
  on conflict (user_id, guide_id, step_id) do nothing;

  return jsonb_build_object('ok', true, 'credited', true, 'points', 1.00, 'is_coop', false);
end;
$$;

revoke all on function public.claim_guide_block_credit(text, integer, integer) from public, anon;
grant execute on function public.claim_guide_block_credit(text, integer, integer) to authenticated;

-- 5. RPC AGREGADA DE PONTOS DE ESTUDO (SIMULADORES + BLOCOS + GUIAS 100%, PRIVACIDADE RLS INTACTA)
-- Regras por simulador (máx. 5,00 pts):
--   * 1.ª tentativa positiva (>=50%): 1,00 pt
--   * Próximas 10 tentativas positivas (>=50%): 0,25 pt cada (= 2,50 pts)
--   * Primeiro 20/20 (100% em simulador com >=10 perguntas): +1,50 pt (único)
-- Guardas anti-farm:
--   * Apenas tentativas com completed_at >= points_epoch e total >= 5
--   * Se tempo_seg estiver registado: >= max(15s, total * 2s)
--   * Mínimo 5 minutos entre tentativas pagas no mesmo simulador
--   * Máximo 3 tentativas pagas por dia civil (Europe/Lisbon) no mesmo simulador
drop function if exists public.get_study_points_summary();

create or replace function public.get_study_points_summary()
returns table (
  user_id uuid,
  display_name text,
  username text,
  sim_points numeric,
  sim_attempts_credited integer,
  sim_perfect_count integer,
  guide_blocks_count integer,
  guide_block_points numeric,
  guides_completed integer,
  guide_completion_points numeric,
  points_epoch timestamptz
)
language plpgsql
stable
security definer
set search_path = public
as $$
declare
  v_epoch timestamptz;
  v_rec record;
  v_cur_uid uuid := null;
  v_cur_sim text := null;
  v_paid_count integer := 0;
  v_got_perfect boolean := false;
  v_last_paid_at timestamptz := null;
  v_last_day date := null;
  v_day_count integer := 0;
  v_att_day date;
  v_sim_pts numeric;
  v_sim_att integer;
  v_sim_perf integer;
  v_user_sim_pts jsonb := '{}'::jsonb;
  v_user_sim_att jsonb := '{}'::jsonb;
  v_user_sim_perf jsonb := '{}'::jsonb;
  v_uid_key text;
begin
  if auth.uid() is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  select coalesce((value #>> '{}')::timestamptz, '1970-01-01'::timestamptz)
    into v_epoch
    from public.portal_economy_config
   where key = 'points_epoch';

  v_epoch := coalesce(v_epoch, '1970-01-01'::timestamptz);

  -- Calcular pontos de simuladores respeitando espaçamento (5 min) e limite diário (3/dia por simulador)
  for v_rec in
    select
      a.user_id,
      a.simulator_id,
      a.pct,
      coalesce(a.total, 0) as total_q,
      a.tempo_seg,
      a.completed_at
    from public.attempts a
    where a.completed_at >= v_epoch
      and a.pct >= 50
      and coalesce(a.total, 0) >= 5
      and (a.tempo_seg is null or a.tempo_seg >= greatest(15, coalesce(a.total, 5) * 2))
    order by a.user_id, a.simulator_id, a.completed_at asc, a.id asc
  loop
    if v_cur_uid is distinct from v_rec.user_id or v_cur_sim is distinct from v_rec.simulator_id then
      v_cur_uid := v_rec.user_id;
      v_cur_sim := v_rec.simulator_id;
      v_paid_count := 0;
      v_got_perfect := false;
      v_last_paid_at := null;
      v_last_day := null;
      v_day_count := 0;
    end if;

    v_uid_key := v_rec.user_id::text;
    v_sim_pts := coalesce((v_user_sim_pts ->> v_uid_key)::numeric, 0);
    v_sim_att := coalesce((v_user_sim_att ->> v_uid_key)::integer, 0);
    v_sim_perf := coalesce((v_user_sim_perf ->> v_uid_key)::integer, 0);

    -- Bónus único 20/20 (+1,50 pt) em simuladores com >= 10 perguntas
    if not v_got_perfect and v_rec.pct >= 100 and v_rec.total_q >= 10 then
      v_got_perfect := true;
      v_sim_pts := v_sim_pts + 1.50;
      v_sim_perf := v_sim_perf + 1;
    end if;

    -- Tentativas positivas (1.ª = 1,00 pt + até 10 repetições = 0,25 pt cada -> 3,50 pts)
    if v_paid_count < 11 then
      v_att_day := (v_rec.completed_at at time zone 'Europe/Lisbon')::date;
      if v_last_day is distinct from v_att_day then
        v_last_day := v_att_day;
        v_day_count := 0;
      end if;

      if v_day_count < 3 and (v_last_paid_at is null or (v_rec.completed_at - v_last_paid_at) >= interval '5 minutes') then
        v_paid_count := v_paid_count + 1;
        v_day_count := v_day_count + 1;
        v_last_paid_at := v_rec.completed_at;
        v_sim_att := v_sim_att + 1;
        if v_paid_count = 1 then
          v_sim_pts := v_sim_pts + 1.00;
        else
          v_sim_pts := v_sim_pts + 0.25;
        end if;
      end if;
    end if;

    v_user_sim_pts := jsonb_set(v_user_sim_pts, array[v_uid_key], to_jsonb(v_sim_pts), true);
    v_user_sim_att := jsonb_set(v_user_sim_att, array[v_uid_key], to_jsonb(v_sim_att), true);
    v_user_sim_perf := jsonb_set(v_user_sim_perf, array[v_uid_key], to_jsonb(v_sim_perf), true);
  end loop;

  return query
  with blk as (
    select
      b.user_id,
      count(*)::integer as cnt,
      coalesce(sum(b.points), 0)::numeric as pts
    from public.study_guide_block_credits b
    where b.created_at >= v_epoch
      and b.guide_id not in ('template', '_template')
    group by b.user_id
  ),
  comp as (
    select
      c.user_id,
      count(*)::integer as cnt,
      coalesce(sum(c.points), 0)::numeric as pts
    from public.study_guide_completions c
    where c.completed_at >= v_epoch
      and c.guide_id not in ('template', '_template')
    group by c.user_id
  )
  select
    p.id as user_id,
    p.display_name,
    p.username,
    round(coalesce((v_user_sim_pts ->> p.id::text)::numeric, 0), 2) as sim_points,
    coalesce((v_user_sim_att ->> p.id::text)::integer, 0) as sim_attempts_credited,
    coalesce((v_user_sim_perf ->> p.id::text)::integer, 0) as sim_perfect_count,
    coalesce(blk.cnt, 0) as guide_blocks_count,
    round(coalesce(blk.pts, 0), 2) as guide_block_points,
    coalesce(comp.cnt, 0) as guides_completed,
    round(coalesce(comp.pts, 0), 2) as guide_completion_points,
    v_epoch as points_epoch
  from public.profiles p
  left join blk on blk.user_id = p.id
  left join comp on comp.user_id = p.id
  order by p.display_name asc;
end;
$$;

revoke all on function public.get_study_points_summary() from public, anon;
grant execute on function public.get_study_points_summary() to authenticated;

-- 6. ATUALIZAR get_completed_study_guides_summary PARA REFLETIR APENAS CONCLUSÕES DA ÉPOCA v5.6.0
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
declare
  v_epoch timestamptz;
begin
  if auth.uid() is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  select coalesce((value #>> '{}')::timestamptz, '1970-01-01'::timestamptz)
    into v_epoch
    from public.portal_economy_config
   where key = 'points_epoch';

  return query
  select
    c.user_id,
    p.display_name,
    p.username,
    count(*)::integer as guides_completed
  from public.study_guide_completions c
  join public.profiles p on p.id = c.user_id
  where c.completed_at >= coalesce(v_epoch, '1970-01-01'::timestamptz)
    and c.guide_id not in ('template', '_template')
  group by c.user_id, p.display_name, p.username
  order by guides_completed desc, p.display_name asc;
end;
$$;

revoke all on function public.get_completed_study_guides_summary() from public, anon;
grant execute on function public.get_completed_study_guides_summary() to authenticated;

notify pgrst, 'reload schema';
