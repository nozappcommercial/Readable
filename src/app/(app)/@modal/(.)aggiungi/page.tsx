import { Suspense } from "react";
import { AggiungiLibro } from "@/modules/aggiungi/components/AggiungiLibro";

/** Su desktop «Aggiungi» si apre come dialogo sopra la pagina (intercepting route). */
export default function AggiungiModale() {
  return (
    <Suspense>
      <AggiungiLibro inModale />
    </Suspense>
  );
}
