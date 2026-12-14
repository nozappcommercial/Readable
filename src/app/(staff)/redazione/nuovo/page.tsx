import { Suspense } from "react";
import type { Metadata } from "next";
import { richiediRuolo } from "@/core/auth";
import { EditorArticolo } from "@/modules/redazione/components/EditorArticolo";
import { ScheletroEditor } from "@/modules/redazione/components/ScheletroEditor";

export const metadata: Metadata = { title: "Nuovo articolo" };

async function Contenuto() {
  const profilo = await richiediRuolo("editor", "admin");
  return <EditorArticolo articolo={null} libriIniziali={[]} autoreId={profilo.id} nota={null} />;
}

export default function NuovoPage() {
  return (
    <Suspense fallback={<ScheletroEditor />}>
      <Contenuto />
    </Suspense>
  );
}
