import type { ReactNode } from "react";

/**
 * Guscio delle pagine del lettore: solo il contenuto, con lo spazio per la navigazione.
 * Mobile: `--alto-mobile` (84)/16/100 + zone sicure (barra in basso). Da 768 px: 72 in alto (sotto il logo) e 112 a sinistra
 * (24 + pillola 64 + 24). La navigazione (`NavDesktop`, `BarraNav`, angolo mobile) sta nel layout radice
 * (`NavigazioneLettore`), così non si smonta tra le sezioni.
 */
export function GuscioApp({ children, larghezza = 1280 }: { children: ReactNode; larghezza?: number }) {
  return (
    <main
      className="mx-auto w-full min-w-0 px-4 pb-[calc(100px+env(safe-area-inset-bottom))] pt-[calc(var(--alto-mobile)+env(safe-area-inset-top))] md:pb-16 md:pl-[112px] md:pr-12 md:pt-[72px]"
      style={{ maxWidth: larghezza + 160 }}
    >
      {children}
    </main>
  );
}
