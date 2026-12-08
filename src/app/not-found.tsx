import Link from "next/link";
import { APP_NAME } from "@/lib/config";
import { Logo } from "@/components/brand";

/** Endereço que não existe (fora da área logada). */
export default function NotFound() {
  return (
    <div className="flex min-h-screen flex-col items-center justify-center bg-paper px-4 text-center">
      <Link href="/" className="font-display text-2xl font-semibold" aria-label={APP_NAME}>
        <Logo size={34} />
      </Link>
      <h1 className="mt-8 text-xl font-semibold">Página não encontrada</h1>
      <p className="mt-2 max-w-sm text-sm text-muted">
        O endereço pode estar errado, ou a página foi removida ou ainda não foi publicada.
      </p>
      <Link href="/" className="btn btn-primary mt-6">
        Ir para a página inicial
      </Link>
    </div>
  );
}
