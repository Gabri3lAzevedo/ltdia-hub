-- ============================================================================
-- LTDIA Hub · ISCTE-Sintra
-- Fase 23 (v4.16) — Hardening Anti-Duplicados Atómico (Índices UNIQUE Funcionais)
--                   & Índice de Cobertura em material_votes
-- Executar uma vez no Supabase SQL Editor (100% idempotente e seguro)
-- ============================================================================

-- 1. ÍNDICE UNIQUE FUNCIONAL PARCIAL PARA NOME NORMALIZADO + TAMANHO (ELIMINA RACE CONDITION TOCTOU)
do $$
begin
  create unique index if not exists idx_materials_unique_norm_fn_size
    on public.materials (course_id, section, public.norm_material_filename(filename), size_bytes)
    where lower(coalesce(file_ext, '')) <> 'link'
      and public.norm_material_filename(filename) <> ''
      and coalesce(size_bytes, 0) > 0;
exception
  when unique_violation then
    raise notice 'Aviso: já existem ficheiros duplicados (mesmo nome normalizado + tamanho) em public.materials; limpa-os primeiro para ativar idx_materials_unique_norm_fn_size.';
end $$;

-- 2. ÍNDICE UNIQUE FUNCIONAL PARCIAL PARA LINKS EXTERNOS NORMALIZADOS (ELIMINA RACE CONDITION TOCTOU)
do $$
begin
  create unique index if not exists idx_materials_unique_norm_url
    on public.materials (course_id, section, public.norm_material_url(external_url))
    where lower(coalesce(file_ext, '')) = 'link'
      and public.norm_material_url(external_url) <> '';
exception
  when unique_violation then
    raise notice 'Aviso: já existem links duplicados em public.materials; limpa-os primeiro para ativar idx_materials_unique_norm_url.';
end $$;

-- 3. ÍNDICE DE COBERTURA PARA CONSULTAS DE VOTOS POR MATERIAL
create index if not exists idx_material_votes_mat_user
  on public.material_votes (material_id, user_id);

notify pgrst, 'reload schema';
