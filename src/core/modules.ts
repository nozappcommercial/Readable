/**
 * Registro dei moduli dell'app. Per aggiungere una funzione:
 * 1. crea la cartella src/modules/<nome> con componenti, query e tipi;
 * 2. crea la pagina in src/app/(app)/<percorso>;
 * 3. aggiungi qui la voce di menu (enabled: false per nasconderla).
 */
export type AppModule = {
  id: string;
  label: string;
  href: string;
  enabled: boolean;
};

export const APP_MODULES: AppModule[] = [
  { id: "library", label: "La tua libreria", href: "/libreria", enabled: true },
  { id: "books", label: "Aggiungi", href: "/aggiungi", enabled: true },
  { id: "stats", label: "Statistiche", href: "/statistiche", enabled: true },
  { id: "recommendations", label: "Consigli", href: "/consigli", enabled: true },
  { id: "blog", label: "Blog", href: "/blog", enabled: true },
];

export const enabledModules = () => APP_MODULES.filter((m) => m.enabled);
