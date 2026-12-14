# La tua libreria (nome provvisorio)

PWA per chi ama i libri: libreria personale, statistiche di lettura, blog della redazione e consigli su misura.

Stack: **Next.js 16** (App Router, TypeScript, Tailwind) · **Supabase** (Auth, Postgres, RLS) · **Vercel**.

## Struttura

```
src/
  app/                 Pagine (le cartelle tra parentesi raggruppano senza cambiare l'URL)
    (app)/             App dei lettori: libreria, aggiungi, statistiche, consigli
    (staff)/           Area redazione e admin
    blog/              Blog pubblico, dentro la PWA
    login/ auth/       Accesso con link email o Google
    onboarding/        Gusti del lettore
    manifest.ts        Manifest della PWA
  core/                Nucleo condiviso: menu, ruoli, percorsi pubblici, componenti base
  lib/supabase/        Client Supabase (browser, server, proxy)
  modules/             Un modulo per funzione
    auth/ books/ library/ onboarding/ stats/ blog/ editorial/ recommendations/
  proxy.ts             Sessione e protezione delle pagine
supabase/
  migrations/          Schema del database (una migrazione per ogni modifica)
  seed.sql             Articoli di esempio
```

### Aggiungere una funzione

1. Crea `src/modules/<nome>/` con `queries.ts`, `actions.ts`, `components/`.
2. Se servono tabelle, crea una nuova migrazione in `supabase/migrations/`, sempre con RLS.
3. Crea la pagina in `src/app/(app)/<percorso>/page.tsx`.
4. Aggiungi la voce di menu in `src/core/modules.ts`.

### Ruoli

- `reader`: chiunque si registra.
- `editor`: scrive articoli in `/redazione` e li invia per approvazione.
- `admin`: approva o rimanda indietro in `/admin`, e può fare tutto.

Il ruolo si cambia solo dal pannello Supabase (tabella `profiles`, colonna `role`).

## Sviluppo locale

```bash
npm install
cp .env.example .env.local   # inserisci URL e chiave del progetto Supabase
npm run dev
```

Vedi [SETUP.md](SETUP.md) per la configurazione completa di Supabase e Vercel.
