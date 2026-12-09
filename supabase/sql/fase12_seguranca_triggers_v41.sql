-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 12 (v4.1) — Segurança de Perfis & Correção de Triggers de Propagação de Nome
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. PROTEGER CAMPOS IMUTÁVEIS EM public.profiles (IMPEDE ALTERAR username/role VIA API)
create or replace function public.handle_profile_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  if not public.is_admin() then
    new.id := old.id;
    new.username := old.username;
    new.role := old.role;
    new.created_at := old.created_at;
  end if;
  return new;
end;
$$;

drop trigger if exists trg_profiles_before_update on public.profiles;
create trigger trg_profiles_before_update
  before update on public.profiles
  for each row execute function public.handle_profile_before_update();

-- 2. CORRIGIR CONFLITO DE TRIGGERS EM public.materials
-- Permite atualizar author_name quando o UPDATE vem de trg_profiles_sync_material_author (pg_trigger_depth() > 1)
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
    new.filename := old.filename;
    new.file_ext := old.file_ext;
    new.mime_type := old.mime_type;
    new.size_bytes := old.size_bytes;
    new.storage_path := old.storage_path;
    new.uploaded_by := old.uploaded_by;
    new.created_at := old.created_at;
    if pg_trigger_depth() <= 1 then
      new.author_name := old.author_name;
    end if;
  end if;
  return new;
end;
$$;

-- 3. CORRIGIR CONFLITO DE TRIGGERS EM public.chat_messages
-- Permite atualizar author_name quando o UPDATE vem de trg_profiles_sync_community_author (pg_trigger_depth() > 1)
create or replace function public.handle_chat_before_update()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_is_admin boolean;
begin
  -- Se o UPDATE foi disparado pelo trigger de sincronização de nome em public.profiles,
  -- preserva tudo exceto author_name e não toca em edited_at.
  if pg_trigger_depth() > 1 then
    new.id := old.id;
    new.user_id := old.user_id;
    new.body := old.body;
    new.created_at := old.created_at;
    new.reply_to_id := old.reply_to_id;
    new.reply_author := old.reply_author;
    new.reply_excerpt := old.reply_excerpt;
    new.is_pinned := old.is_pinned;
    new.edited_at := old.edited_at;
    return new;
  end if;

  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Sessão autenticada obrigatória para atualizar mensagens.';
  end if;

  v_is_admin := public.is_admin();

  -- Metadados imutáveis em chamadas diretas da API
  new.id := old.id;
  new.user_id := old.user_id;
  new.author_name := old.author_name;
  new.created_at := old.created_at;
  new.reply_to_id := old.reply_to_id;
  new.reply_author := old.reply_author;
  new.reply_excerpt := old.reply_excerpt;

  -- Apenas o moderador pode alterar is_pinned
  if not v_is_admin then
    new.is_pinned := old.is_pinned;
  end if;

  -- Apenas o próprio autor pode editar o corpo da mensagem
  if new.body is distinct from old.body then
    if v_uid <> old.user_id then
      raise exception 'Apenas o autor pode editar o texto da própria mensagem.';
    end if;
    new.edited_at := now();
  else
    new.edited_at := old.edited_at;
  end if;

  return new;
end;
$$;
