import { cookies } from "next/headers";
import { getNavFeatures, getViewer } from "@/lib/auth";
import { SidebarNav } from "./sidebar-nav";
import { StudentPreviewBar } from "./student-preview-bar";

/** Menu lateral da plataforma. Sem login não desenha nada (quem chama decide o que fazer). */
export async function AppSidebar() {
  const [viewer, features, cookieStore] = await Promise.all([getViewer(), getNavFeatures(), cookies()]);
  if (!viewer) return null;
  // Preferência "menu recolhido" fica num cookie para o servidor já desenhar do jeito certo (sem piscar).
  const collapsed = cookieStore.get("sidebar")?.value === "collapsed";
  return (
    <SidebarNav
      name={viewer.fullName}
      isTeacher={viewer.isTeacher}
      canPreviewAsStudent={viewer.actualIsTeacher && !viewer.studentPreview}
      previewingAsStudent={Boolean(viewer.studentPreview)}
      features={features}
      initialCollapsed={collapsed}
    />
  );
}

export async function AppPreviewBar() {
  const viewer = await getViewer();
  return viewer?.studentPreview ? <StudentPreviewBar mode={viewer.studentPreview} /> : null;
}

export function SidebarFallback() {
  return <div className="hidden h-screen w-64 shrink-0 border-r border-line bg-surface md:block" />;
}
