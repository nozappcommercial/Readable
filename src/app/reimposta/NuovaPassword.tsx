"use client";

import { useState, useTransition } from "react";
import { Button } from "@/ui/Button";
import { PasswordField } from "@/ui/Campi";
import { Marchio } from "@/ui/Marchio";
import { nuovaPassword } from "@/modules/auth/actions";

/** Dopo il link di reimpostazione: scegli una nuova password. */
export function NuovaPassword() {
  const [p, setP] = useState("");
  const [errore, setErrore] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        if (p.length < 8) return setErrore("Almeno 8 caratteri.");
        start(async () => {
          const r = await nuovaPassword(p);
          if (r && !r.ok) setErrore("Non riusciamo a salvare. Il link potrebbe essere scaduto: richiedine un altro.");
        });
      }}
      className="flex flex-col gap-5"
    >
      <Marchio />
      <h1 className="font-serif text-h1 font-semibold">Scegli una nuova password</h1>
      <PasswordField etichetta="Nuova password" autoComplete="new-password" value={p} onChange={(e) => setP(e.target.value)} errore={errore} />
      <Button type="submit" largo loading={pending}>Salva la password</Button>
    </form>
  );
}
