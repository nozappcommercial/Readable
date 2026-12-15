"use client";

import { createContext, Suspense, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from "react";
import { usePathname } from "next/navigation";
import { cx } from "./Button";

export type ToastOpzioni = {
  testo: string;
  tipo?: "info" | "errore";
  azione?: { etichetta: string; onClick: () => void };
};

type Voce = ToastOpzioni & { id: number; uscita?: boolean };

const Contesto = createContext<(t: ToastOpzioni) => void>(() => {});

export const useToast = () => useContext(Contesto);

/** Cookie «flash» scritto dal server (proxy, azioni) e letto qui al cambio di pagina. */
export const COOKIE_TOAST = "readable_toast";

function leggiFlash(): ToastOpzioni | null {
  const voce = document.cookie.split("; ").find((c) => c.startsWith(`${COOKIE_TOAST}=`));
  if (!voce) return null;
  document.cookie = `${COOKIE_TOAST}=; Max-Age=0; path=/`;
  try {
    const dati = JSON.parse(decodeURIComponent(voce.split("=").slice(1).join("=")));
    return { testo: String(dati.testo), tipo: dati.tipo === "errore" ? "errore" : "info" };
  } catch {
    return null;
  }
}

export function ToastProvider({ children }: { children: ReactNode }) {
  const [voci, setVoci] = useState<Voce[]>([]);
  const contatore = useRef(0);

  const chiudi = useCallback((id: number) => {
    setVoci((v) => v.map((x) => (x.id === id ? { ...x, uscita: true } : x)));
    setTimeout(() => setVoci((v) => v.filter((x) => x.id !== id)), 240);
  }, []);

  const mostra = useCallback((t: ToastOpzioni) => {
    const id = ++contatore.current;
    setVoci((v) => [...v.slice(-2), { ...t, id }]);
  }, []);

  return (
    <Contesto.Provider value={mostra}>
      {children}
      <Suspense>
        <LettoreFlash mostra={mostra} />
      </Suspense>
      <div className="pointer-events-none fixed inset-x-3 bottom-[calc(100px+env(safe-area-inset-bottom))] z-[70] flex flex-col items-center gap-2 md:bottom-6">
        {voci.map((v) => (
          <ToastVoce key={v.id} voce={v} onChiudi={() => chiudi(v.id)} />
        ))}
      </div>
    </Contesto.Provider>
  );
}

/** Legge il toast «flash» a ogni cambio di pagina (sta in Suspense: usa il percorso). */
function LettoreFlash({ mostra }: { mostra: (t: ToastOpzioni) => void }) {
  const pathname = usePathname();
  useEffect(() => {
    const flash = leggiFlash();
    if (flash) queueMicrotask(() => mostra(flash));
  }, [pathname, mostra]);
  return null;
}

function ToastVoce({ voce, onChiudi }: { voce: Voce; onChiudi: () => void }) {
  const [pausa, setPausa] = useState(false);
  const restante = useRef(5000);
  const inizio = useRef(0);

  useEffect(() => {
    if (pausa || voce.uscita) return;
    inizio.current = Date.now();
    const t = setTimeout(onChiudi, restante.current);
    return () => {
      clearTimeout(t);
      restante.current -= Date.now() - inizio.current;
    };
  }, [pausa, voce.uscita, onChiudi]);

  const errore = voce.tipo === "errore";
  return (
    <div
      role={errore ? "alert" : "status"}
      data-uscita={voce.uscita || undefined}
      onMouseEnter={() => setPausa(true)}
      onMouseLeave={() => setPausa(false)}
      onFocus={() => setPausa(true)}
      onBlur={() => setPausa(false)}
      onKeyDown={(e) => e.key === "Escape" && onChiudi()}
      className={cx(
        "anim-toast pointer-events-auto flex w-full max-w-[420px] items-center gap-3 rounded-m py-2 pl-4 pr-2 shadow-3",
        errore ? "bg-errore text-white dark:text-carta" : "bg-inchiostro text-carta",
      )}
    >
      <p className="flex-1 py-2 text-piccolo font-medium">{voce.testo}</p>
      {voce.azione && (
        <button
          type="button"
          onClick={() => {
            voce.azione!.onClick();
            onChiudi();
          }}
          className={cx("min-h-11 rounded-sm px-3 text-piccolo font-semibold", errore ? "underline" : "text-ambra-tenue hover:underline dark:text-ambra")}
        >
          {voce.azione.etichetta}
        </button>
      )}
    </div>
  );
}
