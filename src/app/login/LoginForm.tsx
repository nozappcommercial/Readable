"use client";

import { useActionState } from "react";
import { signInWithEmail, signInWithGoogle, type LoginState } from "@/modules/auth/actions";

export function LoginForm() {
  const [state, action, pending] = useActionState<LoginState, FormData>(signInWithEmail, {});

  if (state.sent) {
    return <p className="rounded-xl bg-amber-100 p-4 text-amber-900">Controlla la tua email: ti abbiamo inviato il link per entrare.</p>;
  }

  return (
    <div className="space-y-4">
      <form action={signInWithGoogle}>
        <button className="w-full rounded-lg border border-stone-300 bg-white py-3 font-semibold dark:border-stone-700 dark:bg-stone-900">
          Continua con Google
        </button>
      </form>
      <p className="text-center text-sm text-stone-500">oppure</p>
      <form action={action} className="space-y-3">
        <input
          name="email"
          type="email"
          required
          placeholder="la-tua@email.it"
          className="w-full rounded-lg border border-stone-300 bg-white px-3 py-3 dark:border-stone-700 dark:bg-stone-900"
        />
        {state.error && <p className="text-sm text-red-700">{state.error}</p>}
        <button disabled={pending} className="w-full rounded-lg bg-amber-700 py-3 font-semibold text-white disabled:opacity-60">
          {pending ? "Invio…" : "Ricevi il link via email"}
        </button>
      </form>
    </div>
  );
}
