"use client";

/** Animazioni dello scaffale con anime.js: si scaricano solo quando servono (scelta del posto, arrivo in libreria). */
let modulo: Promise<typeof import("./scaffale")> | null = null;
export function caricaScaffale() {
  modulo ??= import("./scaffale").catch((e) => {
    modulo = null;
    throw e;
  });
  return modulo;
}

export const movimentoRidotto = () => typeof matchMedia === "function" && matchMedia("(prefers-reduced-motion: reduce)").matches;

/** Elemento che occupa il posto nella fila: il dorso, o il suo involucro (inclinato, pila). */
export function postoNellaFila(el: HTMLElement) {
  const padre = el.parentElement;
  return padre?.classList.contains("disposizione") ? padre : el;
}

/**
 * Stato di partenza dell'arrivo in libreria, prima del primo frame e senza aspettare anime.js:
 * il posto è chiuso e il libro è sopra, invisibile. `annullaArrivo` lo rimette com'è se anime.js non arriva.
 */
export function preparaArrivo(el: HTMLElement) {
  const p = postoNellaFila(el);
  Object.assign(p.style, { maxWidth: "0px", overflow: "hidden", opacity: "0", transform: "translateY(-48px)" });
}

export function annullaArrivo(el: HTMLElement) {
  const p = postoNellaFila(el);
  Object.assign(p.style, { maxWidth: "", overflow: "", opacity: "", transform: "" });
}
