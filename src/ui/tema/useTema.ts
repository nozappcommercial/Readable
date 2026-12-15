"use client";

import { useSyncExternalStore } from "react";
import { createClient } from "@/lib/supabase/client";
import { PREDEFINITE, cookieTema, leggiCookie, risolviLuna, type Luna, type LunaEffettiva, type Preferenze, type Tema } from "@/lib/tema";

type Stato = Preferenze & { lunaEffettiva: LunaEffettiva };

const SERVER: Stato = { ...PREDEFINITE, lunaEffettiva: "chiara" };
const MEDIA_SCURO = "(prefers-color-scheme: dark)";

let stato: Stato | null = null;
const ascoltatori = new Set<() => void>();
let timerSalvataggio: ReturnType<typeof setTimeout> | undefined;

function sistemaScuro() {
  return typeof matchMedia === "function" && matchMedia(MEDIA_SCURO).matches;
}

function leggi(): Stato {
  if (!stato) {
    const p = leggiCookie(document.cookie) ?? { tema: (document.documentElement.dataset.tema as Tema) ?? PREDEFINITE.tema, luna: PREDEFINITE.luna };
    stato = { ...p, lunaEffettiva: risolviLuna(p.luna, sistemaScuro()) };
  }
  return stato;
}

function avvisa() {
  ascoltatori.forEach((f) => f());
}

/**
 * `theme-color` del browser = `--carta` del tema attivo, oppure `forzato` (es. nero mentre la fotocamera è aperta).
 * iOS colora la zona della barra di stato da qui: senza ripristinarlo, dopo la fotocamera restava una banda nera.
 */
export function aggiornaColoreBrowser(forzato?: string) {
  const carta = forzato ?? getComputedStyle(document.documentElement).getPropertyValue("--carta").trim();
  if (!carta) return;
  let metas = [...document.querySelectorAll<HTMLMetaElement>('meta[name="theme-color"]')];
  if (metas.length === 0) {
    const m = document.createElement("meta");
    m.name = "theme-color";
    document.head.appendChild(m);
    metas = [m];
  }
  metas.forEach((m, i) => {
    if (i > 0) return m.remove();
    m.removeAttribute("media");
    m.content = carta;
  });
}

/** Scrive gli attributi su `<html>`; con una breve transizione dei colori, se il movimento non è ridotto. */
function applica(s: Stato, transizione: boolean) {
  const html = document.documentElement;
  const cambia = html.dataset.tema !== s.tema || html.dataset.luna !== s.lunaEffettiva;
  if (!cambia) return;
  const anima = transizione && !matchMedia("(prefers-reduced-motion: reduce)").matches;
  if (anima) html.classList.add("cambio-tema");
  html.dataset.tema = s.tema;
  html.dataset.luna = s.lunaEffettiva;
  aggiornaColoreBrowser();
  if (anima) setTimeout(() => html.classList.remove("cambio-tema"), 300);
}

/** Salva sull'account con debounce di 400 ms (solo con l'accesso fatto; gli errori non bloccano nulla). */
function salvaSullAccount(p: Preferenze) {
  clearTimeout(timerSalvataggio);
  timerSalvataggio = setTimeout(async () => {
    try {
      const supabase = createClient();
      const { data } = await supabase.auth.getUser();
      if (!data.user) return;
      const { error } = await supabase.from("profiles").update({ tema: p.tema, luna: p.luna }).eq("id", data.user.id);
      if (error) console.warn("Tema non salvato sull'account:", error.message);
    } catch {
      // Offline o sessione scaduta: resta il cookie.
    }
  }, 400);
}

/** Cambia le preferenze: stato, cookie, `<html>` e (se `salva`) l'account. */
export function impostaPreferenze(nuove: Partial<Preferenze>, { salva = true, transizione = true } = {}) {
  const prima = leggi();
  const p: Preferenze = { tema: nuove.tema ?? prima.tema, luna: nuove.luna ?? prima.luna };
  stato = { ...p, lunaEffettiva: risolviLuna(p.luna, sistemaScuro()) };
  document.cookie = cookieTema(p);
  applica(stato, transizione);
  avvisa();
  if (salva) salvaSullAccount(p);
}

/** Con `luna = sistema` segue il sistema operativo senza ricaricare. Restituisce la funzione di pulizia. */
export function seguiSistema() {
  const mq = matchMedia(MEDIA_SCURO);
  const cambia = () => {
    const s = leggi();
    if (s.luna !== "sistema") return;
    stato = { ...s, lunaEffettiva: risolviLuna("sistema", mq.matches) };
    applica(stato, true);
    avvisa();
  };
  mq.addEventListener("change", cambia);
  return () => mq.removeEventListener("change", cambia);
}

function iscrivi(f: () => void) {
  ascoltatori.add(f);
  return () => ascoltatori.delete(f);
}

/** Tema corrente e funzioni per cambiarlo. Sul server (e durante l'idratazione) vale Raccolto · sistema. */
export function useTema() {
  const s = useSyncExternalStore(iscrivi, leggi, () => SERVER);
  return {
    tema: s.tema,
    luna: s.luna,
    lunaEffettiva: s.lunaEffettiva,
    setTema: (tema: Tema) => impostaPreferenze({ tema }),
    setLuna: (luna: Luna) => impostaPreferenze({ luna }),
  };
}
