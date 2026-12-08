import Link from "next/link";
import { APP_NAME } from "@/lib/config";
import { Logo } from "@/components/brand";

export default function AuthLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="relative flex min-h-screen flex-col items-center justify-center overflow-hidden px-4 py-12">
      {/* eslint-disable-next-line @next/next/no-img-element -- imagem decorativa estática */}
      <img src="/img/caderno.jpg" alt="" className="absolute inset-0 h-full w-full scale-105 object-cover blur-[2px]" />
      <div className="absolute inset-0 bg-black/75" />
      <Link href="/" className="relative mb-8 font-display text-2xl font-semibold text-white" aria-label={APP_NAME}>
        <Logo size={34} />
      </Link>
      <div className="card relative w-full max-w-sm p-6 shadow-2xl shadow-black/50 sm:p-8">{children}</div>
    </div>
  );
}
