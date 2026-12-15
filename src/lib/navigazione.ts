/**
 * Regole comuni della navigazione del lettore, usate da `BarraNav` (mobile) e `NavDesktop` (≥ 768 px).
 */

/** Sezioni con una voce nella navigazione, nell'ordine (il «+» sta tra la seconda e la terza). */
export const SEZIONI_NAV = ["/libreria", "/statistiche", "/consigli", "/blog"] as const;

/** Voce attiva dal primo segmento del percorso; il dettaglio libro (`/libro/…`) appartiene a Libreria. */
export function voceAttiva(path: string, href: string) {
  return path === href || path.startsWith(`${href}/`) || (href === "/libreria" && path.startsWith("/libro/"));
}

/** Pagine del lettore con la navigazione: le sezioni dell'app e il Blog (non landing, accesso, onboarding, redazione). */
const PAGINE_LETTORE = ["/libreria", "/libro", "/statistiche", "/consigli", "/blog", "/profilo", "/aggiungi"];
export const conNavigazione = (path: string) => PAGINE_LETTORE.some((s) => path === s || path.startsWith(`${s}/`));

/** Schermate a tutto schermo senza navigazione: il flusso di aggiunta (anteprima 3D e posizionamento compresi). Riordina la nasconde da sé (`html[data-riordina]`). */
export const schermoIntero = (path: string) => path === "/aggiungi" || path.startsWith("/aggiungi/");

/** Sotto 768 px l'avatar del profilo sta in alto a destra solo nelle sezioni principali (nelle pagine di dettaglio l'angolo è delle loro azioni). */
export const sezionePrincipale = (path: string) => path === "/aggiungi" || (SEZIONI_NAV as readonly string[]).includes(path);

/** Redazione: l'editor è a tutto schermo, senza navigazione. */
export const editorRedazione = (path: string) => path === "/redazione/nuovo" || /^\/redazione\/[^/]+$/.test(path);
