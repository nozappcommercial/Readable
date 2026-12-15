"use client";

/** anime.js serve solo al menu del profilo: si scarica al primo passaggio o tocco sull'avatar, non con la pagina. */
let modulo: Promise<typeof import("./goccia")> | null = null;
export function caricaGoccia() {
  modulo ??= import("./goccia").catch((e) => {
    modulo = null;
    throw e;
  });
  return modulo;
}
