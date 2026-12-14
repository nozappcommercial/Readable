"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useTransition } from "react";
import { FilterChips } from "@/ui/Chip";

/** Chip dei generi: cambiano ?genere= con router.replace, senza tornare in cima. */
export function FiltriBlog({ generi }: { generi: string[] }) {
  const router = useRouter();
  const params = useSearchParams();
  const [, start] = useTransition();
  const attuale = params.get("genere") ?? "";
  return (
    <FilterChips
      etichetta="Filtra per genere"
      valore={attuale}
      onCambia={(v) =>
        start(() => {
          const p = new URLSearchParams();
          if (v) p.set("genere", v);
          router.replace(`/blog${p.size ? `?${p}` : ""}`, { scroll: false });
        })
      }
      opzioni={[{ valore: "", etichetta: "Tutti" }, ...generi.map((g) => ({ valore: g, etichetta: g }))]}
    />
  );
}
