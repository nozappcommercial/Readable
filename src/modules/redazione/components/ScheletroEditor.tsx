import { Annuncio, Skeleton } from "@/ui/Varie";

export function ScheletroEditor() {
  return (
    <div className="flex flex-wrap gap-8">
      <Annuncio>Caricamento dell&apos;editor</Annuncio>
      <div className="min-w-0 flex-[999_1_560px] space-y-4">
        <Skeleton className="h-14 w-3/4" />
        <Skeleton className="h-20 w-full rounded-m" />
        <Skeleton className="h-12 w-full rounded-m" />
        <Skeleton className="h-80 w-full rounded-m" />
      </div>
      <div className="flex-[1_1_300px] space-y-4">
        <Skeleton className="h-40 rounded-lg" />
        <Skeleton className="h-56 rounded-lg" />
      </div>
    </div>
  );
}
