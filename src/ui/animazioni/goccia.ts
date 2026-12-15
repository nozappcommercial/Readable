import { animate } from "animejs/animation";
import { spring } from "animejs/easings";
import { set, stagger } from "animejs/utils";

/**
 * Menu a goccia con anime.js (caricato solo al primo tocco sull'avatar, vedi `caricaGoccia`).
 * Entrata: la goccia cade dal pulsante (150 ms), poi si apre su una molla fino al pannello; le voci entrano sfasate.
 * Uscita: torna goccia e risale svanendo. La composizione «replace» di anime.js fa ripartire ogni animazione
 * dai valori correnti: aprire o chiudere a metà non dà scatti.
 */

const FORMA_GOCCIA = "50% / 50%";

/** Raggio finale del pannello in percentuali (così anime.js interpola da 50 % senza cambiare unità). */
function raggioPannello(el: HTMLElement) {
  const px = parseFloat(getComputedStyle(el).getPropertyValue("--raggio-pannello")) || 20;
  const { offsetWidth: w, offsetHeight: h } = el;
  return w && h ? `${((px / w) * 100).toFixed(2)}% / ${((px / h) * 100).toFixed(2)}%` : `${px}px`;
}

const voci = (el: HTMLElement) => [...el.children] as HTMLElement[];

/** Stato iniziale (goccia sopra il pulsante, contenuto nascosto), da applicare prima di `apriGoccia`. */
/** +1 se il menu si apre verso il basso (la goccia cade), −1 se si apre verso l'alto (la goccia sale dall'avatar). */
const verso = (el: HTMLElement) => (el.dataset.direzione === "su" ? -1 : 1);

export function preparaGoccia(el: HTMLElement, ridotto: boolean) {
  const v = verso(el);
  set(voci(el), { opacity: 0, translateY: ridotto ? 0 : -4 * v });
  if (ridotto) set(el, { opacity: 0 });
  else set(el, { opacity: 0, translateY: -18 * v, scaleX: 0.1, scaleY: 0.14, borderRadius: FORMA_GOCCIA });
}

export function apriGoccia(el: HTMLElement, ridotto: boolean) {
  if (ridotto) {
    animate([el, ...voci(el)], { opacity: 1, duration: 120, ease: "linear" });
    return;
  }
  const finale = raggioPannello(el);
  const v = verso(el);
  animate(el, {
    keyframes: [
      { opacity: 1, translateY: 6 * v, scaleX: 0.16, scaleY: 0.2, duration: 150, ease: "outQuad" },
      { translateY: 0, scaleX: 1, scaleY: 1, borderRadius: finale, duration: 460, ease: spring({ bounce: 0.32, duration: 460 }) },
    ],
    // A fine corsa il raggio torna al token del tema (Eclissi ha angoli più stretti).
    onComplete: () => {
      el.style.borderRadius = "";
    },
  });
  animate(voci(el), { opacity: 1, translateY: 0, duration: 200, ease: "outQuad", delay: stagger(35, { start: 260 }) });
}

export function chiudiGoccia(el: HTMLElement, ridotto: boolean) {
  if (ridotto) {
    animate(el, { opacity: 0, duration: 120, ease: "linear" });
    return;
  }
  if (!el.style.borderRadius) el.style.borderRadius = raggioPannello(el);
  const v = verso(el);
  animate(voci(el), { opacity: 0, duration: 80, ease: "linear" });
  animate(el, {
    keyframes: [
      { translateY: 4 * v, scaleX: 0.16, scaleY: 0.2, borderRadius: FORMA_GOCCIA, duration: 160, ease: "inQuad" },
      { opacity: 0, translateY: -16 * v, scaleX: 0.08, scaleY: 0.1, duration: 100, ease: "inQuad" },
    ],
  });
}

/** Durata dell'uscita, per tenere montato il menu finché non finisce. */
export const DURATA_USCITA = 260;
