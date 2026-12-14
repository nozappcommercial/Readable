"use client";

import { useEffect, useState } from "react";
import { coppiaLeggibile, oklchToRgb, rgbToHex, rgbToOklch, tintaLibro } from "@/lib/colori";

/**
 * Colore dominante della copertina: canvas 24×36, media dei pixel senza i quasi bianchi
 * (L > 0,92) e i quasi neri (L < 0,06), croma limitata a 0,16 in OKLCH.
 * Le immagini passano da /api/copertina per il CORS. Cache in memoria e in localStorage.
 */
const memoria = new Map<string, string | null>();
const CHIAVE = "readable.colori";

function leggiCache(): Record<string, string> {
  try {
    return JSON.parse(localStorage.getItem(CHIAVE) ?? "{}");
  } catch {
    return {};
  }
}

function scriviCache(id: string, colore: string) {
  try {
    const c = leggiCache();
    c[id] = colore;
    const chiavi = Object.keys(c);
    if (chiavi.length > 600) delete c[chiavi[0]];
    localStorage.setItem(CHIAVE, JSON.stringify(c));
  } catch {}
}

export const urlProxy = (url: string) => `/api/copertina?url=${encodeURIComponent(url)}`;

export async function calcolaDominante(url: string): Promise<string | null> {
  const img = new Image();
  img.crossOrigin = "anonymous";
  img.decoding = "async";
  img.src = urlProxy(url);
  await img.decode();
  const canvas = document.createElement("canvas");
  canvas.width = 24;
  canvas.height = 36;
  const ctx = canvas.getContext("2d", { willReadFrequently: true });
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, 24, 36);
  const { data } = ctx.getImageData(0, 0, 24, 36);
  let l = 0, a = 0, b = 0, n = 0;
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] < 200) continue;
    const lch = rgbToOklch([data[i], data[i + 1], data[i + 2]]);
    if (lch.l > 0.92 || lch.l < 0.06) continue;
    l += lch.l;
    a += lch.c * Math.cos(lch.h);
    b += lch.c * Math.sin(lch.h);
    n++;
  }
  if (n < 20) return null;
  const media = { l: l / n, c: Math.min(0.16, Math.hypot(a / n, b / n)), h: Math.atan2(b / n, a / n) };
  return rgbToHex(oklchToRgb(media));
}

export function dominanteInCache(id: string): string | null | undefined {
  if (memoria.has(id)) return memoria.get(id);
  if (typeof window === "undefined") return undefined;
  const c = leggiCache()[id];
  if (c) memoria.set(id, c);
  return c;
}

const inCorso = new Map<string, Promise<string | null>>();

export function ottieniDominante(id: string, url: string | null) {
  const cache = dominanteInCache(id);
  if (cache !== undefined) return Promise.resolve(cache);
  if (!url) return Promise.resolve(null);
  let p = inCorso.get(id);
  if (!p) {
    p = calcolaDominante(url)
      .catch(() => null)
      .then((c) => {
        memoria.set(id, c);
        if (c) scriviCache(id, c);
        return c;
      });
    inCorso.set(id, p);
  }
  return p;
}

/** Fondo e testo del libro: dominante della copertina, altrimenti tinta fissa. */
export function useColoreLibro(id: string, url: string | null) {
  const tinta = tintaLibro(id);
  const [colore, setColore] = useState<{ fondo: string; testo: string }>({ fondo: tinta.fondo, testo: tinta.testo });
  useEffect(() => {
    let vivo = true;
    ottieniDominante(id, url).then((c) => {
      if (vivo && c) setColore(coppiaLeggibile(c));
    });
    return () => {
      vivo = false;
    };
  }, [id, url]);
  return colore;
}
