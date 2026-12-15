/** Formattazione condivisa: date, numeri, tempi di lettura. */

const MESI_BREVI = ["gen", "feb", "mar", "apr", "mag", "giu", "lug", "ago", "set", "ott", "nov", "dic"];
export const MESI = ["gennaio", "febbraio", "marzo", "aprile", "maggio", "giugno", "luglio", "agosto", "settembre", "ottobre", "novembre", "dicembre"];
export const INIZIALI_MESI = ["G", "F", "M", "A", "M", "G", "L", "A", "S", "O", "N", "D"];

export const oggiIso = () => {
  const d = new Date();
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
};

export function dataLunga(iso: string | null | undefined) {
  if (!iso) return "";
  return new Date(iso.length === 10 ? `${iso}T12:00:00` : iso).toLocaleDateString("it-IT", { day: "numeric", month: "long", year: "numeric" });
}

export function dataBreve(iso: string) {
  const d = new Date(iso.length === 10 ? `${iso}T12:00:00` : iso);
  return `${d.getDate()} ${MESI_BREVI[d.getMonth()]}`;
}

/** «Oggi, 16:42», «Ieri, 19:05», poi «11 dic». */
export function quandoRelativo(iso: string, ora = new Date()) {
  const d = new Date(iso);
  const hhmm = d.toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" });
  const giorno = (x: Date) => new Date(x.getFullYear(), x.getMonth(), x.getDate()).getTime();
  const diff = Math.round((giorno(ora) - giorno(d)) / 86_400_000);
  if (diff === 0) return `Oggi, ${hhmm}`;
  if (diff === 1) return `Ieri, ${hhmm}`;
  return dataBreve(iso);
}

/** «2 ore fa», «3 giorni fa». */
export function fa(iso: string, ora = new Date()) {
  const min = Math.max(0, Math.round((ora.getTime() - new Date(iso).getTime()) / 60_000));
  if (min < 1) return "adesso";
  if (min < 60) return `${min} min fa`;
  const ore = Math.round(min / 60);
  if (ore < 24) return ore === 1 ? "1 ora fa" : `${ore} ore fa`;
  const giorni = Math.round(ore / 24);
  return giorni === 1 ? "ieri" : `${giorni} giorni fa`;
}

export const numero = (n: number) => n.toLocaleString("it-IT");

export const anno = (data: string | null | undefined) => data?.match(/\d{4}/)?.[0] ?? null;

/** Parole del testo / 200, arrotondato per eccesso. */
export function minutiDiLettura(html: string) {
  const parole = contaParole(html);
  return Math.max(1, Math.ceil(parole / 200));
}

/** «1 minuto di lettura», «4 minuti di lettura». */
export function tempoDiLettura(html: string) {
  const m = minutiDiLettura(html);
  return m === 1 ? "1 minuto di lettura" : `${m} minuti di lettura`;
}

export function contaParole(html: string) {
  return html.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length;
}

export function oreMinuti(minuti: number) {
  const h = Math.floor(minuti / 60);
  const m = minuti % 60;
  return h ? `${h} h ${m} min` : `${m} min`;
}

export function cognome(autore: string | undefined) {
  if (!autore) return "";
  const parti = autore.trim().split(/\s+/);
  return parti[parti.length - 1];
}

export function iniziali(nome: string | null | undefined) {
  const parti = (nome ?? "").trim().split(/\s+/).filter(Boolean);
  if (parti.length === 0) return "R";
  return (parti[0][0] + (parti.length > 1 ? parti[parti.length - 1][0] : "")).toUpperCase();
}

export const plurale = (n: number, uno: string, molti: string) => `${numero(n)} ${n === 1 ? uno : molti}`;
