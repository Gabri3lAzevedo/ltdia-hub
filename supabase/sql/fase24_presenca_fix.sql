-- ============================================================================
-- LTDIA Hub — Fase 24 (v4.16.3): Fix Presença Online + Limpeza Índices Votes
-- Executar no Supabase SQL Editor (idempotente)
-- ============================================================================

drop function if exists public.leave_presence();

create or replace function public.leave_presence(p_preserve_last_seen boolean default true)
returns jsonb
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

  perform set_config('app.presence_rpc', '1', true);

  update public.profiles
     set is_online = false,
         last_seen_at = case
           when coalesce(p_preserve_last_seen, true) then last_seen_at
           else now()
         end
   where id = v_uid;

  perform set_config('app.presence_rpc', '0', true);

  return jsonb_build_object('ok', true);
end;
$$;

revoke all on function public.leave_presence(boolean) from public, anon;
grant execute on function public.leave_presence(boolean) to authenticated;

drop index if exists public.idx_material_votes_mat_user;
drop index if exists public.idx_material_votes_material;

notify pgrst, 'reload schema';
