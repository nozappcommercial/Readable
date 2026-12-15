"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { useToast } from "@/ui/Toast";

/**
 * Il libro è già in libreria: mostra il toast e porta al dettaglio.
 * Sta nel client perché un Server Component non può scrivere il cookie del toast «flash».
 */
export function GiaInLibreria({ id, scaffale }: { id: string; scaffale: string }) {
  const router = useRouter();
  const mostra = useToast();
  const fatto = useRef(false);
  useEffect(() => {
    if (fatto.current) return;
    fatto.current = true;
    mostra({ testo: `È già nella tua libreria, su "${scaffale}".` });
    router.replace(`/libro/${id}`);
  }, [id, scaffale, mostra, router]);
  return null;
}
