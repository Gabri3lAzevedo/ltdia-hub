-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 17 (v4.7) — Validação de Dono no Storage (INSERT + DELETE) & Hardening Trigger profiles
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. FUNÇÃO AUXILIAR (APENAS service_role) PARA VERIFICAR DONO DO FICHEIRO EM storage.objects
create or replace function public.storage_object_owned_by(
  p_bucket text,
  p_path text,
  p_user_id uuid
)
returns boolean
language plpgsql
stable
security definer
set search_path = public, storage
as $$
declare
  v_owner uuid;
  v_owner_id text;
begin
  if p_bucket is null or p_path is null or p_user_id is null then
    return false;
  end if;

  select o.owner, o.owner_id
    into v_owner, v_owner_id
    from storage.objects o
   where o.bucket_id = p_bucket
     and o.name = p_path
   limit 1;

  -- Se o objeto já não existe no Storage, não há risco de apagar ficheiro alheio
  if not found then
    return true;
  end if;

  return (v_owner = p_user_id or v_owner_id = p_user_id::text);
end;
$$;

revoke all on function public.storage_object_owned_by(text, text, uuid) from public, anon, authenticated;
grant execute on function public.storage_object_owned_by(text, text, uuid) to service_role;

-- 2. TRIGGER BEFORE INSERT EM public.materials:
-- Valida coerência de storage_path (<course_id>/<section>/...) e garante que ficheiros pertencem ao próprio no Storage
create or replace function public.handle_material_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public, storage
as $$
declare
  v_uid uuid;
  v_is_admin boolean;
  v_name text;
  v_is_link boolean;
  v_expected_prefix text;
  v_path text;
  v_owns_object boolean;
begin
  v_uid := auth.uid();
  v_is_admin := public.is_admin();

  if v_uid is not null and not v_is_admin then
    new.uploaded_by := v_uid;
  elsif v_uid is not null and new.uploaded_by is null then
    new.uploaded_by := v_uid;
  end if;

  v_is_link := (lower(coalesce(new.file_ext, '')) = 'link');
  v_path := trim(coalesce(new.storage_path, ''));

  if not v_is_admin then
    if v_path = '' or v_path like '%..%' then
      raise exception 'Caminho de armazenamento inválido.';
    end if;

    if v_is_link then
      v_expected_prefix := 'link/' || lower(trim(coalesce(new.course_id, ''))) || '/' || lower(trim(coalesce(new.section, ''))) || '/';
      if position(v_expected_prefix in v_path) <> 1 or length(v_path) <= length(v_expected_prefix) then
        raise exception 'Prefixo de link externo inválido.';
      end if;
      if new.external_url is null or trim(new.external_url) = '' then
        raise exception 'Link externo obrigatório para itens do tipo link.';
      end if;
    else
      v_expected_prefix := lower(trim(coalesce(new.course_id, ''))) || '/' || lower(trim(coalesce(new.section, ''))) || '/';
      if position(v_expected_prefix in v_path) <> 1
         or length(v_path) <= length(v_expected_prefix)
         or position('/' in substring(v_path from length(v_expected_prefix) + 1)) > 0 then
        raise exception 'O storage_path deve corresponder exatamente a <course_id>/<section>/<ficheiro>.';
      end if;

      select exists (
        select 1
          from storage.objects o
         where o.bucket_id = 'materials'
           and o.name = v_path
           and (o.owner = v_uid or o.owner_id = v_uid::text)
      ) into v_owns_object;

      if not coalesce(v_owns_object, false) then
        raise exception 'O ficheiro no Storage não existe ou pertence a outro utilizador.';
      end if;
    end if;
  end if;

  if new.uploaded_by is not null then
    select p.display_name
      into v_name
      from public.profiles p
     where p.id = new.uploaded_by;
  end if;

  new.author_name := coalesce(nullif(trim(v_name), ''), nullif(trim(new.author_name), ''), 'Estudante');
  return new;
end;
$$;

drop trigger if exists trg_materials_before_insert on public.materials;
create trigger trg_materials_before_insert
  before insert on public.materials
  for each row execute function public.handle_material_before_insert();

-- 3. ENDURECER handle_profile_before_update:
-- A flag app.presence_rpc = '1' só liberta as 4 colunas de presença, mantendo id/username/role/created_at SEMPRE protegidos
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
    end if;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_before_update on public.profiles;
create trigger trg_profiles_before_update
  before update on public.profiles
  for each row execute function public.handle_profile_before_update();

notify pgrst, 'reload schema';
