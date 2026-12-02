-- Plataforma de cursos: "idioma" vira "área" (os idiomas continuam como áreas)
-- e cada professor escolhe quais funcionalidades usa.

alter table public.classes rename column language to category;
alter table public.materials rename column language to category;
alter table public.courses rename column language to category;
alter table public.lives rename column language to category;
alter table public.communities rename column language to category;

-- Funcionalidades que o professor ativou. Vazio = ainda não escolheu.
alter table public.profiles
  add column enabled_features text[] not null default '{}'
  check (
    enabled_features <@ array['live_classes', 'materials', 'recorded_courses', 'lives', 'messages', 'communities']::text[]
  );

-- Cada pessoa pode editar as próprias funcionalidades (o papel de professor continua bloqueado).
grant update (enabled_features) on public.profiles to authenticated;

-- Professores que já existem continuam com tudo ligado.
update public.profiles
set enabled_features = array['live_classes', 'materials', 'recorded_courses', 'lives', 'messages', 'communities']
where role in ('teacher', 'admin');
