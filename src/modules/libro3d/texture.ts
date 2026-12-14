"use client";

import { coppiaLeggibile, tintaLibro } from "@/lib/colori";
import { cognome } from "@/lib/formato";

/** Famiglie dei font esposte da next/font come variabili CSS. */
export function famiglie() {
  const css = getComputedStyle(document.documentElement);
  return {
    serif: css.getPropertyValue("--font-newsreader").trim() || "Georgia, serif",
    sans: css.getPropertyValue("--font-instrument").trim() || "system-ui, sans-serif",
  };
}

/** Prima di disegnare si attende che i due font siano pronti. */
export async function fontPronti() {
  const f = famiglie();
  await Promise.all([document.fonts.load(`600 64px ${f.serif}`), document.fonts.load(`400 34px ${f.serif}`), document.fonts.load(`600 30px ${f.sans}`)]).catch(() => {});
  return f;
}

export type DatiTesto = { id: string; title: string; authors: string[]; description?: string | null };

/** Colore di dorso e retro: dominante della copertina, altrimenti tinta-N, con testo ≥ 4,5:1. */
export function coloriLibro(id: string, dominante: string | null) {
  return dominante ? coppiaLeggibile(dominante) : { fondo: tintaLibro(id).fondo, testo: tintaLibro(id).testo };
}

function tagliaRiga(ctx: CanvasRenderingContext2D, testo: string, max: number) {
  if (ctx.measureText(testo).width <= max) return testo;
  let s = testo;
  while (s.length > 1 && ctx.measureText(`${s}…`).width > max) s = s.slice(0, -1);
  return `${s.trimEnd()}…`;
}

function aCapo(ctx: CanvasRenderingContext2D, testo: string, max: number, righeMax: number) {
  const parole = testo.split(/\s+/).filter(Boolean);
  const righe: string[] = [];
  let riga = "";
  for (let i = 0; i < parole.length; i++) {
    const prova = riga ? `${riga} ${parole[i]}` : parole[i];
    if (ctx.measureText(prova).width > max && riga) {
      righe.push(riga);
      riga = parole[i];
      if (righe.length === righeMax) {
        righe[righeMax - 1] = tagliaRiga(ctx, `${righe[righeMax - 1]} ${parole.slice(i).join(" ")}`, max);
        return righe;
      }
    } else riga = prova;
  }
  if (riga) righe.push(riga);
  return righe;
}

/**
 * Dorso: canvas alto 1024, largo round(1024 × d / h) (min 48). Banda di luce a destra (18 %, bianco 12 %),
 * ombra a sinistra (nero 25 %). Titolo ruotato −90° (dal basso verso l'alto) e cognome in fondo.
 */
export function generaDorso(libro: DatiTesto, colori: { fondo: string; testo: string }, d: number, h: number, f = famiglie()) {
  const H = 1024;
  const W = Math.max(48, Math.round((1024 * d) / h));
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = colori.fondo;
  ctx.fillRect(0, 0, W, H);
  const luce = ctx.createLinearGradient(W * 0.82, 0, W, 0);
  luce.addColorStop(0, "rgba(255,255,255,0)");
  luce.addColorStop(0.5, "rgba(255,255,255,.12)");
  luce.addColorStop(1, "rgba(255,255,255,0)");
  ctx.fillStyle = luce;
  ctx.fillRect(W * 0.82, 0, W * 0.18, H);
  const ombra = ctx.createLinearGradient(0, 0, W * 0.25, 0);
  ombra.addColorStop(0, "rgba(0,0,0,.25)");
  ombra.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = ombra;
  ctx.fillRect(0, 0, W * 0.25, H);

  const dimTitolo = Math.min(W * 0.5, 64);
  ctx.save();
  ctx.translate(W / 2, H);
  ctx.rotate(-Math.PI / 2);
  ctx.fillStyle = colori.testo;
  ctx.textBaseline = "middle";
  ctx.font = `600 ${dimTitolo}px ${f.serif}`;
  ctx.fillText(tagliaRiga(ctx, libro.title, H * 0.7), H * 0.06, 0);
  const dimAutore = dimTitolo * 0.55;
  ctx.font = `600 ${dimAutore}px ${f.sans}`;
  ctx.letterSpacing = `${dimAutore * 0.08}px`;
  ctx.textAlign = "right";
  ctx.fillText(cognome(libro.authors[0]).toUpperCase(), H * 0.95, 0);
  ctx.restore();
  return c;
}

