// Confronta le fonti di dati sui libri per una lista di ISBN.
// Uso: node scripts/test-isbn.mjs 9791221219999 978-8834743027 ...
// Facoltativo: GOOGLE_BOOKS_API_KEY=... per evitare i limiti della quota gratuita condivisa.

const key = process.env.GOOGLE_BOOKS_API_KEY;
const isbns = process.argv.slice(2).map((s) => s.replace(/[^0-9Xx]/g, ""));
if (!isbns.length) {
  console.log("Uso: node scripts/test-isbn.mjs ISBN [ISBN...]");
  process.exit(1);
}

async function json(url) {
  const res = await fetch(url);
  if (!res.ok) throw new Error(`HTTP ${res.status}`);
  return res.json();
}

// Legge larghezza e altezza da un JPEG o PNG senza librerie.
function imageSize(buf) {
  if (buf[0] === 0x89 && buf[1] === 0x50) return `${buf.readUInt32BE(16)}x${buf.readUInt32BE(20)}`;
  let i = 2;
  while (i < buf.length) {
    if (buf[i] !== 0xff) return "?";
    const marker = buf[i + 1];
    const len = buf.readUInt16BE(i + 2);
    if (marker >= 0xc0 && marker <= 0xc3) return `${buf.readUInt16BE(i + 7)}x${buf.readUInt16BE(i + 5)}`;
    i += 2 + len;
  }
  return "?";
}

// Salva le copertine in scripts/out/ per poterle guardare.
import { mkdirSync, writeFileSync } from "node:fs";
mkdirSync(new URL("./out/", import.meta.url), { recursive: true });

async function coverSize(url, file) {
  const res = await fetch(url.replace("http://", "https://"));
  if (!res.ok) return `HTTP ${res.status}`;
  const buf = Buffer.from(await res.arrayBuffer());
  if (file) writeFileSync(new URL(`./out/${file}`, import.meta.url), buf);
  return imageSize(buf);
}

async function variants(thumb, isbn) {
  const base = thumb.replace(/&zoom=\d/, "").replace(/&edge=curl/, "");
  const tries = { zoom0: `${base}&zoom=0`, zoom2: `${base}&zoom=2`, zoom3: `${base}&zoom=3`, w300: `${base}&fife=w300`, w400: `${base}&fife=w400`, w600: `${base}&fife=w600`, w800: `${base}&fife=w800` };
  const out = {};
  for (const [name, url] of Object.entries(tries)) out[name] = await coverSize(url, `${isbn}-${name}.jpg`);
  return out;
}

async function google(isbn) {
  const q = await json(`https://www.googleapis.com/books/v1/volumes?q=isbn:${isbn}${key ? `&key=${key}` : ""}`);
  const item = q.items?.[0];
  if (!item) return { trovato: false };
  // La scheda completa ha immagini più grandi e, a volte, le dimensioni.
  const full = await json(`https://www.googleapis.com/books/v1/volumes/${item.id}${key ? `?key=${key}` : ""}`).catch(() => item);
  const v = full.volumeInfo ?? item.volumeInfo;
  const images = Object.keys(v.imageLinks ?? {});
  return {
    trovato: true,
    titolo: v.title,
    copertina: images.length ? images.at(-1) : "no",
    // Proviamo a chiedere a Google una versione più grande della copertina.
    pixel_standard: v.imageLinks ? await coverSize(v.imageLinks[images.at(-1)], `${isbn}-piccola.jpg`) : "no",
    // Varianti più grandi: se Google non ha l'originale restituisce il segnaposto "image not available".
    varianti: v.imageLinks ? await variants(v.imageLinks[images.at(-1)], isbn) : "no",
    pagine: v.pageCount ?? "no",
    dimensioni: v.dimensions ? Object.values(v.dimensions).join(" × ") : "no",
    trama: v.description ? "sì" : "no",
  };
}

async function openLibrary(isbn) {
  const data = await json(`https://openlibrary.org/api/books?bibkeys=ISBN:${isbn}&format=json&jscmd=data`);
  const b = data[`ISBN:${isbn}`];
  const cover = await fetch(`https://covers.openlibrary.org/b/isbn/${isbn}-L.jpg?default=false`, { method: "HEAD" });
  if (!b) return { trovato: false, copertina: cover.ok ? "L" : "no" };
  return {
    trovato: true,
    titolo: b.title,
    copertina: cover.ok ? "L" : b.cover ? "piccola" : "no",
    pagine: b.number_of_pages ?? "no",
    dimensioni: "no",
    trama: "no",
  };
}

for (const isbn of isbns) {
  console.log(`\n=== ${isbn} ===`);
  for (const [name, fn] of [["Google Books", google], ["Open Library", openLibrary]]) {
    try {
      console.log(name.padEnd(13), JSON.stringify(await fn(isbn)));
    } catch (e) {
      console.log(name.padEnd(13), "errore:", e.message);
    }
  }
}
