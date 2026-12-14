"use client";

import { forwardRef, useId, useState, type InputHTMLAttributes, type ReactNode, type TextareaHTMLAttributes } from "react";
import { cx } from "./Button";
import { IconaAvviso, IconaOcchio, IconaOcchioBarrato } from "./icone";

const CAMPO =
  "w-full rounded-m border-[1.5px] border-linea-forte bg-carta-alta px-4 text-corpo text-inchiostro placeholder:text-inchiostro-3 outline-none transition-[border-color,box-shadow] duration-[120ms] focus:border-ambra focus:ring-[3px] focus:ring-ambra-tenue focus-visible:outline-none disabled:opacity-60 aria-[invalid=true]:border-errore";

type Comune = { etichetta: string; aiuto?: ReactNode; errore?: string | null; nascondiEtichetta?: boolean; classeCampo?: string };

function Etichetta({ id, testo, nascosta }: { id: string; testo: string; nascosta?: boolean }) {
  return (
    <label htmlFor={id} className={nascosta ? "sr-only" : "mb-1.5 block text-piccolo font-semibold text-inchiostro"}>
      {testo}
    </label>
  );
}

function Sotto({ idAiuto, idErrore, aiuto, errore }: { idAiuto: string; idErrore: string; aiuto?: ReactNode; errore?: string | null }) {
  return (
    <>
      {errore ? (
        <p id={idErrore} className="mt-1.5 flex items-start gap-1.5 text-piccolo text-errore">
          <IconaAvviso size={16} className="mt-0.5 shrink-0" />
          {errore}
        </p>
      ) : null}
      {aiuto ? (
        <p id={idAiuto} className="mt-1.5 text-didascalia text-inchiostro-3">
          {aiuto}
        </p>
      ) : null}
    </>
  );
}

function descritto(idAiuto: string, idErrore: string, aiuto?: ReactNode, errore?: string | null) {
  return [errore ? idErrore : null, aiuto ? idAiuto : null].filter(Boolean).join(" ") || undefined;
}

export const TextField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & Comune>(function TextField(
  { etichetta, aiuto, errore, nascondiEtichetta, classeCampo, className, id, ...rest },
  ref,
) {
  const auto = useId();
  const cid = id ?? auto;
  return (
    <div className={className}>
      <Etichetta id={cid} testo={etichetta} nascosta={nascondiEtichetta} />
      <input
        ref={ref}
        id={cid}
        aria-invalid={errore ? true : undefined}
        aria-describedby={descritto(`${cid}-a`, `${cid}-e`, aiuto, errore)}
        className={cx(CAMPO, "h-12", classeCampo)}
        {...rest}
      />
      <Sotto idAiuto={`${cid}-a`} idErrore={`${cid}-e`} aiuto={aiuto} errore={errore} />
    </div>
  );
});

export const PasswordField = forwardRef<HTMLInputElement, InputHTMLAttributes<HTMLInputElement> & Comune>(function PasswordField(
  { etichetta, aiuto, errore, className, id, ...rest },
  ref,
) {
  const auto = useId();
  const cid = id ?? auto;
  const [visibile, setVisibile] = useState(false);
  return (
    <div className={className}>
      <Etichetta id={cid} testo={etichetta} />
      <div className="relative">
        <input
          ref={ref}
          id={cid}
          type={visibile ? "text" : "password"}
          aria-invalid={errore ? true : undefined}
          aria-describedby={descritto(`${cid}-a`, `${cid}-e`, aiuto, errore)}
          className={cx(CAMPO, "h-12 pr-12")}
          {...rest}
        />
        <button
          type="button"
          onClick={() => setVisibile((v) => !v)}
          aria-label="Mostra password"
          aria-pressed={visibile}
          className="absolute right-0.5 top-0.5 flex size-11 items-center justify-center rounded-full text-inchiostro-2 hover:text-inchiostro"
        >
          {visibile ? <IconaOcchioBarrato size={20} /> : <IconaOcchio size={20} />}
        </button>
      </div>
      <Sotto idAiuto={`${cid}-a`} idErrore={`${cid}-e`} aiuto={aiuto} errore={errore} />
    </div>
  );
});

export const TextArea = forwardRef<HTMLTextAreaElement, TextareaHTMLAttributes<HTMLTextAreaElement> & Comune>(function TextArea(
  { etichetta, aiuto, errore, nascondiEtichetta, classeCampo, className, id, ...rest },
  ref,
) {
  const auto = useId();
  const cid = id ?? auto;
  return (
    <div className={className}>
      <Etichetta id={cid} testo={etichetta} nascosta={nascondiEtichetta} />
      <textarea
        ref={ref}
        id={cid}
        aria-invalid={errore ? true : undefined}
        aria-describedby={descritto(`${cid}-a`, `${cid}-e`, aiuto, errore)}
        className={cx(CAMPO, "min-h-28 py-3", classeCampo)}
        {...rest}
      />
      <Sotto idAiuto={`${cid}-a`} idErrore={`${cid}-e`} aiuto={aiuto} errore={errore} />
    </div>
  );
});
