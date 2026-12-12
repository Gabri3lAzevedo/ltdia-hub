-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 19 (v4.9.3) — Remover Contador de Visitas (mantendo Presença Online intacta)
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. ATUALIZAR TRIGGER BEFORE UPDATE EM public.profiles (REMOVER visit_count ANTES DO DROP COLUMN)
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

-- 2. SIMPLIFICAR ping_presence (SEM FOR UPDATE, SEM visit_count, SEM site_visits_daily)
-- Mantém p_count_visit opcional na assinatura para compatibilidade com separadores em cache antiga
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

  perform set_config('app.presence_rpc', '1', true);

  update public.profiles
     set is_online = true,
         last_seen_at = v_now,
         last_course_id = case
           when v_course is not null then v_course
           when v_section in ('hub', 'admin') then null
           else last_course_id
         end,
         last_section = coalesce(v_section, last_section)
   where id = v_uid;

  perform set_config('app.presence_rpc', '0', true);

  return jsonb_build_object(
    'ok', true,
    'last_seen_at', v_now
  );
end;
$$;

revoke all on function public.ping_presence(text, text, boolean) from public, anon;
grant execute on function public.ping_presence(text, text, boolean) to authenticated;

-- 3. REMOVER RPC, TABELA E COLUNA DE VISITAS
drop function if exists public.get_visit_stats();
drop table if exists public.site_visits_daily;
alter table public.profiles drop column if exists visit_count;

notify pgrst, 'reload schema';
