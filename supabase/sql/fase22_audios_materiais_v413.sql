-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 22 (v4.13) — Suporte a Áudios (.m4a, .mp3, .wav, .ogg, .opus, .aac, .flac, .webm)
--                   + Associação de Áudios Explicativos a PowerPoints/Resumos (linked_material_id)
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. BUCKET 'materials': SE allowed_mime_types FOR EXPLÍCITO, ACRESCENTAR MIME TYPES DE ÁUDIO
update storage.buckets
   set allowed_mime_types = (
         select array(
           select distinct m
             from unnest(
               allowed_mime_types || array[
                 'audio/mp4',
                 'audio/x-m4a',
                 'audio/m4a',
                 'audio/mpeg',
                 'audio/mp3',
                 'audio/wav',
                 'audio/x-wav',
                 'audio/wave',
                 'audio/ogg',
                 'audio/opus',
                 'audio/aac',
                 'audio/flac',
                 'audio/webm'
               ]
             ) as m
         )
       )
 where id = 'materials'
   and allowed_mime_types is not null;

-- 2. ATUALIZAR CONSTRAINT DE file_ext PARA PERMITIR FORMATOS DE ÁUDIO
do $$
declare
  r record;
begin
  for r in
    select conname
      from pg_constraint
     where conrelid = 'public.materials'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%file_ext%'
  loop
    execute format('alter table public.materials drop constraint if exists %I', r.conname);
  end loop;

  alter table public.materials
    add constraint materials_file_ext_check
    check (
      lower(file_ext) in (
        'pdf', 'pptx', 'ppt', 'odp', 'html', 'htm', 'docx', 'doc', 'odt', 'rtf', 'link',
        'm4a', 'mp3', 'wav', 'ogg', 'opus', 'aac', 'flac', 'webm'
      )
    );
end $$;

-- 3. COLUNA linked_material_id (PERMITE ASSOCIAR UM ÁUDIO A UM POWERPOINT / RESUMO)
alter table public.materials
  add column if not exists linked_material_id uuid references public.materials(id) on delete set null;

alter table public.materials
  drop constraint if exists materials_no_self_link_chk;

alter table public.materials
  add constraint materials_no_self_link_chk
  check (linked_material_id is null or linked_material_id <> id);

create index if not exists idx_materials_linked_material_id
  on public.materials (linked_material_id)
  where linked_material_id is not null;

-- 4. TRIGGER BEFORE INSERT UNIFICADO:
--    Autoria JWT + Storage ownership (Fase 17) + Anti-duplicados (Fase 21) + Validação linked_material_id (Fase 22)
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
  v_ext text;
  v_is_link boolean;
  v_is_audio boolean;
  v_expected_prefix text;
  v_path text;
  v_owns_object boolean;
  v_dup_title text;
  v_dup_author text;
  v_norm_fn text;
  v_norm_url text;
  v_parent_course text;
  v_parent_ext text;
begin
  v_uid := auth.uid();
  v_is_admin := public.is_admin();

  if v_uid is not null and not v_is_admin then
    new.uploaded_by := v_uid;
  elsif v_uid is not null and new.uploaded_by is null then
    new.uploaded_by := v_uid;
  end if;

  v_ext := lower(trim(coalesce(new.file_ext, '')));
  v_is_link := (v_ext = 'link');
  v_is_audio := (v_ext in ('m4a', 'mp3', 'wav', 'ogg', 'opus', 'aac', 'flac', 'webm'));
  v_path := trim(coalesce(new.storage_path, ''));

  -- A) Integridade de storage_path & dono no Storage (Fase 17)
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

  -- B) Autor real a partir de public.profiles
  if new.uploaded_by is not null then
    select p.display_name
      into v_name
      from public.profiles p
     where p.id = new.uploaded_by;
  end if;

  new.author_name := coalesce(nullif(trim(v_name), ''), nullif(trim(new.author_name), ''), 'Estudante');
  new.content_hash := nullif(lower(trim(coalesce(new.content_hash, ''))), '');

  -- C) Validação de linked_material_id (apenas áudios podem ser associados a documentos da mesma cadeira)
  if new.linked_material_id is not null then
    if not v_is_audio then
      new.linked_material_id := null;
    else
      select m.course_id, lower(coalesce(m.file_ext, ''))
        into v_parent_course, v_parent_ext
        from public.materials m
       where m.id = new.linked_material_id;

      if not found then
        raise exception 'O documento selecionado para associar o áudio já não existe.';
      end if;
      if v_parent_course <> new.course_id then
        raise exception 'Só podes associar um áudio a um documento da mesma cadeira.';
      end if;
      if v_parent_ext in ('m4a', 'mp3', 'wav', 'ogg', 'opus', 'aac', 'flac', 'webm') then
        raise exception 'Não é possível associar um áudio a outro áudio.';
      end if;
    end if;
  end if;

  -- D) Anti-duplicados (Fase 21)
  if v_is_link then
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

-- 5. TRIGGER BEFORE UPDATE: PERMITIR ALTERAR linked_material_id EM ÁUDIOS MANTENDO PROTEÇÕES
create or replace function public.handle_material_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_is_audio boolean := (lower(coalesce(old.file_ext, '')) in ('m4a', 'mp3', 'wav', 'ogg', 'opus', 'aac', 'flac', 'webm'));
  v_parent_course text;
  v_parent_ext text;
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
    if not v_is_audio then
      new.linked_material_id := old.linked_material_id;
    end if;
    if pg_trigger_depth() <= 1 then
      new.author_name := old.author_name;
    end if;
  end if;

  if new.linked_material_id is not null then
    if not v_is_audio or new.linked_material_id = old.id then
      new.linked_material_id := null;
    else
      select m.course_id, lower(coalesce(m.file_ext, ''))
        into v_parent_course, v_parent_ext
        from public.materials m
       where m.id = new.linked_material_id;

      if not found or v_parent_course <> new.course_id or v_parent_ext in ('m4a', 'mp3', 'wav', 'ogg', 'opus', 'aac', 'flac', 'webm') then
        raise exception 'Documento associado inválido para este áudio.';
      end if;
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
