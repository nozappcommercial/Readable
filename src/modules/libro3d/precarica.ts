"use client";

import { ottieniDominante, urlProxy } from "./coloreDominante";
import { fontPronti } from "./texture";
import { senzaArricciatura } from "@/ui/Copertine";

/**
 * Precaricamento del modello 3D, in due momenti:
 * - quando la pagina è inattiva (`quandoLibero`): il motore 3D (three.js, il pezzo più pesante) e i libri più probabili;
 * - all'intenzione (passaggio del mouse, focus o tocco su un dorso o una scheda): la copertina e il colore di quel libro.
 * Così aprendo il libro la scena è già scaricata, la copertina è nella cache del browser e dorso e retro hanno il colore pronto.
 * Con «Risparmio dati» o connessione 2G il precaricamento in background non parte (l'intenzione sì: è un libro solo).
 */

type LibroDaPrecaricare = { id: string; cover_url: string | null; cover_thumb_url?: string | null };

let scena: Promise<unknown> | null = null;
const fatti = new Set<string>();

/** Scarica (una volta) il pezzo di codice della scena 3D, lo stesso che `BookModel3D` carica con `next/dynamic`. */
export function precaricaScena() {
  scena ??= Promise.all([import("./Scena"), fontPronti()]).catch(() => {
    scena = null;
  });
  return scena;
}

/** Copertina (dal proxy, come la usa la scena) e colore dominante di un libro, una volta per sessione. */
export function precaricaLibro(libro: LibroDaPrecaricare) {
  void precaricaScena();
  if (fatti.has(libro.id)) return;
  fatti.add(libro.id);
  const url = senzaArricciatura(libro.cover_url ?? libro.cover_thumb_url);
  void ottieniDominante(libro.id, url);
  if (!url) return;
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";
  img.src = urlProxy(url);
}

/** Vero se l'utente ha chiesto di risparmiare dati o la connessione è molto lenta. */
export function connessioneLimitata() {
  const c = (navigator as Navigator & { connection?: { saveData?: boolean; effectiveType?: string } }).connection;
  return !!c && (c.saveData === true || /(^|-)2g$/.test(c.effectiveType ?? ""));
}

/** Esegue `f` quando il browser è libero (o dopo 1,5 s dove `requestIdleCallback` non c'è, come in Safari). Restituisce la pulizia. */
export function quandoLibero(f: () => void) {
  if (connessioneLimitata()) return () => {};
  if (typeof window.requestIdleCallback === "function") {
    const id = window.requestIdleCallback(f, { timeout: 3000 });
    return () => window.cancelIdleCallback(id);
  }
  const t = setTimeout(f, 1500);
  return () => clearTimeout(t);
}
