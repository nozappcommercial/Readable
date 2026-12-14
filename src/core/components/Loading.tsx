export function Loading({ label = "Caricamento…" }: { label?: string }) {
  return <p className="animate-pulse text-stone-500">{label}</p>;
}
