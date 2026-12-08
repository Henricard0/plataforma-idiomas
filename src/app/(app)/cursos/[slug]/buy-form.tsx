"use client";

import { useActionState } from "react";
import { startCheckout, type CheckoutState } from "../actions";

/** Botão que leva o aluno ao pagamento do Mercado Pago. */
export function BuyForm({
  courseId,
  label,
  secondary = false,
  buttonClassName,
}: {
  courseId: string;
  label: string;
  secondary?: boolean;
  /** Classes do botão (ex.: botão com a identidade do professor). */
  buttonClassName?: string;
}) {
  const [state, action, pending] = useActionState<CheckoutState, FormData>(startCheckout, {});
  return (
    <form action={action} className="space-y-3">
      <input type="hidden" name="course_id" value={courseId} />
      {state.error ? (
        <p className="rounded-lg bg-red-500/10 px-3 py-2 text-sm text-danger" role="alert">
          {state.error}
        </p>
      ) : null}
      <button type="submit" className={buttonClassName ?? `btn ${secondary ? "btn-secondary" : "btn-primary"} w-full`} disabled={pending}>
        {pending ? "Abrindo pagamento…" : label}
      </button>
    </form>
  );
}
