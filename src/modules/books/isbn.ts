/** Pulisce un ISBN e lo converte sempre in ISBN-13. Restituisce null se non valido. */
export function normalizeIsbn(raw: string): string | null {
  const clean = raw.replace(/[^0-9Xx]/g, "").toUpperCase();
  if (clean.length === 13 && isValidIsbn13(clean)) return clean;
  if (clean.length === 10 && isValidIsbn10(clean)) return isbn10To13(clean);
  return null;
}

function isValidIsbn13(isbn: string) {
  if (!/^\d{13}$/.test(isbn)) return false;
  const sum = [...isbn].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return sum % 10 === 0;
}

function isValidIsbn10(isbn: string) {
  if (!/^\d{9}[\dX]$/.test(isbn)) return false;
  const sum = [...isbn].reduce((acc, c, i) => acc + (c === "X" ? 10 : Number(c)) * (10 - i), 0);
  return sum % 11 === 0;
}

function isbn10To13(isbn10: string) {
  const core = `978${isbn10.slice(0, 9)}`;
  const sum = [...core].reduce((acc, d, i) => acc + Number(d) * (i % 2 === 0 ? 1 : 3), 0);
  return `${core}${(10 - (sum % 10)) % 10}`;
}
