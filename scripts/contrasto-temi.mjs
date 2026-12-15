#!/usr/bin/env node
/**
 * Contrasto dei temi «Luna» (WCAG 2.1): legge i 6 blocchi [data-tema][data-luna] da src/app/globals.css e verifica che
 * - testo (inchiostro, inchiostro-2, inchiostro-3) su fondo (carta) e superficie (carta-alta) stia ad almeno 4,5:1;
 * - accento (ambra) su fondo stia ad almeno 3:1.
 * - BarraNav: icone inattive (inchiostro-2) sullo sfondo della barra (carta-alta all'84 % sopra la pagina) ≥ 3:1,
 *   nel caso peggiore di quello che c'è sotto (carta, parete, legno, tinte dei dorsi); nome attivo (carta) su inchiostro ≥ 4,5:1.
 * Riporta anche, senza farlo fallire, il testo sui pulsanti (su-ambra su ambra) e l'accento usato come testo.
 * Uso: node scripts/contrasto-temi.mjs  (esce con 1 se un controllo obbligatorio non passa)
 */
import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";

const css = readFileSync(fileURLToPath(new URL("../src/app/globals.css", import.meta.url)), "utf8");

function luminanza(hex) {
  const n = hex.replace("#", "");
  const [r, g, b] = [0, 2, 4].map((i) => parseInt(n.slice(i, i + 2), 16) / 255).map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
export function contrasto(a, b) {
  const [l1, l2] = [luminanza(a), luminanza(b)].sort((x, y) => y - x);
  return (l1 + 0.05) / (l2 + 0.05);
}

/** Colore risultante da `a` al `peso` sopra `b` (sRGB, come color-mix). */
function mescola(a, b, peso) {
  const c = (h, i) => parseInt(h.slice(1 + i * 2, 3 + i * 2), 16);
  return "#" + [0, 1, 2].map((i) => Math.round(c(a, i) * peso + c(b, i) * (1 - peso)).toString(16).padStart(2, "0")).join("");
}
const TINTE = [...css.matchAll(/--color-tinta-\d:\s*(#[0-9a-f]{6})/gi)].map((m) => m[1].toLowerCase());

const blocchi = [...css.matchAll(/\[data-tema="(\w+)"\]\[data-luna="(\w+)"\]\s*\{([^}]*)\}/g)].map(([, tema, luna, corpo]) => ({
  tema,
  luna,
  v: Object.fromEntries([...corpo.matchAll(/--([\w-]+):\s*(#[0-9a-f]{6})/gi)].map(([, k, val]) => [k, val.toLowerCase()])),
}));

if (blocchi.length !== 6) {
  console.error(`Attesi 6 blocchi di tema, trovati ${blocchi.length}.`);
  process.exit(1);
}

const obbligatori = [
  ...["inchiostro", "inchiostro-2", "inchiostro-3"].flatMap((t) => [
    [t, "carta", 4.5],
    [t, "carta-alta", 4.5],
  ]),
  ["ambra", "carta", 3],
];
const informativi = [
  ["su-ambra", "ambra", 4.5],
  ["ambra", "carta", 4.5],
  ["ambra", "carta-alta", 4.5],
];

let errori = 0;
for (const { tema, luna, v } of blocchi) {
  console.log(`\n${tema} · luna ${luna}`);
  for (const [primo, fondo, minimo] of obbligatori) {
    const c = contrasto(v[primo], v[fondo]);
    const ok = c >= minimo;
    if (!ok) errori++;
    console.log(`  ${ok ? "ok " : "NO "} ${primo.padEnd(13)} su ${fondo.padEnd(10)} ${c.toFixed(2).padStart(5)}:1 (min ${minimo})`);
  }
  // BarraNav sopra gli scaffali: il fondo della barra è carta-alta all'84 % sopra il colore peggiore che c'è sotto.
  const sotto = [v.carta, v.parete, v.legno, v["legno-scuro"], v["carta-bassa"], ...TINTE];
  const peggiore = Math.min(...sotto.map((x) => contrasto(v["inchiostro-2"], mescola(v["carta-alta"], x, 0.84))));
  const okBarra = peggiore >= 3;
  if (!okBarra) errori++;
  console.log(`  ${okBarra ? "ok " : "NO "} barra: icone  sul fondo   ${peggiore.toFixed(2).padStart(5)}:1 (min 3, caso peggiore)`);
  const nome = contrasto(v.carta, v.inchiostro);
  if (nome < 4.5) errori++;
  console.log(`  ${nome >= 4.5 ? "ok " : "NO "} barra: nome   su inchiostro ${nome.toFixed(2).padStart(5)}:1 (min 4.5)`);
  for (const [primo, fondo, minimo] of informativi) {
    const c = contrasto(v[primo], v[fondo]);
    console.log(`  ${c >= minimo ? "·  " : "!  "} ${primo.padEnd(13)} su ${fondo.padEnd(10)} ${c.toFixed(2).padStart(5)}:1 (testo, ${minimo})`);
  }
}
console.log(errori ? `\n${errori} controlli non passano.` : "\nTutti i controlli obbligatori passano.");
process.exit(errori ? 1 : 0);
