-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 11 (v3.5) — Renomear Categorias / Separadores de Materiais (Criador ou MOD)
-- Executar uma vez no Supabase SQL Editor (100% idempotente)
-- ============================================================================

create or replace function public.rename_material_group(
  p_course_id text,
  p_section text,
  p_old_group text,
  p_new_group text
)
returns integer
language plpgsql
security definer
set search_path = public
as $$
declare
  v_uid uuid;
  v_is_admin boolean;
  v_old text;
  v_new text;
  v_first_owner uuid;
  v_all_mine boolean;
  v_count integer := 0;
begin
  v_uid := auth.uid();
  if v_uid is null then
    raise exception 'Sessão autenticada obrigatória.';
  end if;

  v_old := coalesce(nullif(trim(p_old_group), ''), 'Geral');
  v_new := trim(coalesce(p_new_group, ''));

  if char_length(v_new) < 1 or char_length(v_new) > 80 then
    raise exception 'O nome da categoria deve ter entre 1 e 80 carateres.';
  end if;

  v_is_admin := public.is_admin();

  select m.uploaded_by
    into v_first_owner
    from public.materials m
   where m.course_id = p_course_id
     and m.section = p_section
     and coalesce(nullif(trim(m.grupo), ''), 'Geral') = v_old
   order by m.created_at asc
   limit 1;

  if not found then
    return 0;
  end if;

  select bool_and(m.uploaded_by = v_uid)
    into v_all_mine
    from public.materials m
   where m.course_id = p_course_id
     and m.section = p_section
     and coalesce(nullif(trim(m.grupo), ''), 'Geral') = v_old;

  if not (v_is_admin or v_first_owner = v_uid or coalesce(v_all_mine, false)) then
    raise exception 'Apenas quem criou esta categoria ou um moderador pode renomeá-la.';
  end if;

  update public.materials m
     set grupo = v_new
   where m.course_id = p_course_id
     and m.section = p_section
     and coalesce(nullif(trim(m.grupo), ''), 'Geral') = v_old;

  get diagnostics v_count = row_count;
  return v_count;
end;
$$;

grant execute on function public.rename_material_group(text, text, text, text) to authenticated;
