"use client";

import Link from "next/link";
import { catchError, type ErrorInfo } from "next/error";
import { Button, classiBottone } from "./Button";
import { ErrorState } from "./Varie";

type Props = { titolo: string; testo?: string; ritorno?: { href: string; etichetta: string }; children?: React.ReactNode };

function Fallback({ titolo, testo, ritorno }: Props, { retry }: ErrorInfo) {
  return (
    <ErrorState
      titolo={titolo}
      testo={testo}
      azioni={
        <>
          <Button onClick={() => retry()}>Riprova</Button>
          {ritorno && (
            <Link href={ritorno.href} className={classiBottone("secondario")}>
              {ritorno.etichetta}
            </Link>
          )}
        </>
      }
    />
  );
}

/** Confine d'errore con «Riprova»: avvolge una sezione che carica dati. */
export const ConfineErrore = catchError(Fallback);
