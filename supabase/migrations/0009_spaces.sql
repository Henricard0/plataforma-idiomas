-- Espaços personalizados: cada professor (ou instituição) monta a própria página pública
-- em trilhar.com.br/{slug}, com logo, cores, fonte e blocos de conteúdo.
-- O tema e os blocos ficam em JSON e são validados pelo site antes de salvar.

create table public.spaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null unique references public.profiles (id) on delete cascade,
  slug text not null unique
    check (slug ~ '^[a-z0-9][a-z0-9-]{1,38}[a-z0-9]$'),
  name text not null check (char_length(name) between 1 and 80),
  logo_path text,
  theme jsonb not null default '{}'::jsonb,
  blocks jsonb not null default '[]'::jsonb check (jsonb_typeof(blocks) = 'array'),
  published boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create trigger spaces_touch_updated_at
  before update on public.spaces
  for each row execute function public.touch_updated_at();

alter table public.spaces enable row level security;

-- Leitura: espaços publicados para todos; rascunho só para o dono.
create policy "spaces: ler publicados ou o próprio" on public.spaces
  for select to anon, authenticated using (published or owner_id = (select auth.uid()));
create policy "spaces: professor cria o próprio" on public.spaces
  for insert to authenticated with check (owner_id = (select auth.uid()) and public.is_teacher());
create policy "spaces: dono edita" on public.spaces
  for update to authenticated using (owner_id = (select auth.uid()))
  with check (owner_id = (select auth.uid()));
create policy "spaces: dono apaga" on public.spaces
  for delete to authenticated using (owner_id = (select auth.uid()));

-- Página pública do espaço: dados do espaço + cursos publicados do dono, numa chamada só.
-- Visitantes sem login podem chamar; só devolve espaços publicados.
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
        'episode_count', (select count(*) from public.episodes e where e.course_id = c.id and e.release_at <= now())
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
