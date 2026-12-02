-- Capa dos cursos: caminho do arquivo no bucket público "public-assets"
-- ({professor_id}/capas/...). Sem capa, o site usa uma foto padrão da área.
alter table public.courses add column cover_path text;
