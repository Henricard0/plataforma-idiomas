"use client";

import { useActionState } from "react";
import { FEATURES, type FeatureKey } from "@/lib/config";
import { changePassword, saveFeatures, saveProfile, type SettingsState } from "./actions";

export function FeaturesForm({ enabled }: { enabled: FeatureKey[] }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveFeatures, {});
  return (
    <form action={action} className="space-y-4">
      <fieldset>
        <legend className="sr-only">Funcionalidades</legend>
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
          {FEATURES.map((f) => (
            <li key={f.key}>
              <label className="flex cursor-pointer items-start gap-3 px-4 py-3.5 hover:bg-paper">
                <input
                  type="checkbox"
                  name="features"
                  value={f.key}
                  defaultChecked={enabled.includes(f.key)}
                  className="mt-1 size-4 accent-accent-fg"
                />
                <span>
                  <span className="block text-sm font-medium">{f.label}</span>
                  <span className="block text-sm text-muted">{f.description}</span>
                </span>
              </label>
            </li>
          ))}
        </ul>
      </fieldset>
      {state.error ? (
        <p className="text-sm text-danger" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.message ? <p className="text-sm text-accent-fg">{state.message}</p> : null}
      <button type="submit" className="btn btn-primary" disabled={pending}>
        {pending ? "Salvando…" : "Salvar funcionalidades"}
      </button>
    </form>
  );
}

export function ProfileForm({ fullName, bio }: { fullName: string; bio: string }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(saveProfile, {});
  return (
    <form action={action} className="card space-y-4 p-5">
      <div>
        <label className="label" htmlFor="full_name">
          Nome
        </label>
        <input id="full_name" name="full_name" required maxLength={120} defaultValue={fullName} className="input" />
      </div>
      <div>
        <label className="label" htmlFor="bio">
          Sobre você (opcional)
        </label>
        <textarea id="bio" name="bio" rows={3} maxLength={600} defaultValue={bio} className="input" />
      </div>
      {state.error ? (
        <p className="text-sm text-danger" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.message ? <p className="text-sm text-accent-fg">{state.message}</p> : null}
      <button type="submit" className="btn btn-secondary" disabled={pending}>
        {pending ? "Salvando…" : "Salvar perfil"}
      </button>
    </form>
  );
}

export function PasswordForm({ login }: { login: string }) {
  const [state, action, pending] = useActionState<SettingsState, FormData>(changePassword, {});
  return (
    <form action={action} className="space-y-4">
      <p className="text-sm text-muted">
        Você entra com <b className="text-ink">{login}</b>.
      </p>
      <input type="text" name="username" autoComplete="username" value={login} readOnly hidden />
      <div className="grid gap-4 sm:grid-cols-2">
        <div>
          <label className="label" htmlFor="new-password">
            Nova senha
          </label>
          <input id="new-password" name="password" type="password" autoComplete="new-password" minLength={8} required className="input" />
        </div>
        <div>
          <label className="label" htmlFor="confirm-password">
            Repita a nova senha
          </label>
          <input id="confirm-password" name="confirm" type="password" autoComplete="new-password" minLength={8} required className="input" />
        </div>
      </div>
      {state.error ? (
        <p className="text-sm text-danger" role="alert">
          {state.error}
        </p>
      ) : null}
      {state.message ? <p className="text-sm text-accent-fg">{state.message}</p> : null}
      <button type="submit" className="btn btn-secondary" disabled={pending}>
        {pending ? "Trocando…" : "Trocar senha"}
      </button>
    </form>
  );
}
