"use client";

import { useActionState, useState } from "react";
import { signIn, signUp, signInWithGoogle, type AuthState } from "@/modules/auth/actions";

const field = "w-full rounded-lg border border-stone-300 bg-white px-3 py-3 dark:border-stone-700 dark:bg-stone-900";

export function LoginForm() {
  const [mode, setMode] = useState<"login" | "signup">("login");
  const [loginState, loginAction, loggingIn] = useActionState<AuthState, FormData>(signIn, {});
  const [signupState, signupAction, signingUp] = useActionState<AuthState, FormData>(signUp, {});
  const state = mode === "login" ? loginState : signupState;
  const pending = loggingIn || signingUp;

  return (
    <div className="space-y-5">
      <div className="grid grid-cols-2 rounded-lg bg-stone-200 p-1 text-sm dark:bg-stone-800">
        {(["login", "signup"] as const).map((m) => (
          <button
            key={m}
            type="button"
            onClick={() => setMode(m)}
            className={`rounded-md py-2 font-semibold ${mode === m ? "bg-white shadow dark:bg-stone-950" : "text-stone-600 dark:text-stone-400"}`}
          >
            {m === "login" ? "Accedi" : "Registrati"}
          </button>
        ))}
      </div>

      <form action={mode === "login" ? loginAction : signupAction} className="space-y-3">
        {mode === "signup" && <input name="name" placeholder="Il tuo nome" autoComplete="name" className={field} />}
        <input name="email" type="email" required placeholder="la-tua@email.it" autoComplete="email" className={field} />
        <input
          name="password"
          type="password"
          required
          minLength={mode === "signup" ? 8 : undefined}
          placeholder="Password"
          autoComplete={mode === "login" ? "current-password" : "new-password"}
          className={field}
        />
        {mode === "signup" && (
          <input name="confirm" type="password" required placeholder="Ripeti la password" autoComplete="new-password" className={field} />
        )}
        {state.error && <p className="text-sm text-red-700">{state.error}</p>}
        {state.info && <p className="rounded-lg bg-amber-100 p-3 text-sm text-amber-900">{state.info}</p>}
        <button disabled={pending} className="w-full rounded-lg bg-amber-700 py-3 font-semibold text-white disabled:opacity-60">
          {pending ? "Un momento…" : mode === "login" ? "Accedi" : "Crea account"}
        </button>
      </form>

      <p className="text-center text-sm text-stone-500">oppure</p>
      <form action={signInWithGoogle}>
        <button className="w-full rounded-lg border border-stone-300 bg-white py-3 font-semibold dark:border-stone-700 dark:bg-stone-900">
          Continua con Google
        </button>
      </form>
    </div>
  );
}
