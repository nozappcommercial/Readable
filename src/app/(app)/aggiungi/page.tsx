import type { Metadata } from "next";
import { PageHeader } from "@/core/components/PageHeader";
import { AddBookForm } from "@/modules/books/components/AddBookForm";

export const metadata: Metadata = { title: "Aggiungi un libro" };

export default function AddPage() {
  return (
    <>
      <PageHeader title="Aggiungi un libro" subtitle="Scansiona il codice a barre o scrivi l'ISBN." />
      <AddBookForm />
    </>
  );
}
