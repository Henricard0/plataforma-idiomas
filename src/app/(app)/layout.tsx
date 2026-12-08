import { Suspense } from "react";
import { redirect } from "next/navigation";
import { getViewer } from "@/lib/auth";
import { PageSkeleton } from "@/components/ui";
import { AppPreviewBar, AppSidebar, SidebarFallback } from "./app-frame";
import { MainFrame } from "./main-frame";

export default function AppLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:flex">
      <Suspense fallback={<SidebarFallback />}>
        <Sidebar />
      </Suspense>
      <main className="min-w-0 flex-1">
        <Suspense fallback={null}>
          <AppPreviewBar />
        </Suspense>
        <Suspense
          fallback={
            <div className="mx-auto max-w-6xl px-4 py-6 sm:px-8 md:py-10">
              <PageSkeleton />
            </div>
          }
        >
          <MainFrame>
            <Suspense fallback={<PageSkeleton />}>{children}</Suspense>
          </MainFrame>
        </Suspense>
      </main>
    </div>
  );
}

async function Sidebar() {
  if (!(await getViewer())) redirect("/entrar");
  return <AppSidebar />;
}
