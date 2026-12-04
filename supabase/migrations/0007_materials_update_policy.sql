-- O professor pode editar os próprios materiais (título, descrição, aula e arquivo).
create policy "materials: professor edita" on public.materials
  for update to authenticated
  using (teacher_id = (select auth.uid()))
  with check (
    teacher_id = (select auth.uid())
    and file_path like (select auth.uid())::text || '/%'
    and (
      class_id is null
      or exists (select 1 from public.classes c where c.id = class_id and c.teacher_id = (select auth.uid()))
    )
  );
