import sanitizeHtml from "sanitize-html";

/** HTML consentito negli articoli (Tiptap ridotto + nodo dei libri citati). */
export function sanificaHtml(html: string) {
  return sanitizeHtml(html, {
    allowedTags: ["p", "h2", "h3", "strong", "b", "em", "i", "a", "ul", "ol", "li", "blockquote", "br", "div"],
    allowedAttributes: { a: ["href", "rel", "target"], div: ["data-cited-book"] },
    allowedSchemes: ["http", "https", "mailto"],
    transformTags: {
      a: (tagName, attribs) => ({ tagName, attribs: { ...attribs, rel: "noopener noreferrer" } }),
      b: "strong",
      i: "em",
    },
    exclusiveFilter: (frame) => frame.tag === "div" && !frame.attribs["data-cited-book"],
  });
}

/** I vecchi articoli sono testo semplice: un paragrafo per ogni riga vuota. */
export function comeHtml(contenuto: string) {
  if (/^\s*</.test(contenuto)) return contenuto;
  const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  return contenuto
    .split(/\n{2,}/)
    .filter((p) => p.trim())
    .map((p) => `<p>${esc(p).replace(/\n/g, "<br>")}</p>`)
    .join("");
}

export type Pezzo = { tipo: "html"; html: string } | { tipo: "libro"; isbn: string };

/** Divide il testo nei punti dei libri citati (<div data-cited-book="ISBN"></div>). */
export function dividiTesto(html: string): Pezzo[] {
  const pezzi: Pezzo[] = [];
  const re = /<div data-cited-book="(\d{13})"[^>]*>\s*<\/div>/g;
  let ultimo = 0;
  let m: RegExpExecArray | null;
  while ((m = re.exec(html))) {
    if (m.index > ultimo) pezzi.push({ tipo: "html", html: html.slice(ultimo, m.index) });
    pezzi.push({ tipo: "libro", isbn: m[1] });
    ultimo = m.index + m[0].length;
  }
  if (ultimo < html.length) pezzi.push({ tipo: "html", html: html.slice(ultimo) });
  return pezzi;
}

export function isbnCitati(html: string) {
  return [...html.matchAll(/data-cited-book="(\d{13})"/g)].map((m) => m[1]);
}
