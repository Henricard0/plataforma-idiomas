import { Suspense } from "react";
import { getViewer } from "@/lib/auth";
import { AppPreviewBar, AppSidebar } from "@/app/(app)/app-frame";
import { GuestTopBar } from "@/components/space/guest-top-bar";

/**
 * Os espaços dos professores ficam dentro da Trilhar: quem está logado continua com o menu
 * da plataforma; quem ainda não entrou vê o topo da Trilhar com "Entrar" e "Criar conta".
 */
export default function SpaceLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen md:flex">
      <Suspense fallback={null}>
        <AppSidebar />
      </Suspense>
      <main className="min-w-0 flex-1">
        <Suspense fallback={null}>
          <TopBar />
        </Suspense>
        {children}
      </main>
    </div>
  );
}

async function TopBar() {
  const viewer = await getViewer();
  if (!viewer) return <GuestTopBar />;
  return <AppPreviewBar />;
}
