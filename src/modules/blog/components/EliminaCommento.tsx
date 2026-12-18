"use client";

import { useState, useTransition } from "react";
import { Button } from "@/ui/Button";
import { useToast } from "@/ui/Toast";
import { eliminaCommento } from "../actions";

/** «Elimina» con conferma sul posto (niente finestre): il commento sparisce solo dopo «Sì, elimina». */
export function EliminaCommento({ id }: { id: string }) {
  const [conferma, setConferma] = useState(false);
  const [pending, start] = useTransition();
  const toast = useToast();

  if (!conferma) {
    return (
      <Button variante="testo" piccolo className="-ml-3 mt-1" onClick={() => setConferma(true)}>
        Elimina
      </Button>
    );
  }
  return (
    <div role="group" aria-label="Conferma eliminazione" className="mt-2 flex flex-wrap items-center gap-2">
      <span className="text-piccolo text-inchiostro-2">Eliminare il commento?</span>
      <Button
        variante="pericolo"
        piccolo
        loading={pending}
        autoFocus
        onClick={() =>
          start(async () => {
            const r = await eliminaCommento(id);
            if (!r.ok) {
              toast({ testo: r.errore, tipo: "errore" });
              setConferma(false);
            }
          })
        }
      >
        Sì, elimina
      </Button>
      <Button variante="testo" piccolo disabled={pending} onClick={() => setConferma(false)}>
        Annulla
      </Button>
    </div>
  );
}
