-- Vitrine pública: devolve também o endereço do espaço publicado do professor (se houver),
-- para o nome do professor levar à página dele.
drop function if exists public.catalog_courses(integer);

create function public.catalog_courses(p_limit integer default 60)
returns table (
  slug text,
  title text,
  description text,
  category text,
  level text,
  price_cents integer,
  currency text,
  billing public.billing_type,
  cover_path text,
  teacher_name text,
  episode_count integer,
  space_slug text
)
language sql
stable
security definer
set search_path = ''
as $$
  select c.slug, c.title, c.description, c.category, c.level, c.price_cents, c.currency, c.billing,
         c.cover_path, p.full_name,
         (select count(*)::int from public.episodes e where e.course_id = c.id and e.release_at <= now()),
         (select s.slug from public.spaces s where s.owner_id = c.teacher_id and s.published)
  from public.courses c
  join public.profiles p on p.id = c.teacher_id
  where c.published
  order by c.created_at desc
  limit least(greatest(coalesce(p_limit, 60), 1), 200);
$$;

grant execute on function public.catalog_courses(integer) to anon, authenticated;
