/** Aceita só caminhos internos ("/inicio"), nunca URLs externas, para evitar open redirect. */
export function safePath(value: FormDataEntryValue | string | null | undefined, fallback = "/inicio") {
  const path = typeof value === "string" ? value : "";
  if (!path.startsWith("/") || path.startsWith("//") || path.startsWith("/\\")) return fallback;
  return path;
}
