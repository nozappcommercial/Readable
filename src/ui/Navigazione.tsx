import { IconaBlog, IconaConsigli, IconaLibreria, IconaStatistiche } from "./icone";

/** Voci della navigazione del lettore (mobile e desktop), con nome breve e icona; la logica è in `@/lib/navigazione`. */
export const VOCI = [
  { href: "/libreria", etichetta: "Libreria", icona: IconaLibreria },
  { href: "/statistiche", etichetta: "Statistiche", icona: IconaStatistiche },
  { href: "/consigli", etichetta: "Consigli", icona: IconaConsigli },
  { href: "/blog", etichetta: "Blog", icona: IconaBlog },
] as const;
