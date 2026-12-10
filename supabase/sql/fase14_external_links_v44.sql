-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 14 (v4.4) — Suporte a Links Externos (Google Docs, Drive, Notion, Web)
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. ADICIONAR COLUNA external_url COM VALIDAÇÃO HTTP(S) EM public.materials
alter table public.materials
  add column if not exists external_url text;

alter table public.materials
  drop constraint if exists materials_external_url_http_chk;

alter table public.materials
  add constraint materials_external_url_http_chk
  check (
    external_url is null
    or (external_url ~* '^https?://' and char_length(external_url) <= 2000)
  );

-- 2. ATUALIZAR CONSTRAINT DE file_ext PARA PERMITIR 'link'
do $$
declare
  r record;
  had_ext_chk boolean := false;
begin
  for r in
    select conname
      from pg_constraint
     where conrelid = 'public.materials'::regclass
       and contype = 'c'
       and pg_get_constraintdef(oid) ilike '%file_ext%'
  loop
    had_ext_chk := true;
    execute format('alter table public.materials drop constraint if exists %I', r.conname);
  end loop;

  if had_ext_chk then
    alter table public.materials
      add constraint materials_file_ext_check
      check (lower(file_ext) in ('pdf', 'pptx', 'ppt', 'odp', 'html', 'htm', 'docx', 'doc', 'odt', 'rtf', 'link'));
  end if;
end $$;

-- 3. ATUALIZAR TRIGGER BEFORE UPDATE EM public.materials
-- Permite ao autor editar external_url apenas em itens do tipo 'link' (mantendo proteção de ficheiros normais e propagação de author_name)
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
    end if;
    if pg_trigger_depth() <= 1 then
      new.author_name := old.author_name;
    end if;
  end if;
  return new;
end;
$$;

notify pgrst, 'reload schema';
