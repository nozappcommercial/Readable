"use client";

import { useRef, useState, useTransition } from "react";
import { Button } from "@/ui/Button";
import { TextArea } from "@/ui/Campi";
import { aggiungiCommento } from "../actions";
import { MAX_COMMENTO } from "../types";

/** Modulo del commento: testo libero (niente HTML), contatore vicino al limite, errore sotto il campo. */
export function FormCommento({ postId }: { postId: string }) {
  const [testo, setTesto] = useState("");
  const [errore, setErrore] = useState<string | null>(null);
  const [annuncio, setAnnuncio] = useState("");
  const [pending, start] = useTransition();
  const campo = useRef<HTMLTextAreaElement>(null);
  const restanti = MAX_COMMENTO - testo.length;

  function invia(e: React.FormEvent) {
    e.preventDefault();
    setAnnuncio("");
    if (!testo.trim()) {
      setErrore("Scrivi qualcosa prima di pubblicare.");
      campo.current?.focus();
      return;
    }
    start(async () => {
      const r = await aggiungiCommento(postId, testo);
      if (!r.ok) {
        setErrore(r.errore);
        campo.current?.focus();
        return;
      }
      setTesto("");
      setErrore(null);
      setAnnuncio("Commento pubblicato.");
    });
  }

  return (
    <form onSubmit={invia} noValidate>
      <TextArea
        ref={campo}
        etichetta="Scrivi un commento"
        value={testo}
        onChange={(e) => {
          setTesto(e.target.value);
          if (errore) setErrore(null);
        }}
        maxLength={MAX_COMMENTO}
        rows={4}
        placeholder="Cosa ne pensi?"
        errore={errore}
        aiuto={restanti <= 200 ? `Ancora ${restanti} caratteri.` : "Si vede il nome del tuo profilo. Niente link cliccabili né formattazione."}
        disabled={pending}
      />
      <div className="mt-3 flex justify-end">
        <Button type="submit" loading={pending}>
          Pubblica
        </Button>
      </div>
      <p role="status" className="sr-only">
        {annuncio}
      </p>
    </form>
  );
}
