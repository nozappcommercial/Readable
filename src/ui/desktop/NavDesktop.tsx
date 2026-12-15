"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useCallback, useEffect, useId, useRef, useState, type ComponentType, type ReactNode } from "react";
import { caricaGoccia } from "../animazioni/caricaGoccia";
import { cx } from "../Button";
import { IconaPiu, type PropsIcona } from "../icone";
import { Logo } from "../Logo";
import { MenuProfilo, type DatiProfilo } from "../MenuProfilo";
import { Presenza } from "../presenza";
import { Avatar } from "../Varie";

export type VoceDesktop = { href: string; etichetta: string; icona: ComponentType<PropsIcona>; conta?: number };

const RITARDO_ETICHETTA = 300;

// Il puntatore si è mosso da quando la pagina è carica? Se no, niente etichetta sulla voce sotto il puntatore fermo.
let puntatoreMosso = false;
if (typeof window !== "undefined") window.addEventListener("pointermove", () => (puntatoreMosso = true), { once: true, passive: true });

/** Voce tonda di 48 px con l'etichetta a destra (300 ms al passaggio, subito al focus da tastiera, Esc chiude). */
function VocePillola({ voce, attiva, piu }: { voce: VoceDesktop; attiva: boolean; piu?: boolean }) {
  const { href, etichetta, icona: Icona, conta } = voce;
  const id = useId();
  const [etichettaAperta, setEtichettaAperta] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);
  useEffect(() => () => clearTimeout(timer.current), []);
  const chiudi = () => {
    clearTimeout(timer.current);
    setEtichettaAperta(false);
  };
  return (
    <li className="relative flex justify-center">
      <Link
        href={href}
        aria-current={attiva ? "page" : undefined}
        aria-label={piu ? etichetta : undefined}
        aria-describedby={etichettaAperta ? id : undefined}
        className={cx("voce-desktop", piu ? "barra-aggiungi my-1" : attiva && "voce-desktop-attiva")}
        onPointerEnter={() => {
          if (!puntatoreMosso) return;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => setEtichettaAperta(true), RITARDO_ETICHETTA);
        }}
        onPointerLeave={chiudi}
        onFocus={(e) => e.currentTarget.matches(":focus-visible") && setEtichettaAperta(true)}
        onBlur={chiudi}
        onKeyDown={(e) => e.key === "Escape" && chiudi()}
        onClick={chiudi}
      >
        <Icona size={piu ? 26 : 24} />
        {!piu && <span className="sr-only">{etichetta}</span>}
        {conta ? (
          <span aria-label={`${conta} da approvare`} className="absolute right-0 top-0 flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-ambra px-1 text-[11px] font-semibold leading-none text-su-ambra tabular">
            {conta}
          </span>
        ) : null}
      </Link>
      <Presenza aperto={etichettaAperta} durata={120}>
        {(uscita) => (
          <span id={id} role="tooltip" data-uscita={uscita || undefined} className="tooltip-voce">
            {etichetta}
          </span>
        )}
      </Presenza>
    </li>
  );
}

/** Profilo in basso a sinistra: cerchio di 64 px con l'avatar 48; il menu si apre verso l'alto. */
function ProfiloBasso({ profilo, righeMenu }: { profilo: DatiProfilo; righeMenu?: ReactNode }) {
  const [aperto, setAperto] = useState(false);
  const pulsante = useRef<HTMLButtonElement>(null);
  const id = useId();
  const chiudi = useCallback((torna?: boolean) => {
    setAperto(false);
    if (torna) pulsante.current?.focus();
  }, []);
  const precarica = () => void caricaGoccia().catch(() => {});
  return (
    <div className="nav-desktop fixed bottom-6 left-6 z-40 hidden md:block">
      <button
        ref={pulsante}
        type="button"
        aria-haspopup="menu"
        aria-expanded={aperto}
        aria-controls={aperto ? id : undefined}
        aria-label={`Profilo e impostazioni${profilo.nome ? `, ${profilo.nome}` : ""}`}
        onClick={() => setAperto((a) => !a)}
        onPointerEnter={precarica}
        onPointerDown={precarica}
        onFocus={precarica}
        className={cx("vetro-desktop flex size-16 items-center justify-center rounded-full transition-shadow duration-[180ms]", aperto && "ring-[3px] ring-ambra-tenue")}
      >
        <Avatar nome={profilo.nome} size={48} testo={16} />
      </button>
      <Presenza aperto={aperto} durata={280}>
        {(uscita) => (
          <MenuProfilo id={id} profilo={profilo} uscita={uscita} onChiudi={chiudi} pulsante={pulsante} direzione="su">
            {righeMenu}
          </MenuProfilo>
        )}
      </Presenza>
    </div>
  );
}

/**
 * Navigazione desktop (≥ 768 px) «a pillola sospesa»: tre elementi fissi lungo il bordo sinistro.
 * - in alto il logo (link alla home della sezione), con un eventuale badge accanto;
 * - al centro una pillola verticale di sole icone (`prima`, il «+», `dopo`, poi `extra` dopo una linea);
 * - in basso l'avatar del profilo, con il menu che si apre verso l'alto.
 * I nomi delle voci sono sempre nel DOM (`sr-only`) e compaiono come etichetta a destra al passaggio o al focus.
 */
export function NavDesktop({
  profilo,
  prima,
  piu,
  dopo = [],
  extra = [],
  home,
  badge,
  attiva,
  righeMenu,
}: {
  profilo: DatiProfilo;
  prima: VoceDesktop[];
  piu: { href: string; etichetta: string };
  dopo?: VoceDesktop[];
  extra?: VoceDesktop[];
  home: { href: string; etichetta: string };
  badge?: string;
  attiva: (path: string, href: string) => boolean;
  righeMenu?: ReactNode;
}) {
  const path = usePathname();
  return (
    <>
      <div className="nav-desktop fixed left-8 top-[30px] z-40 hidden items-center gap-3 md:flex">
        <Link href={home.href} aria-label={home.etichetta} className="rounded-sm">
          <Logo size={27} />
        </Link>
        {badge && <span className="rounded-full bg-inchiostro px-2.5 py-1 text-didascalia font-semibold text-carta">{badge}</span>}
      </div>
      <nav aria-label="Navigazione principale" className="nav-desktop pillola-desktop vetro-desktop hidden md:block">
        <ul className="flex flex-col items-center gap-1.5">
          {prima.map((v) => (
            <VocePillola key={v.href} voce={v} attiva={attiva(path, v.href)} />
          ))}
          <VocePillola voce={{ ...piu, icona: IconaPiu }} attiva={false} piu />
          {dopo.map((v) => (
            <VocePillola key={v.href} voce={v} attiva={attiva(path, v.href)} />
          ))}
          {extra.length > 0 && <li aria-hidden="true" className="my-1 h-px w-8 bg-linea" />}
          {extra.map((v) => (
            <VocePillola key={v.href} voce={v} attiva={attiva(path, v.href)} />
          ))}
        </ul>
      </nav>
      <ProfiloBasso profilo={profilo} righeMenu={righeMenu} />
    </>
  );
}
