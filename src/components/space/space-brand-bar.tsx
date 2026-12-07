import Link from "next/link";
import { logoUrl, readableOn } from "@/lib/spaces";
import type { SpaceBrand } from "@/lib/space-brand";

/** Faixa com logo e cores do espaço do professor, no topo das páginas do curso. */
export function SpaceBrandBar({ brand, label = "Um curso de" }: { brand: SpaceBrand; label?: string }) {
  const logo = logoUrl(brand.logoPath);
  const onPrimary = readableOn(brand.theme.primary);
  return (
    <div
      className="mb-6 flex items-center justify-between gap-4 overflow-hidden rounded-xl px-4 py-3 sm:px-5"
      style={{ background: brand.theme.primary, color: onPrimary }}
    >
      <div className="flex min-w-0 items-center gap-3">
        {logo ? (
          <span className="flex h-11 shrink-0 items-center rounded-lg bg-white px-2.5">
            {/* eslint-disable-next-line @next/next/no-img-element -- logo do storage */}
            <img src={logo} alt="" className="max-h-8 max-w-28 object-contain" />
          </span>
        ) : null}
        <div className="min-w-0">
          <p className="text-xs opacity-75">{label}</p>
          <p className="truncate font-semibold">{brand.name}</p>
        </div>
      </div>
      <Link
        href={`/${brand.slug}`}
        className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg px-3 text-sm font-medium"
        style={{ background: brand.theme.accent, color: readableOn(brand.theme.accent) }}
      >
        <span className="hidden sm:inline">Conheça o espaço</span>
        <span className="sm:hidden">Espaço</span> →
      </Link>
    </div>
  );
}
