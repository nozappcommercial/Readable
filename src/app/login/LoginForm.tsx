"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/ui/Button";
import { PasswordField, TextField } from "@/ui/Campi";
import { IconaAereo, IconaAvviso } from "@/ui/icone";
import { TimedNotice } from "@/ui/TimedNotice";
import { SchedeAuth, type Scheda } from "@/modules/auth/components/SchedeAuth";
import { Marchio } from "@/ui/Marchio";
import { useToast } from "@/ui/Toast";
import { accedi, accediConGoogle, inviaDiNuovo, registrati, reimpostaPassword } from "@/modules/auth/actions";

type Errori = Partial<Record<"nome" | "email" | "password" | "ripeti", string>>;

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;

function valida(scheda: Scheda, v: { nome: string; email: string; password: string; ripeti: string }, solo?: keyof Errori): Errori {
  const e: Errori = {};
  if (scheda === "registrati" && !v.nome.trim()) e.nome = "Scrivi il tuo nome.";
  if (!EMAIL.test(v.email.trim())) e.email = "Inserisci un'email valida.";
  if (scheda === "registrati" ? v.password.length < 8 : !v.password) e.password = "Almeno 8 caratteri.";
  if (scheda === "registrati" && v.ripeti !== v.password) e.ripeti = "Le due password non coincidono.";
  return solo ? { [solo]: e[solo] } : e;
}

/** Logo «G» ufficiale (Google Identity). */
function LogoGoogle() {
  return (
    <svg width="20" height="20" viewBox="0 0 48 48" aria-hidden="true">
      <path fill="#FFC107" d="M43.6 20.5H42V20H24v8h11.3C33.7 32.7 29.2 36 24 36c-6.6 0-12-5.4-12-12s5.4-12 12-12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 12.9 4 4 12.9 4 24s8.9 20 20 20 20-8.9 20-20c0-1.3-.1-2.4-.4-3.5z" />
      <path fill="#FF3D00" d="m6.3 14.7 6.6 4.8C14.7 15.1 19 12 24 12c3.1 0 5.8 1.2 7.9 3.1l5.7-5.7C34 6.1 29.3 4 24 4 16.3 4 9.7 8.3 6.3 14.7z" />
      <path fill="#4CAF50" d="M24 44c5.2 0 9.9-2 13.4-5.2l-6.2-5.2C29.2 35.1 26.7 36 24 36c-5.2 0-9.6-3.3-11.3-8l-6.5 5C9.5 39.6 16.2 44 24 44z" />
      <path fill="#1976D2" d="M43.6 20.5H42V20H24v8h11.3c-.8 2.2-2.2 4.2-4.1 5.6l6.2 5.2C37 39.2 44 34 44 24c0-1.3-.1-2.4-.4-3.5z" />
    </svg>
  );
}

