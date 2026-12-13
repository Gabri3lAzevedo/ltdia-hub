-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 21 (v4.12) — Proteção Anti-Duplicados Multi-Camada em public.materials
--   1. Coluna content_hash (SHA-256 do conteúdo real do ficheiro) + índice UNIQUE parcial
--   2. Funções imutáveis norm_material_filename() e norm_material_url()
--   3. Trigger BEFORE INSERT: bloqueia duplicados por SHA-256, nome normalizado + tamanho,
--      ou URL normalizado (mesmo contra registos antigos sem hash e em uploads simultâneos)
--   4. Trigger BEFORE UPDATE: protege content_hash contra alteração por não-admins
-- Executar uma vez no Supabase SQL Editor (100% idempotente e seguro com dados existentes)
-- ============================================================================

-- 1. COLUNA content_hash (SHA-256 HEX 64 CHARS) + ÍNDICES
alter table public.materials
  add column if not exists content_hash text;

alter table public.materials
  drop constraint if exists materials_content_hash_chk;

alter table public.materials
  add constraint materials_content_hash_chk
  check (
    content_hash is null
    or content_hash ~ '^[a-f0-9]{64}$'
  );

create unique index if not exists idx_materials_unique_content_hash
  on public.materials (course_id, section, content_hash)
  where content_hash is not null and lower(coalesce(file_ext, '')) <> 'link';

create index if not exists idx_materials_course_sec_size
  on public.materials (course_id, section, size_bytes);

-- 2. FUNÇÕES DE NORMALIZAÇÃO (NOMES COM SUFIXOS DE CÓPIA E URLS)
create or replace function public.norm_material_filename(p_name text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  v text := lower(trim(coalesce(p_name, '')));
begin
  if v = '' then
    return '';
  end if;
  -- Remover extensão final
  v := regexp_replace(v, '\.[a-z0-9]{1,8}$', '');
  -- Remover sufixos de cópia do browser/SO no fim: " (1)", " (2)", " - cópia", " - copy"
  v := regexp_replace(v, '\s*\(\d+\)\s*$', '');
  v := regexp_replace(v, '\s*[-_]\s*(c[oó]pia|copy)(\s*\d+)?\s*$', '');
  -- Normalizar acentos comuns em português
  v := translate(
    v,
    'áàâãäéèêëíìîïóòôõöúùûüçñ',
    'aaaaaeeeeiiiiooooouuuucn'
  );
  -- Colapsar separadores para espaço simples
  v := regexp_replace(v, '[^a-z0-9]+', ' ', 'g');
  return trim(v);
end;
$$;

create or replace function public.norm_material_url(p_url text)
returns text
language plpgsql
immutable
set search_path = public
as $$
declare
  v text := trim(coalesce(p_url, ''));
  m text[];
begin
  if v = '' then
    return '';
  end if;
  m := regexp_match(v, '^(https?://[^/?#]+)(.*)$', 'i');
  if m is not null then
    v := lower(m[1]) || coalesce(m[2], '');
  end if;
  return regexp_replace(v, '/+$', '');
end;
$$;

-- 3. TRIGGER BEFORE INSERT: FORÇAR AUTORIA REAL + BLOQUEIO ATÓMICO DE DUPLICADOS
create or replace function public.handle_material_before_insert()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_name text;
  v_dup_title text;
  v_dup_author text;
  v_norm_fn text;
  v_norm_url text;
begin
  v_uid := auth.uid();

  if v_uid is not null then
    new.uploaded_by := v_uid;
  end if;

  if new.uploaded_by is not null then
    select p.display_name
      into v_name
      from public.profiles p
     where p.id = new.uploaded_by;
  end if;

  new.author_name := coalesce(nullif(trim(v_name), ''), nullif(trim(new.author_name), ''), 'Estudante');
  new.content_hash := nullif(lower(trim(coalesce(new.content_hash, ''))), '');

  -- A) Links externos: bloquear URL normalizado duplicado na mesma cadeira e secção
  if lower(coalesce(new.file_ext, '')) = 'link' then
    v_norm_url := public.norm_material_url(new.external_url);
    if v_norm_url <> '' then
      select m.titulo, coalesce(nullif(trim(m.author_name), ''), 'Colega')
        into v_dup_title, v_dup_author
        from public.materials m
       where m.course_id = new.course_id
         and m.section = new.section
         and lower(coalesce(m.file_ext, '')) = 'link'
         and public.norm_material_url(m.external_url) = v_norm_url
       limit 1;

      if found then
        raise exception 'DUPLICATE_MATERIAL: Este link já existe nesta secção ("%", por %).', v_dup_title, v_dup_author
          using errcode = '23505';
      end if;
    end if;
    return new;
  end if;

  -- B) Ficheiros: 1.º verificar hash SHA-256 exato na mesma cadeira e secção
  if new.content_hash is not null then
    select m.titulo, coalesce(nullif(trim(m.author_name), ''), 'Colega')
      into v_dup_title, v_dup_author
      from public.materials m
     where m.course_id = new.course_id
       and m.section = new.section
       and lower(coalesce(m.file_ext, '')) <> 'link'
       and m.content_hash = new.content_hash
     limit 1;

    if found then
      raise exception 'DUPLICATE_MATERIAL: Ficheiro com conteúdo idêntico já existe nesta secção ("%", por %).', v_dup_title, v_dup_author
        using errcode = '23505';
    end if;
  end if;

  -- C) Ficheiros: 2.º verificar nome normalizado + tamanho exato (protege também ficheiros antigos sem hash)
  v_norm_fn := public.norm_material_filename(new.filename);
  if v_norm_fn <> '' and coalesce(new.size_bytes, 0) > 0 then
    select m.titulo, coalesce(nullif(trim(m.author_name), ''), 'Colega')
      into v_dup_title, v_dup_author
      from public.materials m
     where m.course_id = new.course_id
       and m.section = new.section
       and lower(coalesce(m.file_ext, '')) <> 'link'
       and m.size_bytes = new.size_bytes
       and public.norm_material_filename(m.filename) = v_norm_fn
     limit 1;

    if found then
      raise exception 'DUPLICATE_MATERIAL: Ficheiro duplicado já existe nesta secção ("%", por %).', v_dup_title, v_dup_author
        using errcode = '23505';
    end if;
  end if;

  return new;
end;
$$;

drop trigger if exists trg_materials_before_insert on public.materials;
create trigger trg_materials_before_insert
  before insert on public.materials
  for each row execute function public.handle_material_before_insert();

-- 4. TRIGGER BEFORE UPDATE: MANTER PROTEÇÕES DA FASE 16 + PROTEGER content_hash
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
    new.content_hash := old.content_hash;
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

drop trigger if exists trg_materials_before_update on public.materials;
create trigger trg_materials_before_update
  before update on public.materials
  for each row execute function public.handle_material_before_update();

notify pgrst, 'reload schema';
