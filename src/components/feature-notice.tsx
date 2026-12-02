import Link from "next/link";
import { FEATURES, type FeatureKey } from "@/lib/config";

/** Aviso para o professor que ainda não ativou esta funcionalidade. */
export function FeatureOffNotice({ feature }: { feature: FeatureKey }) {
  const label = FEATURES.find((f) => f.key === feature)?.label ?? feature;
  return (
    <div className="mb-6 flex flex-col gap-3 rounded-lg border border-line bg-surface px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between">
      <p className="text-muted">
        <span className="font-medium text-ink">{label}</span> está desligado para você. Ative em Configurações para criar
        e gerenciar por aqui.
      </p>
      <Link href="/configuracoes" className="btn btn-secondary btn-sm shrink-0">
        Abrir Configurações
      </Link>
    </div>
  );
}
