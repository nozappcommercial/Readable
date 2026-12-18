"use client";

import { useSyncExternalStore } from "react";
import { dataBreve, fa } from "@/lib/formato";

const nessuno = () => () => {};

/** «3 ore fa» nel browser (ora e fuso di chi legge); dal server arriva la data, così l'idratazione combacia. */
export function TempoCommento({ iso }: { iso: string }) {
  const testo = useSyncExternalStore(
    nessuno,
    () => fa(iso),
    () => dataBreve(iso),
  );
  return (
    <time dateTime={iso} title={new Date(iso).toLocaleString("it-IT")} className="text-inchiostro-3" suppressHydrationWarning>
      {testo}
    </time>
  );
}
