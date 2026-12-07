import { Inter, Lora, Montserrat, Nunito, Outfit, Poppins } from "next/font/google";
import type { FontKey } from "@/lib/spaces";

// Fontes dos títulos dos espaços. preload: false — o navegador só baixa a fonte que o espaço usa.
const outfit = Outfit({ subsets: ["latin"], weight: ["500", "600", "800"], variable: "--sp-f-outfit", preload: false, display: "swap" });
const poppins = Poppins({ subsets: ["latin"], weight: ["500", "600", "800"], variable: "--sp-f-poppins", preload: false, display: "swap" });
const montserrat = Montserrat({ subsets: ["latin"], weight: ["500", "600", "800"], variable: "--sp-f-montserrat", preload: false, display: "swap" });
const nunito = Nunito({ subsets: ["latin"], weight: ["600", "800"], variable: "--sp-f-nunito", preload: false, display: "swap" });
const inter = Inter({ subsets: ["latin"], weight: ["500", "600", "800"], variable: "--sp-f-inter", preload: false, display: "swap" });
const lora = Lora({ subsets: ["latin"], weight: ["500", "600", "700"], variable: "--sp-f-lora", preload: false, display: "swap" });

export const SPACE_FONT_VARS = [outfit, poppins, montserrat, nunito, inter, lora].map((f) => f.variable).join(" ");

export const FONT_STACKS: Record<FontKey, string> = {
  outfit: "var(--sp-f-outfit), sans-serif",
  poppins: "var(--sp-f-poppins), sans-serif",
  montserrat: "var(--sp-f-montserrat), sans-serif",
  nunito: "var(--sp-f-nunito), sans-serif",
  inter: "var(--sp-f-inter), sans-serif",
  fraunces: "var(--font-fraunces), Georgia, serif",
  lora: "var(--sp-f-lora), Georgia, serif",
};

/** Fontes serifadas ficam melhores sem o "apertado" e o peso extra das sem serifa. */
export const SERIF_FONTS: FontKey[] = ["fraunces", "lora"];
