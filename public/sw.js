/* Readable · service worker
 * - pagina /offline in cache (fallback delle navigazioni senza rete);
 * - articoli del blog già aperti leggibili offline (network-first con copia in cache);
 * - file statici di Next in cache (cache-first, sono versionati);
 * - icone dell'app: si servono dalla cache ma si riscaricano ogni volta in background (stale-while-revalidate),
 *   così un logo nuovo non resta bloccato nella cache. Le icone del manifest hanno anche l'impronta nell'indirizzo.
 * VERSIONE nuova = le cache vecchie (anche le icone salvate prima) si cancellano all'attivazione. */
const VERSIONE = "readable-v2";
const STATICI = `${VERSIONE}-statici`;
const PAGINE = `${VERSIONE}-pagine`;
const OFFLINE = "/offline";

self.addEventListener("install", (e) => {
  e.waitUntil(caches.open(PAGINE).then((c) => c.add(new Request(OFFLINE, { cache: "reload" }))).then(() => self.skipWaiting()));
});

self.addEventListener("activate", (e) => {
  e.waitUntil(
    caches
      .keys()
      .then((chiavi) => Promise.all(chiavi.filter((k) => !k.startsWith(VERSIONE)).map((k) => caches.delete(k))))
      .then(() => self.clients.claim()),
  );
});

self.addEventListener("fetch", (e) => {
  const req = e.request;
  if (req.method !== "GET") return;
  const url = new URL(req.url);
  if (url.origin !== self.location.origin) return;

  if (url.pathname.startsWith("/icons/")) {
    e.respondWith(
      caches.open(STATICI).then(async (cache) => {
        const salvata = await cache.match(req);
        const aggiorna = fetch(req)
          .then((r) => {
            if (r.ok) cache.put(req, r.clone());
            return r;
          })
          .catch(() => salvata || Response.error());
        if (salvata) e.waitUntil(aggiorna.then(() => undefined));
        return salvata || aggiorna;
      }),
    );
    return;
  }

  if (url.pathname.startsWith("/_next/static/")) {
    e.respondWith(
      caches.match(req).then(
        (c) =>
          c ||
          fetch(req).then((r) => {
            if (r.ok) caches.open(STATICI).then((cache) => cache.put(req, r.clone()));
            return r;
          }),
      ),
    );
    return;
  }

  if (req.mode === "navigate") {
    const blog = url.pathname.startsWith("/blog");
    e.respondWith(
      fetch(req)
        .then((r) => {
          if (blog && r.ok) {
            const copia = r.clone();
            caches.open(PAGINE).then((cache) => cache.put(req, copia));
          }
          return r;
        })
        .catch(async () => (await caches.match(req)) || (await caches.match(OFFLINE)) || Response.error()),
    );
  }
});