export function LoginForm() {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const daUrl: Scheda = params.get("scheda") === "registrati" ? "registrati" : "accedi";
  const [scheda, setScheda] = useState<Scheda>(daUrl);
  // Indietro/avanti del browser: la scheda segue l'URL.
  useEffect(() => {
    queueMicrotask(() => setScheda(daUrl));
  }, [daUrl]);
  const next = params.get("next") ?? undefined;
  const [v, setV] = useState({ nome: "", email: "", password: "", ripeti: "" });
  const [errori, setErrori] = useState<Errori>({});
  const [avviso, setAvviso] = useState<string | null>(params.get("errore") ? "Il link non è più valido o l'accesso con Google non è riuscito. Riprova." : null);
  const [creato, setCreato] = useState<{ email: string; sessione: boolean } | null>(null);
  const [nota, setNota] = useState<{ email: string; inviataAlle: number | null } | null>(null);
  const [pending, start] = useTransition();
  const [googlePending, startGoogle] = useTransition();
  const rifAccedi = useRef<HTMLFormElement>(null);
  const rifRegistrati = useRef<HTMLFormElement>(null);
  const form = scheda === "accedi" ? rifAccedi : rifRegistrati;

  function cambiaScheda(s: Scheda) {
    setScheda(s);
    const p = new URLSearchParams(params);
    p.set("scheda", s);
    p.delete("errore");
    router.replace(`/login?${p}`, { scroll: false });
    setErrori({});
    setAvviso(null);
  }

  const campo = (k: keyof typeof v) => ({
    value: v[k],
    onChange: (e: React.ChangeEvent<HTMLInputElement>) => {
      setV({ ...v, [k]: e.target.value });
      if (errori[k]) setErrori({ ...errori, [k]: undefined });
    },
    onBlur: () => v[k] && setErrori((x) => ({ ...x, ...valida(scheda, v, k) })),
    errore: errori[k],
    disabled: pending,
  });

  function invia(e: React.FormEvent) {
    e.preventDefault();
    const err = valida(scheda, v);
    setErrori(err);
    setAvviso(null);
    const primo = Object.keys(err).find((k) => err[k as keyof Errori]);
    if (primo) {
      form.current?.querySelector<HTMLInputElement>(`[name="${primo}"]`)?.focus();
      return;
    }
    start(async () => {
      if (scheda === "accedi") {
        const r = await accedi(v.email, v.password, next);
        if (r?.errore === "credenziali") setAvviso("Email o password non corretti. Riprova o reimposta la password.");
        else if (r?.errore === "non_confermata") setNota({ email: v.email.trim(), inviataAlle: null });
        else if (r?.errore) setAvviso("Non riusciamo a collegarci. Controlla la connessione e riprova.");
      } else {
        const r = await registrati(v.nome, v.email, v.password, next);
        if (r?.errore === "esistente") setAvviso("Esiste già un account con questa email. Accedi.");
        else if (r?.errore === "debole") setErrori({ password: "Almeno 8 caratteri." });
        else if (r?.errore) setAvviso("Non riusciamo a collegarci. Controlla la connessione e riprova.");
        else if (r?.conferma || r?.sessione) setCreato({ email: v.email.trim(), sessione: !!r.sessione });
      }
    });
  }

  async function dimenticata() {
    if (!EMAIL.test(v.email.trim())) {
      setErrori({ email: "Inserisci un'email valida." });
      form.current?.querySelector<HTMLInputElement>('[name="email"]')?.focus();
      return;
    }
    const r = await reimpostaPassword(v.email);
    toast(r.ok ? { testo: "Ti abbiamo scritto: apri il link per scegliere una nuova password." } : { testo: "Non riusciamo a salvare. Controlla la connessione.", tipo: "errore" });
  }

  /** Allo scadere (o alla chiusura) del popup: scheda Accedi con l'email, oppure onboarding se c'è già la sessione. */
  function dopoAvviso() {
    if (!creato) return;
    if (creato.sessione) {
      router.push("/onboarding");
      return;
    }
    const email = creato.email;
    setCreato(null);
    cambiaScheda("accedi");
    setV({ nome: "", email, password: "", ripeti: "" });
    setNota({ email, inviataAlle: Date.now() });
  }

  const avvisoBox = avviso && (
    <p role="alert" className="flex items-start gap-2 rounded-m bg-errore-tenue p-3 text-piccolo text-errore">
      <IconaAvviso size={18} className="mt-0.5 shrink-0" />
      <span>
        {avviso}
        {avviso.endsWith("Accedi.") && (
          <button type="button" onClick={() => cambiaScheda("accedi")} className="ml-1 font-semibold underline">
            Vai ad Accedi
          </button>
        )}
      </span>
    </p>
  );

  const formAccedi = (
    <form ref={rifAccedi} noValidate onSubmit={invia} className="flex flex-col gap-4">
      {scheda === "accedi" && avvisoBox}
      {nota && <NotaConferma email={nota.email} inviataAlle={nota.inviataAlle} />}
      <TextField name="email" etichetta="Email" type="email" inputMode="email" autoComplete="email" {...campo("email")} />
      <PasswordField name="password" etichetta="Password" autoComplete="current-password" {...campo("password")} />
      <button type="button" onClick={dimenticata} className="-mt-1 self-start py-2 text-piccolo font-semibold text-ambra hover:underline">
        Hai dimenticato la password?
      </button>
      <Button type="submit" largo loading={pending && scheda === "accedi"}>
        {pending && scheda === "accedi" ? "Accesso in corso…" : "Accedi"}
      </Button>
    </form>
  );

  const formRegistrati = (
    <form ref={rifRegistrati} noValidate onSubmit={invia} className="flex flex-col gap-4">
      {scheda === "registrati" && avvisoBox}
      <TextField name="nome" etichetta="Nome" autoComplete="name" aiuto="Lo vedrai nella tua libreria." {...campo("nome")} />
      <TextField name="email" etichetta="Email" type="email" inputMode="email" autoComplete="email" {...campo("email")} />
      <PasswordField name="password" etichetta="Password" autoComplete="new-password" {...campo("password")} />
      <PasswordField name="ripeti" etichetta="Ripeti la password" autoComplete="new-password" {...campo("ripeti")} />
      <Button type="submit" largo loading={pending && scheda === "registrati"}>
        {pending && scheda === "registrati" ? "Creazione dell'account…" : "Crea il tuo account"}
      </Button>
    </form>
  );

  return (
    <div className="w-full">
      {creato && (
        <TimedNotice title="Account creato" onExpire={dopoAvviso} onClose={dopoAvviso}>
          Ti abbiamo scritto a <strong className="font-semibold text-inchiostro">{creato.email}</strong>: apri il link per confermare.
        </TimedNotice>
      )}
      <Marchio />
      <p className="mt-6 font-serif text-h2 font-semibold">La tua libreria ti aspetta.</p>
      <SchedeAuth className="mt-6" scheda={scheda} onCambia={cambiaScheda} pannelli={{ accedi: formAccedi, registrati: formRegistrati }} />
      <div className="my-6 flex items-center gap-3 text-piccolo text-inchiostro-3" aria-hidden="true">
        <span className="h-px flex-1 bg-linea" />
        oppure
        <span className="h-px flex-1 bg-linea" />
      </div>
      <Button variante="secondario" largo loading={googlePending} icona={<LogoGoogle />} onClick={() => startGoogle(() => accediConGoogle(next))}>
        Continua con Google
      </Button>
      <p className="mt-6 text-center text-didascalia text-inchiostro-3">
        Continuando accetti i termini del servizio e l&apos;informativa sulla privacy di Readable.
      </p>
    </div>
  );
}

