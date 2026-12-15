/**
 * Temi «Luna»: due valori indipendenti.
 * - `tema`: argento | raccolto | eclissi (predefinito raccolto, che in Luna chiara è il vecchio «Carta & Ambra»);
 * - `luna`: chiara | scura | sistema (predefinito sistema, che segue `prefers-color-scheme`).
 * Vanno su `<html data-tema="…" data-luna="chiara|scura">`: `sistema` si risolve dal media query.
 * Si salvano nel cookie `readable-tema` (un anno, SameSite=Lax) e, per chi ha fatto l'accesso, su `profiles`.
 */

export const TEMI = ["argento", "raccolto", "eclissi"] as const;
export const LUNE = ["chiara", "scura", "sistema"] as const;

export type Tema = (typeof TEMI)[number];
export type Luna = (typeof LUNE)[number];
export type LunaEffettiva = Exclude<Luna, "sistema">;
export type Preferenze = { tema: Tema; luna: Luna };

export const PREDEFINITE: Preferenze = { tema: "raccolto", luna: "sistema" };
export const COOKIE_TEMA = "readable-tema";
const UN_ANNO = 60 * 60 * 24 * 365;

export const NOMI_TEMA: Record<Tema, string> = { argento: "Argento", raccolto: "Raccolto", eclissi: "Eclissi" };
export const DESCRIZIONI_TEMA: Record<Tema, string> = {
  argento: "Luna d'inverno: grigi freddi e blu notte, titoli in Cormorant.",
  raccolto: "Luna del raccolto: carta calda e ambra, titoli in Newsreader.",
  eclissi: "Luna nera: carta e inchiostro, accento rosso, titoli in Bodoni.",
};

export const eTema = (v: unknown): v is Tema => TEMI.includes(v as Tema);
export const eLuna = (v: unknown): v is Luna => LUNE.includes(v as Luna);

/** Normalizza un valore qualunque (cookie, riga del database) in preferenze valide. */
export function normalizza(v: Partial<Record<"tema" | "luna", unknown>> | null | undefined): Preferenze {
  return { tema: eTema(v?.tema) ? v.tema : PREDEFINITE.tema, luna: eLuna(v?.luna) ? v.luna : PREDEFINITE.luna };
}

/** Legge le preferenze da una stringa `document.cookie` (o dal valore del solo cookie). `null` se il cookie non c'è o non è valido. */
export function leggiCookie(cookie: string | undefined | null): Preferenze | null {
  if (!cookie) return null;
  const grezzo = cookie.includes("=") ? cookie.split(/;\s*/).find((c) => c.startsWith(`${COOKIE_TEMA}=`))?.slice(COOKIE_TEMA.length + 1) : cookie;
  if (!grezzo) return null;
  try {
    const v = JSON.parse(decodeURIComponent(grezzo));
    return eTema(v?.tema) && eLuna(v?.luna) ? { tema: v.tema, luna: v.luna } : null;
  } catch {
    return null;
  }
}

/** Stringa da assegnare a `document.cookie`. */
export function cookieTema(p: Preferenze) {
  return `${COOKIE_TEMA}=${encodeURIComponent(JSON.stringify(p))}; Path=/; Max-Age=${UN_ANNO}; SameSite=Lax`;
}

/** Risolve `sistema` in chiara o scura. */
export function risolviLuna(luna: Luna, sistemaScuro: boolean): LunaEffettiva {
  return luna === "sistema" ? (sistemaScuro ? "scura" : "chiara") : luna;
}

/**
 * Script inline, bloccante, in testa al `<head>`: imposta `data-tema` e `data-luna` prima del primo paint,
 * così non c'è mai il lampo del tema sbagliato. Legge il cookie; se manca, recupera la vecchia scelta
 * (`localStorage` readable.tema: chiaro | scuro | sistema).
 */
export const SCRIPT_TEMA = `(function(){try{var d=document.documentElement,t='raccolto',l='sistema',m=document.cookie.match(/(?:^|; )${COOKIE_TEMA}=([^;]*)/);if(m){var v=JSON.parse(decodeURIComponent(m[1]));if(/^(argento|raccolto|eclissi)$/.test(v.tema))t=v.tema;if(/^(chiara|scura|sistema)$/.test(v.luna))l=v.luna;}else{var o=localStorage.getItem('readable.tema');if(o==='chiaro')l='chiara';else if(o==='scuro')l='scura';}d.setAttribute('data-tema',t);d.setAttribute('data-luna',l==='sistema'?(matchMedia('(prefers-color-scheme: dark)').matches?'scura':'chiara'):l);}catch(e){}})();`;
