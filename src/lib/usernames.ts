/**
 * Contas sem e-mail (ex.: instituições que entram com um nome de usuário, como "edc").
 * O Supabase exige e-mail, então o usuário vira um endereço interno que não recebe mensagens.
 * Domínio .invalid é reservado: nunca existe na internet.
 */
export const USERNAME_EMAIL_DOMAIN = "usuarios.trilhar.invalid";

/** "edc" -> "edc@usuarios.trilhar.invalid"; e-mails comuns passam direto. */
export function loginToEmail(login: string) {
  const value = login.trim().toLowerCase();
  if (!value || value.includes("@")) return value;
  return `${value}@${USERNAME_EMAIL_DOMAIN}`;
}

export function isUsernameAccount(email: string) {
  return email.endsWith(`@${USERNAME_EMAIL_DOMAIN}`);
}
