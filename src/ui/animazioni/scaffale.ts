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
 * Scelta del posto: il varco si allarga quanto il dorso, la copertina in mano si raddrizza e scende
 * nel varco stringendosi fino alla misura del dorso, e lì resta. `da`: spostamento attuale del libro
 * (al rilascio di un trascinamento parte da dove l'hai lasciato, senza il piccolo sollevamento).
 * `ridotto`: nessun movimento, il libro è subito nel varco. `annulla` lo rimette in mano.
 */
export function posaNelVarco(
  libro: HTMLElement,
  varco: HTMLElement,
  dorso: { larghezza: number; altezza: number },
  { da, ridotto = false }: { da?: { x: number; y: number }; ridotto?: boolean } = {},
) {
  // Misure senza la trasformazione in corso: il punto d'arrivo è relativo alla posizione di base.
  const prima = libro.style.transform;
  libro.style.transform = "none";
  const rl = libro.getBoundingClientRect();
  libro.style.transform = prima;
  const rv = varco.getBoundingClientRect();
  // Il varco si allarga: il suo centro resta dov'è, il fondo coincide con l'asse.
  const arrivo = {
    translateX: rv.left + rv.width / 2 - (rl.left + rl.width / 2),
    translateY: rv.bottom - rl.bottom,
    scaleX: dorso.larghezza / rl.width,
    scaleY: dorso.altezza / rl.height,
  };
  libro.style.transformOrigin = "bottom center";
  const t = (ms: number) => (ridotto ? 0 : ms);
  const varcoAperto = animate(varco, { width: dorso.larghezza, marginLeft: 4, marginRight: 4, duration: t(420), ease: molla(0.2, 420) });
  const discesa = da
    ? animate(libro, {
        translateX: [da.x, arrivo.translateX],
        translateY: [da.y, arrivo.translateY],
        scaleX: arrivo.scaleX,
        scaleY: arrivo.scaleY,
        duration: t(480),
        ease: molla(0.3, 480),
      })
    : animate(libro, {
        keyframes: [
          { translateY: -10, duration: t(160), ease: "outQuad" },
          { ...arrivo, duration: t(460), ease: molla(0.28, 460) },
        ],
      });
  return {
    fatto: Promise.all([varcoAperto.then(() => undefined), discesa.then(() => undefined)]),
    annulla() {
      animate(libro, { translateX: 0, translateY: 0, scaleX: 1, scaleY: 1, duration: t(380), ease: molla(0.3, 380) });
      animate(varco, { width: 3, marginLeft: 15, marginRight: 15, duration: t(300), ease: molla(0.2, 300) });
    },
  };
}
