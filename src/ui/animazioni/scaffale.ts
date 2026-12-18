import { animate } from "animejs/animation";
import { spring } from "animejs/easings";
import { postoNellaFila } from "./caricaScaffale";

/**
 * Animazioni dell'inserimento di un libro sullo scaffale, con anime.js (caricato da `caricaScaffale`).
 * Le molle danno al libro un peso: scende, tocca l'asse, si assesta. I vicini si scostano e tornano.
 * Con «riduci movimento» nessuna di queste parte (chi le chiama controlla prima `movimentoRidotto`).
 */

const molla = (bounce: number, duration: number) => spring({ bounce, duration });

/**
 * Arrivo in libreria dopo «Metti qui»: il posto si apre (i vicini si fanno da parte con una molla),
 * il libro scende dall'alto, tocca l'asse con un piccolo rimbalzo e oscilla appena sul suo spigolo.
 */
export function arrivaSulloScaffale(el: HTMLElement) {
  const p = postoNellaFila(el);
  // La misura vera del posto, senza il limite messo da `preparaArrivo`.
  p.style.maxWidth = "";
  const larghezza = p.offsetWidth;
  p.style.maxWidth = "0px";
  p.style.transformOrigin = "bottom center";
  const apertura = animate(p, {
    maxWidth: [0, larghezza],
    duration: 520,
    ease: molla(0.18, 520),
  });
  animate(p, {
    keyframes: [
      { opacity: [0, 1], translateY: -48, duration: 120, ease: "linear" },
      { translateY: 0, duration: 520, ease: molla(0.42, 520) },
    ],
    delay: 140,
  });
  // Oscillazione sullo spigolo, appena il libro tocca l'asse (si sovrappone all'assestamento della molla).
  animate(p, {
    keyframes: [
      { rotate: -2.2, duration: 130, ease: "outQuad" },
      { rotate: 0, duration: 420, ease: molla(0.5, 420) },
    ],
    delay: 440,
  });
  spingiVicini(p, 180);
  return apertura.then(() => {
    // A fine corsa il posto torna libero di cambiare misura (giro del libro, disposizioni).
    p.style.maxWidth = "";
    p.style.overflow = "";
  });
}

/** I due vicini per lato vengono spinti appena (3 e 1,5 px) e tornano al loro posto con una molla. */
function spingiVicini(p: HTMLElement, delay: number) {
  const sinistra = [p.previousElementSibling, p.previousElementSibling?.previousElementSibling];
  const destra = [p.nextElementSibling, p.nextElementSibling?.nextElementSibling];
  [sinistra, destra].forEach((lato, s) =>
    lato.forEach((v, i) => {
      if (!(v instanceof HTMLElement)) return;
      const dx = (s === 0 ? -1 : 1) * (i === 0 ? 3 : 1.5);
      animate(v, {
        keyframes: [
          { translateX: dx, duration: 160, ease: "outQuad" },
          { translateX: 0, duration: 520, ease: molla(0.55, 520) },
        ],
        delay: delay + i * 40,
      });
    }),
  );
}

/**
 * Scelta del posto: la copertina in mano scende verso il varco rimpicciolendosi e svanisce, mentre nel varco
 * compare il dorso vero (lo disegna `Posizionamento`, con la classe `posa-dorso`). La copertina non viene mai
 * deformata. `da`: spostamento attuale (al rilascio parte da dove l'hai lasciata). `ridotto`: niente movimento.
 * `annulla` la rimette in mano.
 */
export function posaNelVarco(
  libro: HTMLElement,
  varco: HTMLElement,
  { da, ridotto = false }: { da?: { x: number; y: number }; ridotto?: boolean } = {},
) {
  // Misure senza la trasformazione in corso: il punto d'arrivo è relativo alla posizione di base.
  const prima = libro.style.transform;
  libro.style.transform = "none";
  const rl = libro.getBoundingClientRect();
  libro.style.transform = prima;
  const rv = varco.getBoundingClientRect();
  const arrivo = {
    translateX: rv.left + rv.width / 2 - (rl.left + rl.width / 2),
    translateY: rv.bottom - rl.bottom - 24,
  };
  libro.style.transformOrigin = "bottom center";
  const t = (ms: number) => (ridotto ? 0 : ms);
  const discesa = animate(libro, {
    translateX: da ? [da.x, arrivo.translateX] : arrivo.translateX,
    translateY: da ? [da.y, arrivo.translateY] : arrivo.translateY,
    scale: 0.55,
    duration: t(380),
    ease: "outQuad",
  });
  const dissolvenza = animate(libro, { opacity: 0, duration: t(200), delay: t(200), ease: "linear" });
  return {
    fatto: Promise.all([discesa.then(() => undefined), dissolvenza.then(() => undefined)]),
    annulla() {
      animate(libro, { translateX: 0, translateY: 0, scale: 1, opacity: 1, duration: t(380), ease: molla(0.3, 380) });
    },
  };
}
