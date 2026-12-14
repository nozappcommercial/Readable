"use client";

import { useRouter, useSearchParams } from "next/navigation";
import { useEffect, useRef, useState, useTransition } from "react";
import { Button } from "@/ui/Button";
import { PasswordField, TextField } from "@/ui/Campi";
import { IconaAvviso } from "@/ui/icone";
import { Marchio } from "@/ui/Marchio";
import { Segmented } from "@/ui/Segmented";
import { useToast } from "@/ui/Toast";
import { accedi, accediConGoogle, inviaDiNuovo, registrati, reimpostaPassword } from "@/modules/auth/actions";

type Scheda = "accedi" | "registrati";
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
  const scheda: Scheda = params.get("scheda") === "registrati" ? "registrati" : "accedi";
  const next = params.get("next") ?? undefined;
  const [v, setV] = useState({ nome: "", email: "", password: "", ripeti: "" });
  const [errori, setErrori] = useState<Errori>({});
  const [avviso, setAvviso] = useState<string | null>(params.get("errore") ? "Il link non è più valido o l'accesso con Google non è riuscito. Riprova." : null);
  const [conferma, setConferma] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const [googlePending, startGoogle] = useTransition();
  const form = useRef<HTMLFormElement>(null);

  function cambiaScheda(s: Scheda) {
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
        else if (r?.errore === "non_confermata") setConferma(v.email);
        else if (r?.errore) setAvviso("Non riusciamo a collegarci. Controlla la connessione e riprova.");
      } else {
        const r = await registrati(v.nome, v.email, v.password, next);
        if (r?.errore === "esistente") setAvviso("Esiste già un account con questa email. Accedi.");
        else if (r?.errore === "debole") setErrori({ password: "Almeno 8 caratteri." });
        else if (r?.errore) setAvviso("Non riusciamo a collegarci. Controlla la connessione e riprova.");
        else if (r?.conferma) setConferma(v.email);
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

  if (conferma) return <ControllaEmail email={conferma} onAltra={() => setConferma(null)} />;

  const reg = scheda === "registrati";
  return (
    <div className="w-full">
      <Marchio />
      <p className="mt-6 font-serif text-h2 font-semibold">La tua libreria ti aspetta.</p>
      <Segmented
        className="mt-6"
        ruolo="tablist"
        etichetta="Accedi o registrati"
        valore={scheda}
        onCambia={cambiaScheda}
        opzioni={[
          { valore: "accedi", etichetta: "Accedi", id: "tab-accedi", controlla: "pannello-auth" },
          { valore: "registrati", etichetta: "Registrati", id: "tab-registrati", controlla: "pannello-auth" },
        ]}
      />
      <form ref={form} id="pannello-auth" role="tabpanel" aria-labelledby={reg ? "tab-registrati" : "tab-accedi"} noValidate onSubmit={invia} className="mt-6 flex flex-col gap-4">
        {avviso && (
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
        )}
        {reg && <TextField name="nome" etichetta="Nome" autoComplete="name" aiuto="Lo vedrai nella tua libreria." {...campo("nome")} />}
        <TextField name="email" etichetta="Email" type="email" inputMode="email" autoComplete="email" {...campo("email")} />
        <PasswordField name="password" etichetta="Password" autoComplete={reg ? "new-password" : "current-password"} {...campo("password")} />
        {reg && <PasswordField name="ripeti" etichetta="Ripeti la password" autoComplete="new-password" {...campo("ripeti")} />}
        {!reg && (
          <button type="button" onClick={dimenticata} className="-mt-1 self-start py-2 text-piccolo font-semibold text-ambra hover:underline">
            Hai dimenticato la password?
          </button>
        )}
        <Button type="submit" largo loading={pending}>
          {pending ? (reg ? "Creazione dell'account…" : "Accesso in corso…") : reg ? "Crea il tuo account" : "Accedi"}
        </Button>
      </form>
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

function ControllaEmail({ email, onAltra }: { email: string; onAltra: () => void }) {
  const [attesa, setAttesa] = useState(60);
  const toast = useToast();
  useEffect(() => {
    if (attesa <= 0) return;
    const t = setTimeout(() => setAttesa((a) => a - 1), 1000);
    return () => clearTimeout(t);
  }, [attesa]);
  return (
    <div className="w-full text-center">
      <Marchio />
      <h1 className="mt-8 font-serif text-h1 font-semibold">Controlla la tua email</h1>
      <p className="mt-3 text-inchiostro-2">Abbiamo scritto a {email}. Apri il link per confermare l&apos;account e iniziare.</p>
      <div className="mt-8 flex flex-col gap-3">
        <Button
          variante="secondario"
          disabled={attesa > 0}
          onClick={async () => {
            const r = await inviaDiNuovo(email);
            toast(r.ok ? { testo: "Email inviata di nuovo." } : { testo: "Non riusciamo a salvare. Controlla la connessione.", tipo: "errore" });
            setAttesa(60);
          }}
        >
          {attesa > 0 ? `Invia di nuovo (${attesa} s)` : "Invia di nuovo"}
        </Button>
        <Button variante="testo" onClick={onAltra}>
          Usa un&apos;altra email
        </Button>
      </div>
    </div>
  );
}