/** Nota fissa sopra i campi di Accedi: conferma l'email, con «Invia di nuovo» (60 s tra un invio e l'altro). */
export function NotaConferma({ email, inviataAlle }: { email: string; inviataAlle: number | null }) {
  const toast = useToast();
  const [ultimo, setUltimo] = useState<number | null>(inviataAlle);
  const [ora, setOra] = useState(() => Date.now());
  const restanti = ultimo ? Math.max(0, 60 - Math.floor((ora - ultimo) / 1000)) : 0;
  useEffect(() => {
    if (restanti <= 0) return;
    const t = setTimeout(() => setOra(Date.now()), 1000);
    return () => clearTimeout(t);
  }, [restanti, ora]);
  return (
    <p className="flex items-start gap-2 rounded-m bg-letto-tenue p-3 text-piccolo text-letto">
      <IconaAereo size={18} className="mt-0.5 shrink-0" />
      <span>
        Conferma l&apos;email che ti abbiamo mandato, poi accedi.{" "}
        <button
          type="button"
          disabled={restanti > 0}
          onClick={async () => {
            setUltimo(Date.now());
            setOra(Date.now());
            const r = await inviaDiNuovo(email);
            if (!r.ok) toast({ testo: "Non riusciamo a salvare. Controlla la connessione.", tipo: "errore" });
          }}
          className="font-semibold underline underline-offset-2 disabled:no-underline disabled:opacity-70"
        >
          {restanti > 0 ? `Invia di nuovo (${restanti})` : "Invia di nuovo"}
        </button>
      </span>
    </p>
  );
}
