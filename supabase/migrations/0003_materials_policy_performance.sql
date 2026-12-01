-- Regra de leitura dos materiais em forma de conjunto: o banco descobre uma vez
-- de quais professores/aulas o aluno faz parte, em vez de chamar uma função por linha.
drop policy "materials: professor e alunos com acesso veem" on public.materials;

create policy "materials: professor e alunos com acesso veem" on public.materials
  for select to authenticated using (
    teacher_id = (select auth.uid())
    or (
      class_id is null
      and teacher_id in (
        select ts.teacher_id from public.teacher_students ts where ts.student_id = (select auth.uid())
      )
    )
    or class_id in (
      select cs.class_id from public.class_students cs where cs.student_id = (select auth.uid())
    )
  );
