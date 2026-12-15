import "server-only";
import { createHash } from "node:crypto";
import { readFileSync } from "node:fs";
import { join } from "node:path";

const impronte = new Map<string, string>();

/**
 * Indirizzo di un'icona in `public/` con la sua impronta (`/icons/icon-192.png?v=3f2a9c1e`).
 * L'impronta cambia solo se cambia il file: così, quando il logo cambia, il manifest punta a un indirizzo nuovo
 * e Chrome (Android e computer) aggiorna l'icona dell'app installata senza doverla riaggiungere.
 * Su iPhone e iPad l'icona resta quella salvata all'aggiunta alla schermata Home: lì serve riaggiungerla.
 */
export function iconaVersionata(percorso: string) {
  let v = impronte.get(percorso);
  if (!v) {
    try {
      v = createHash("sha256").update(readFileSync(join(process.cwd(), "public", percorso))).digest("hex").slice(0, 8);
    } catch {
      v = "0";
    }
    impronte.set(percorso, v);
  }
  return `${percorso}?v=${v}`;
}
