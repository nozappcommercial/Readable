import { Annuncio, Skeleton } from "@/ui/Varie";

export function ScheletroAnteprima() {
  return (
    <div className="fixed inset-0 z-50 bg-carta lg:flex">
      <Annuncio>Caricamento del libro</Annuncio>
      <div className="flex h-[52dvh] items-center justify-center bg-carta-bassa lg:h-full lg:flex-1" style={{ perspective: 600 }}>
        <Skeleton className="h-[220px] w-[146px] rounded-[3px_8px_8px_3px]" style={{ transform: "rotateY(24deg)" }} />
      </div>
      <div className="flex flex-col gap-3 p-5 lg:w-[480px] lg:justify-center lg:p-10">
        <Skeleton className="h-8 w-3/4" />
        <Skeleton className="h-5 w-1/2" />
        <Skeleton className="h-4 w-2/3" />
        <Skeleton className="mt-4 h-24 w-full rounded-m" />
        <Skeleton className="h-12 w-full rounded-m" />
      </div>
    </div>
  );
}
