-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 20 (v4.10) — Progresso Partilhado de Guias de Estudo (Sem afetar médias)
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. TABELA DEDICADA PARA GUIAS DE ESTUDO INTERATIVOS (SEPARADA DE public.attempts)
create table if not exists public.study_guide_progress (
  guide_id text not null check (guide_id ~ '^[a-z0-9._-]{3,80}$'),
  user_id uuid not null references public.profiles(id) on delete cascade,
  current_step integer not null default 1 check (current_step between 1 and 100),
  completed_steps integer not null default 0 check (completed_steps between 0 and 100),
  total_steps integer not null default 23 check (total_steps between 1 and 100),
  pct integer not null default 0 check (pct between 0 and 100),
  state jsonb not null default '{}'::jsonb check (pg_column_size(state) <= 100000),
  updated_at timestamptz not null default now(),
  primary key (guide_id, user_id)
);

create index if not exists idx_study_guide_progress_board
  on public.study_guide_progress (guide_id, completed_steps desc, current_step desc, updated_at asc);

-- 2. TRIGGER BEFORE INSERT/UPDATE: FORÇAR AUTORIA REAL E CONSISTÊNCIA
create or replace function public.handle_study_guide_before_write()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid := auth.uid();
begin
  if v_uid is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  if not public.is_admin() or new.user_id is null then
    new.user_id := v_uid;
  end if;

  new.total_steps := greatest(1, least(100, coalesce(new.total_steps, 23)));
  new.completed_steps := greatest(0, least(new.total_steps, coalesce(new.completed_steps, 0)));
  new.current_step := greatest(1, least(new.total_steps, coalesce(new.current_step, 1)));
  new.pct := greatest(0, least(100, round((new.completed_steps::numeric / new.total_steps::numeric) * 100)::int));
  new.updated_at := now();
  return new;
end;
$$;

drop trigger if exists trg_study_guide_before_write on public.study_guide_progress;
create trigger trg_study_guide_before_write
  before insert or update on public.study_guide_progress
  for each row execute function public.handle_study_guide_before_write();

-- 3. RLS ESTRITA: A COLUNA state (NOTAS E FOLHA DE ERROS) É PRIVADA DE CADA ALUNO
alter table public.study_guide_progress enable row level security;

drop policy if exists "study_guide_select_own" on public.study_guide_progress;
create policy "study_guide_select_own" on public.study_guide_progress
  for select to authenticated
  using (auth.uid() = user_id or public.is_admin());

drop policy if exists "study_guide_insert_own" on public.study_guide_progress;
create policy "study_guide_insert_own" on public.study_guide_progress
  for insert to authenticated
  with check (auth.uid() = user_id);

drop policy if exists "study_guide_update_own" on public.study_guide_progress;
create policy "study_guide_update_own" on public.study_guide_progress
  for update to authenticated
  using (auth.uid() = user_id)
  with check (auth.uid() = user_id);

drop policy if exists "study_guide_delete_own" on public.study_guide_progress;
create policy "study_guide_delete_own" on public.study_guide_progress
  for delete to authenticated
  using (auth.uid() = user_id or public.is_admin());

grant select, insert, update, delete on public.study_guide_progress to authenticated;

-- 4. RPC AUTENTICADA PARA A PISTA DE CORRIDA DA TURMA (SEM EXPOR NOTAS/ERROS PRIVADOS)
create or replace function public.get_study_guide_board(
  p_guide_id text
)
returns table (
  user_id uuid,
  display_name text,
  avatar_bg text,
  avatar_emoji text,
  avatar_img text,
  current_step integer,
  completed_steps integer,
  total_steps integer,
  pct integer,
  updated_at timestamptz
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

  if p_guide_id is null or p_guide_id !~ '^[a-z0-9._-]{3,80}$' then
    raise exception 'Identificador de guia inválido.';
  end if;

  return query
  select
    g.user_id,
    p.display_name,
    p.avatar_bg,
    p.avatar_emoji,
    p.avatar_img,
    g.current_step,
    g.completed_steps,
    g.total_steps,
    g.pct,
    g.updated_at
  from public.study_guide_progress g
  join public.profiles p on p.id = g.user_id
  where g.guide_id = p_guide_id
  order by g.completed_steps desc, g.current_step desc, g.updated_at asc;
end;
$$;

revoke all on function public.get_study_guide_board(text) from public, anon;
grant execute on function public.get_study_guide_board(text) to authenticated;

-- 5. LIMPAR EVENTUAIS REGISTOS ANTIGOS DESTE GUIA EM public.attempts (PARA NÃO AFETAR MÉDIAS)
delete from public.attempts
 where storage_key = 'mat_teste3_ultimate_v1';

notify pgrst, 'reload schema';
