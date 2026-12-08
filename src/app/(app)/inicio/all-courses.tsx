"use client";

import { useState } from "react";
import { CourseCard, type CourseCardData } from "@/components/course-card";

/** Grade com todos os cursos e filtro por área. */
export function AllCourses({ courses }: { courses: (CourseCardData & { category: string })[] }) {
  const [area, setArea] = useState("todos");
  const areas = Array.from(new Map(courses.map((c) => [c.category, c.categoryLabel])).entries());
  const visible = area === "todos" ? courses : courses.filter((c) => c.category === area);

  return (
    <section className="mb-10">
      <h2 className="mb-3 text-lg font-semibold">Todos os cursos</h2>
      {areas.length > 1 ? (
        <div className="mb-5 flex flex-wrap gap-2" role="group" aria-label="Filtrar por área">
          {[["todos", "Todos"] as const, ...areas].map(([code, label]) => (
            <button
              key={code}
              type="button"
              onClick={() => setArea(code)}
              aria-pressed={area === code}
              className={`h-9 rounded-full border px-4 text-sm transition-colors ${
                area === code
                  ? "border-accent bg-accent text-white"
                  : "border-line bg-surface text-muted hover:border-white/30 hover:text-ink"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      ) : null}
      <ul className="grid gap-5 grid-cols-[repeat(auto-fill,minmax(min(100%,16rem),1fr))]">
        {visible.map((c) => (
          <li key={c.slug}>
            <CourseCard course={c} />
          </li>
        ))}
      </ul>
    </section>
  );
}
