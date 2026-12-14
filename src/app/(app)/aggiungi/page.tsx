import { Suspense } from "react";
import type { Metadata } from "next";
import { AggiungiLibro } from "@/modules/aggiungi/components/AggiungiLibro";

export const metadata: Metadata = { title: "Aggiungi un libro" };

export default function AggiungiPage() {
  return (
    <Suspense>
      <AggiungiLibro />
    </Suspense>
  );
}
