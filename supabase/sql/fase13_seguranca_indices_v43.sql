-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 13 (v4.3) — Pin Atómico no Chat, Policy de Prefixos no Storage & Índices FK
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

-- 1. RPC ATÓMICA PARA FIXAR / DESAFIXAR MENSAGEM NO CHAT (APENAS MOD)
-- Evita estado intermédio com 0 ou 2 mensagens fixadas em chamadas concorrentes
create or replace function public.pin_chat_message(
  p_message_id bigint,
  p_pinned boolean default true
)
returns public.chat_messages
language plpgsql
security definer
set search_path = public
as $$
declare
  v_row public.chat_messages;
begin
  if auth.uid() is null or not public.is_admin() then
    raise exception 'Apenas o moderador pode fixar ou desafixar mensagens.';
  end if;

  if p_pinned then
    update public.chat_messages
       set is_pinned = false
     where is_pinned = true
       and id <> p_message_id;
  end if;

  update public.chat_messages
     set is_pinned = coalesce(p_pinned, false)
   where id = p_message_id
  returning * into v_row;

  if not found then
    raise exception 'Mensagem não encontrada.';
  end if;

  return v_row;
end;
$$;

grant execute on function public.pin_chat_message(bigint, boolean) to authenticated;

-- 2. ENDURECER POLICY DE UPLOAD NO BUCKET 'materials' (EXIGE PREFIXO <course_id>/<section>/)
drop policy if exists "materials_storage_insert_auth" on storage.objects;
create policy "materials_storage_insert_auth" on storage.objects
  for insert to authenticated
  with check (
    bucket_id = 'materials'
    and auth.uid() is not null
    and name ~ '^[a-z0-9-]{2,20}/(powerpoint|resumos|testes|exame)/[^/]+$'
    and name not like '%..%'
  );

-- 3. ÍNDICES EM FALTA NAS CHAVES ESTRANGEIRAS (ACELERA TRIGGERS DE PERFIL E LIMPEZA DE UCs)
create index if not exists idx_materials_uploaded_by
  on public.materials (uploaded_by);

create index if not exists idx_chat_messages_user_id
  on public.chat_messages (user_id);

create index if not exists idx_activity_feed_user_id
  on public.activity_feed (user_id);

create index if not exists idx_activity_feed_course_id
  on public.activity_feed (course_id);

create index if not exists idx_feature_ideas_user_id
  on public.feature_ideas (user_id);

notify pgrst, 'reload schema';
