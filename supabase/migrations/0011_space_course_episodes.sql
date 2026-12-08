-- Página do curso dentro do espaço (aberta, sem login): a lista de episódios já lançados
-- (só título e duração; os vídeos continuam protegidos).
create or replace function public.space_page(p_slug text)
returns jsonb
language sql
stable
security definer
set search_path = ''
as $$
  select jsonb_build_object(
    'slug', s.slug,
    'name', s.name,
    'logo_path', s.logo_path,
    'theme', s.theme,
    'blocks', s.blocks,
    'owner_name', p.full_name,
    'courses', coalesce((
      select jsonb_agg(jsonb_build_object(
        'slug', c.slug,
        'title', c.title,
        'description', c.description,
        'category', c.category,
        'level', c.level,
        'price_cents', c.price_cents,
        'currency', c.currency,
        'cover_path', c.cover_path,
        'episode_count', (select count(*) from public.episodes e where e.course_id = c.id and e.release_at <= now()),
        'episodes', coalesce((
          select jsonb_agg(jsonb_build_object(
            'title', e.title,
            'duration_sec', e.duration_sec,
            'is_free_preview', e.is_free_preview
          ) order by e.release_at)
          from public.episodes e
          where e.course_id = c.id and e.release_at <= now()
        ), '[]'::jsonb)
      ) order by c.created_at desc)
      from public.courses c
      where c.teacher_id = s.owner_id and c.published
    ), '[]'::jsonb)
  )
  from public.spaces s
  join public.profiles p on p.id = s.owner_id
  where s.slug = lower(p_slug) and s.published;
$$;

grant execute on function public.space_page(text) to anon, authenticated;
