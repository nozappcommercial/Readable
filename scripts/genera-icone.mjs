// Genera le icone PNG e favicon.ico dagli SVG in public/icons.
// Uso: node scripts/genera-icone.mjs
import { copyFile, readFile, writeFile } from "node:fs/promises";
import sharp from "sharp";

const radice = new URL("../", import.meta.url);
const percorso = (p) => new URL(p, radice);

const arrotondata = await readFile(percorso("public/icons/icon.svg"));
const piena = await readFile(percorso("public/icons/icon-maskable.svg"));
// Apple: niente trasparenza e niente raggio (iOS arrotonda da solo), marchio come nell'icona arrotondata.
const apple = Buffer.from(arrotondata.toString().replace(' rx="14"', ""));

const png = (svg, lato) => sharp(svg, { density: Math.ceil((72 * lato) / 64) * 2 }).resize(lato, lato).png().toBuffer();

await writeFile(percorso("public/icons/icon-192.png"), await png(arrotondata, 192));
await writeFile(percorso("public/icons/icon-512.png"), await png(arrotondata, 512));
await writeFile(percorso("public/icons/icon-maskable-512.png"), await png(piena, 512));
await writeFile(percorso("src/app/apple-icon.png"), await sharp(await png(apple, 180)).flatten({ background: "#9a4a12" }).png().toBuffer());
await copyFile(percorso("public/icons/icon.svg"), percorso("src/app/icon.svg"));

// favicon.ico con PNG incorporati a 16, 32 e 48 px.
const lati = [16, 32, 48];
const immagini = await Promise.all(lati.map((l) => png(arrotondata, l)));
const intestazione = Buffer.alloc(6 + 16 * lati.length);
intestazione.writeUInt16LE(0, 0);
intestazione.writeUInt16LE(1, 2);
intestazione.writeUInt16LE(lati.length, 4);
let scostamento = intestazione.length;
lati.forEach((lato, i) => {
  const voce = 6 + 16 * i;
  intestazione.writeUInt8(lato, voce);
  intestazione.writeUInt8(lato, voce + 1);
  intestazione.writeUInt16LE(1, voce + 4);
  intestazione.writeUInt16LE(32, voce + 6);
  intestazione.writeUInt32LE(immagini[i].length, voce + 8);
  intestazione.writeUInt32LE(scostamento, voce + 12);
  scostamento += immagini[i].length;
});
await writeFile(percorso("src/app/favicon.ico"), Buffer.concat([intestazione, ...immagini]));

console.log("Icone generate.");
