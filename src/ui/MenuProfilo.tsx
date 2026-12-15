"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useEffect, useLayoutEffect, useRef, useTransition, type KeyboardEvent, type ReactNode, type RefObject } from "react";
import { caricaGoccia } from "./animazioni/caricaGoccia";
import { createClient } from "@/lib/supabase/client";
import { cx } from "./Button";
import { Avatar } from "./Varie";

export type DatiProfilo = { nome: string | null; ruolo: string; email: string | null };

const VOCE = "flex min-h-11 w-full items-center rounded-sm px-3 text-left text-corpo text-inchiostro hover:bg-carta-bassa focus-visible:bg-carta-bassa";

/** Voci navigabili con le frecce: tutti i `menuitem*` del menu, nell'ordine del DOM. */
function voci(menu: HTMLElement | null) {
  return menu ? [...menu.querySelectorAll<HTMLElement>('[role="menuitem"], [role="menuitemradio"], [role="menuitemcheckbox"]')] : [];
}

/**
 * Menu del profilo: `direzione="giu"` sotto l'avatar (mobile), `"su"` sopra l'avatar in basso a sinistra (desktop, `NavDesktop`).
 * Si apre come una goccia che parte dal pulsante (cade verso il basso o sale verso l'alto)
 * (anime.js, `./animazioni/goccia`): entrata e uscita partono sempre dai valori correnti, quindi si possono interrompere.
 * `role="menu"`: frecce su/giù (anche Home/Fine) tra le voci, Esc chiude e torna al pulsante, clic fuori chiude.
 * All'apertura il focus va alla prima voce.
 */
export function MenuProfilo({
  profilo,
  uscita,
  onChiudi,
  pulsante,
  id,
  origine,
  direzione = "giu",
  children,
}: {
  profilo: DatiProfilo;
  uscita: boolean;
  onChiudi: (tornaAlPulsante?: boolean) => void;
  pulsante: RefObject<HTMLButtonElement | null>;
  id: string;
  /** Punto da cui cade la goccia (centro del pulsante, relativo al menu). */
  origine?: string;
  /** `giu`: sotto il pulsante, allineato a destra (272 px). `su`: sopra il pulsante, allineato a sinistra (240 px). */
  direzione?: "giu" | "su";
  /** Righe aggiuntive (tema) tra «Impostazioni» ed «Esci». */
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const router = useRouter();
  const [esce, start] = useTransition();
  const avviato = useRef(false);

  // Entrata e uscita con anime.js; finché il modulo non c'è il menu resta invisibile (niente lampi a grandezza piena).
  useLayoutEffect(() => {
    const el = ref.current;
    if (!el) return;
    const ridotto = matchMedia("(prefers-reduced-motion: reduce)").matches;
    let vivo = true;
    if (!avviato.current && !uscita) el.style.opacity = "0";
    caricaGoccia()
      .then((g) => {
        if (!vivo) return;
        if (uscita) return g.chiudiGoccia(el, ridotto);
        if (!avviato.current) {
          g.preparaGoccia(el, ridotto);
          avviato.current = true;
        }
        g.apriGoccia(el, ridotto);
      })
      .catch(() => {
        el.style.opacity = "";
      });
    return () => {
      vivo = false;
    };
  }, [uscita]);

  useEffect(() => {
    voci(ref.current)[0]?.focus();
    function fuori(e: PointerEvent) {
      const t = e.target as Node;
      if (ref.current?.contains(t) || pulsante.current?.contains(t)) return;
      onChiudi(false);
    }
    document.addEventListener("pointerdown", fuori);
    return () => document.removeEventListener("pointerdown", fuori);
  }, [onChiudi, pulsante]);

  function tasto(e: KeyboardEvent<HTMLDivElement>) {
    const elenco = voci(ref.current);
    const i = elenco.indexOf(document.activeElement as HTMLElement);
    const vai = (n: number) => {
      e.preventDefault();
      elenco[(n + elenco.length) % elenco.length]?.focus();
    };
    if (e.key === "ArrowDown") vai(i + 1);
    else if (e.key === "ArrowUp") vai(i - 1);
    else if (e.key === "Home") vai(0);
    else if (e.key === "End") vai(elenco.length - 1);
    else if (e.key === "Escape") {
      e.preventDefault();
      onChiudi(true);
    } else if (e.key === "Tab") onChiudi(false);
  }

  return (
    <div
      ref={ref}
      id={id}
      role="menu"
      aria-label="Profilo e impostazioni"
      data-uscita={uscita || undefined}
      onKeyDown={tasto}
      data-direzione={direzione}
      style={{ transformOrigin: origine ?? (direzione === "su" ? "32px calc(100% + 48px)" : "calc(100% - 22px) -30px") }}
      className={cx(
        "absolute z-50 max-w-[calc(100vw-32px)] rounded-lg border [--raggio-pannello:var(--radius-lg)] border-linea bg-carta-alta p-2 text-inchiostro shadow-3",
        direzione === "su" ? "bottom-[calc(100%+16px)] left-0 w-[240px]" : "right-0 top-[calc(100%+8px)] w-[272px]",
      )}
    >
      <div className="flex items-center gap-3 px-2 pb-3 pt-2">
        <Avatar nome={profilo.nome} size={40} />
        <div className="min-w-0">
          <p className="truncate font-semibold">{profilo.nome || "Il tuo profilo"}</p>
          {profilo.email && <p className="truncate text-didascalia text-inchiostro-2">{profilo.email}</p>}
        </div>
      </div>
      <Link role="menuitem" tabIndex={-1} href="/profilo" className={VOCE} onClick={() => onChiudi(false)}>
        Profilo
      </Link>
      <Link role="menuitem" tabIndex={-1} href="/profilo/impostazioni" className={VOCE} onClick={() => onChiudi(false)}>
        Impostazioni
      </Link>
      {children && (
        <>
          <Separatore />
          {children}
        </>
      )}
      <Separatore />
      <button
        role="menuitem"
        tabIndex={-1}
        type="button"
        disabled={esce}
        className={cx(VOCE, esce && "opacity-60")}
        onClick={() =>
          start(async () => {
            await createClient().auth.signOut();
            router.push("/");
            router.refresh();
          })
        }
      >
        {esce ? "Uscita in corso…" : "Esci"}
      </button>
    </div>
  );
}

function Separatore() {
  return <div role="separator" className="mx-2 my-1.5 h-px bg-linea" />;
}
