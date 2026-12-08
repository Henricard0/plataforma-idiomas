"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useSearchParams } from "next/navigation";
import { signIn, signUp, type AuthState } from "./actions";

/** Mantém o destino (?next=) ao trocar entre "Entrar" e "Criar conta". */
function withNext(path: string, next: string | null) {
  return next ? `${path}?next=${encodeURIComponent(next)}` : path;
}

export function LoginForm() {
  const params = useSearchParams();
  const [state, action, pending] = useActionState<AuthState, FormData>(signIn, {});
  const linkError = params.get("erro") === "link";

  return (
    <form action={action} className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Entrar</h1>
        <p className="mt-1 text-sm text-muted">Acesse suas aulas, cursos e comunidades.</p>
      </div>
      {linkError && !state.error ? (
        <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger" role="alert">
          O link de acesso expirou ou já foi usado. Entre com e-mail e senha.
        </p>
      ) : null}
      {state.error ? (
        <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger" role="alert">
          {state.error}
        </p>
      ) : null}
      <input type="hidden" name="next" value={params.get("next") ?? "/inicio"} />
      <div>
        <label className="label" htmlFor="email">
          E-mail ou usuário
        </label>
        <input id="email" name="email" type="text" inputMode="email" autoComplete="username" autoCapitalize="none" spellCheck={false} required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Senha
        </label>
        <input id="password" name="password" type="password" autoComplete="current-password" required className="input" />
      </div>
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Entrando…" : "Entrar"}
      </button>
      <p className="text-center text-sm text-muted">
        Ainda não tem conta?{" "}
        <Link href={withNext("/cadastro", params.get("next"))} className="font-medium text-accent-fg hover:underline">
          Criar conta
        </Link>
      </p>
    </form>
  );
}

export function SignupForm() {
  const params = useSearchParams();
  const next = params.get("next");
  const [state, action, pending] = useActionState<AuthState, FormData>(signUp, {});

  if (state.message) {
    return (
      <div className="space-y-3">
        <h1 className="text-xl font-semibold">Confira seu e-mail</h1>
        <p className="text-sm text-muted">{state.message}</p>
        <Link href="/entrar" className="btn btn-secondary w-full">
          Voltar para entrar
        </Link>
      </div>
    );
  }

  return (
    <form action={action} className="space-y-4">
      <div>
        <h1 className="text-xl font-semibold">Criar conta</h1>
        <p className="mt-1 text-sm text-muted">
          {next?.startsWith("/cursos/")
            ? "Leva menos de um minuto. Depois você volta direto para o curso para finalizar a compra."
            : "Leva menos de um minuto."}
        </p>
      </div>
      <input type="hidden" name="next" value={next ?? "/inicio"} />
      {state.error ? (
        <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger" role="alert">
          {state.error}
        </p>
      ) : null}
      <div>
        <label className="label" htmlFor="full_name">
          Nome completo
        </label>
        <input id="full_name" name="full_name" autoComplete="name" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="email">
          E-mail
        </label>
        <input id="email" name="email" type="email" autoComplete="email" required className="input" />
      </div>
      <div>
        <label className="label" htmlFor="password">
          Senha
        </label>
        <input
          id="password"
          name="password"
          type="password"
          autoComplete="new-password"
          minLength={8}
          required
          className="input"
        />
        <p className="hint">Mínimo de 8 caracteres.</p>
      </div>
      <button type="submit" className="btn btn-primary w-full" disabled={pending}>
        {pending ? "Criando conta…" : "Criar conta"}
      </button>
      <p className="text-center text-sm text-muted">
        Já tem conta?{" "}
        <Link href={withNext("/entrar", next)} className="font-medium text-accent-fg hover:underline">
          Entrar
        </Link>
      </p>
    </form>
  );
}
