import { Annuncio, Skeleton } from "@/ui/Varie";
import { Asse } from "@/ui/Scaffale";

const ALTEZZE = [164, 178, 146, 188, 168, 156, 182, 140, 176, 162];

/** Scheletro: titolo, chip, card e due scaffali con dorsi di altezze diverse. */
export function ScheletroLibreria() {
  return (
    <div>
      <Annuncio>Caricamento della libreria</Annuncio>
      <Skeleton className="h-8 w-56" />
      <Skeleton className="mt-2 h-4 w-40" />
      <div className="mt-5 flex gap-2">
        {[72, 112, 100, 68].map((w, i) => (
          <Skeleton key={i} className="h-11 rounded-pulsante" style={{ width: w }} />
        ))}
      </div>
      <Skeleton className="mt-5 h-28 w-full rounded-lg lg:hidden" />
      {[0, 1].map((s) => (
        <div key={s} className="mt-10">
          <Skeleton className="mb-3 h-6 w-40" />
          <div className="flex min-h-[232px] items-end gap-[3px] rounded-t-m bg-parete px-4 pt-5">
            {ALTEZZE.map((h, i) => (
              <Skeleton key={i} className="rounded-b-none rounded-t-[2px]" style={{ height: h - s * 8, width: 24 + ((i * 7) % 18) }} />
            ))}
          </div>
          <Asse />
        </div>
      ))}
    </div>
  );
}