/** Retro: 1024 × 1536, margini 12 %/14 %, titolo, trama (max 18 righe), autore in maiuscoletto. */
export function generaRetro(libro: DatiTesto, colori: { fondo: string; testo: string }, f = famiglie()) {
  const W = 1024, H = 1536;
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = colori.fondo;
  ctx.fillRect(0, 0, W, H);
  const mx = W * 0.12, my = H * 0.14, largo = W - mx * 2;
  ctx.fillStyle = colori.testo;
  ctx.textBaseline = "top";

  const autore = (libro.authors[0] ?? "").toUpperCase();
  if (!libro.description) {
    ctx.textAlign = "center";
    ctx.font = `600 72px ${f.serif}`;
    const righe = aCapo(ctx, libro.title, largo, 4);
    const y0 = H / 2 - (righe.length * 86) / 2 - 30;
    righe.forEach((r, i) => ctx.fillText(r, W / 2, y0 + i * 86));
    ctx.font = `600 30px ${f.sans}`;
    ctx.letterSpacing = "2.4px";
    ctx.fillText(autore, W / 2, y0 + righe.length * 86 + 40);
    return c;
  }

  ctx.font = `600 72px ${f.serif}`;
  const titolo = aCapo(ctx, libro.title, largo, 3);
  titolo.forEach((r, i) => ctx.fillText(r, mx, my + i * 84));
  let y = my + titolo.length * 84 + 48;
  ctx.globalAlpha = 0.9;
  ctx.font = `400 34px ${f.serif}`;
  const disponibili = Math.min(18, Math.floor((H - my - 90 - y) / 49));
  aCapo(ctx, libro.description.replace(/\s+/g, " "), largo, disponibili).forEach((r) => {
    ctx.fillText(r, mx, y);
    y += 49;
  });
  ctx.globalAlpha = 1;
  ctx.font = `600 30px ${f.sans}`;
  ctx.letterSpacing = "2.4px";
  ctx.fillText(autore, mx, H - my);
  return c;
}

/** Copertina a tinta unita disegnata su canvas (come PlainCover). */
export function generaFrontePiatto(libro: DatiTesto, f = famiglie()) {
  const W = 1024, H = 1536;
  const t = tintaLibro(libro.id);
  const c = document.createElement("canvas");
  c.width = W;
  c.height = H;
  const ctx = c.getContext("2d")!;
  ctx.fillStyle = t.fondo;
  ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = t.testo;
  ctx.textBaseline = "top";
  const pl = W * 0.16, pt = W * 0.14, pr = W * 0.1, pb = W * 0.12;
  const dim = W * 0.14;
  ctx.font = `600 ${dim}px ${f.serif}`;
  const righe = aCapo(ctx, libro.title, W - pl - pr, 5);
  righe.forEach((r, i) => ctx.fillText(r, pl, pt + i * dim * 1.08));
  const yFiletto = pt + righe.length * dim * 1.08 + W * 0.07;
  ctx.globalAlpha = 0.8;
  ctx.fillRect(pl, yFiletto, W * 0.28, 4);
  ctx.globalAlpha = 1;
  const dimA = W * 0.075;
  ctx.font = `600 ${dimA}px ${f.sans}`;
  ctx.letterSpacing = `${dimA * 0.08}px`;
  ctx.textBaseline = "bottom";
  ctx.fillText((libro.authors[0] ?? "").toUpperCase(), pl, H - pb);
  // Cerniera
  const g = ctx.createLinearGradient(W * 0.04, 0, W * 0.06, 0);
  g.addColorStop(0, "rgba(0,0,0,.2)");
  g.addColorStop(1, "rgba(0,0,0,0)");
  ctx.fillStyle = g;
  ctx.fillRect(W * 0.04, 0, W * 0.02, H);
  return c;
}

/** Righe delle pagine ogni 2 px (#f6eedf / #e3d6bf). */
export function generaPagine(verticali: boolean) {
  const c = document.createElement("canvas");
  c.width = verticali ? 256 : 8;
  c.height = verticali ? 8 : 256;
  const ctx = c.getContext("2d")!;
  for (let i = 0; i < 256; i += 2) {
    ctx.fillStyle = (i / 2) % 2 ? "#e3d6bf" : "#f6eedf";
    if (verticali) ctx.fillRect(i, 0, 2, 8);
    else ctx.fillRect(0, i, 8, 2);
  }
  return c;
}

/** Ridimensiona l'immagine della copertina a max 1024 px di altezza. */
export function ridimensiona(img: HTMLImageElement) {
  const scala = Math.min(1, 1024 / img.naturalHeight);
  const c = document.createElement("canvas");
  c.width = Math.round(img.naturalWidth * scala);
  c.height = Math.round(img.naturalHeight * scala);
  c.getContext("2d")!.drawImage(img, 0, 0, c.width, c.height);
  return c;
}
