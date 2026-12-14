# Configurazione: Supabase e Vercel

Tempo stimato: 20-30 minuti. Servono gli account Supabase, Vercel e GitHub.

## 1. Supabase

1. Su [supabase.com/dashboard](https://supabase.com/dashboard) crea un nuovo progetto. Regione consigliata: **Central EU (Frankfurt)**.
2. Applica lo schema del database, in uno dei due modi:
   - **Dal pannello:** apri *SQL Editor*, incolla il contenuto di `supabase/migrations/20261214000000_init.sql` ed esegui. Poi, se vuoi gli articoli di esempio, esegui anche `supabase/seed.sql`.
   - **Da terminale (consigliato a regime):**
     ```bash
     npx supabase login
     npx supabase link --project-ref <ID-del-progetto>
     npx supabase db push
     ```
3. In *Project Settings > API Keys* copia:
   - **Project URL** → `NEXT_PUBLIC_SUPABASE_URL`
   - **Publishable key** → `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`
4. In *Authentication > URL Configuration*:
   - **Site URL:** l'indirizzo Vercel (es. `https://la-tua-libreria.vercel.app`)
   - **Redirect URLs:** aggiungi `http://localhost:3000/auth/callback` e `https://<dominio>/auth/callback`
5. *Accesso con Google* (facoltativo per iniziare): in *Authentication > Sign In / Providers > Google* inserisci Client ID e Secret creati su Google Cloud Console. Finché non lo configuri, funziona l'accesso con link via email.
6. *Email:* il servizio email incluso in Supabase ha limiti bassi, va bene per i test. Prima del lancio configura un SMTP (es. Resend) in *Authentication > Emails > SMTP*.

### Diventare admin

Dopo il primo accesso, in *Table Editor > profiles* cambia la colonna `role` del tuo utente in `admin`. Per i collaboratori usa `editor`.

## 2. GitHub

Carica il codice nel repository (il README spiega la struttura). I file `.env*` sono esclusi da git: le chiavi non finiscono mai nel repository.

## 3. Vercel

1. Su [vercel.com/new](https://vercel.com/new) importa il repository GitHub. Framework: Next.js (riconosciuto da solo).
2. In *Environment Variables* aggiungi `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` e, se ce l'hai, `GOOGLE_BOOKS_API_KEY`.
3. Deploy. Ogni push su `main` va in produzione; ogni pull request ha un'anteprima.
4. In alternativa puoi collegare Supabase da *Vercel > Integrations > Supabase*, che imposta le variabili in automatico.

## 4. Google Books (facoltativo)

Senza chiave la ricerca per ISBN funziona ma con limiti di richieste bassi. Per alzarli: Google Cloud Console → abilita *Books API* → crea una API key → `GOOGLE_BOOKS_API_KEY`.

## 5. Provare la PWA sul telefono

Apri l'indirizzo Vercel dal telefono:
- **iPhone (Safari):** Condividi → *Aggiungi alla schermata Home*.
- **Android (Chrome):** menu → *Installa app*.

La scansione del codice a barre richiede HTTPS (Vercel lo fornisce) e il permesso alla fotocamera.
