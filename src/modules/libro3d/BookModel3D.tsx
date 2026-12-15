"use client";

import dynamic from "next/dynamic";
import { forwardRef, useCallback, useEffect, useImperativeHandle, useRef, useState } from "react";
import { BookCover } from "@/ui/Copertine";
import { cx } from "@/ui/Button";
import { useColoreLibro } from "./coloreDominante";
import { dimensioni, type LibroScena, type Rotazione } from "./Scena";

const Scena = dynamic(() => import("./Scena"), { ssr: false });

export type Lato = "fronte" | "dorso" | "retro";
export const ANGOLI: Record<Lato, number> = { fronte: 28, dorso: 90, retro: 205 };

export type ControlliModello = {
  mostraLato: (lato: Lato) => void;
  autoRotazione: (attiva: boolean) => void;
};

const standard = (t: number) => {
  // cubic-bezier(.2,0,0,1) approssimata
  return 1 - Math.pow(1 - t, 3.2);
};
const settle = (t: number) => {
  // cubic-bezier(.34,1.4,.64,1): leggero rimbalzo
  const c1 = 1.70158 * 0.9, c3 = c1 + 1;
  return 1 + c3 * Math.pow(t - 1, 3) + c1 * Math.pow(t - 1, 2);
};

function webglDisponibile() {
  try {
    const c = document.createElement("canvas");
    return !!(c.getContext("webgl2") || c.getContext("webgl"));
  } catch {
    return false;
  }
}

/** Ripiego 2D: copertina con il dorso affiancato (CSS), senza messaggio. */
function Copertina2D({ libro, altezza }: { libro: LibroScena; altezza: number }) {
  const colore = useColoreLibro(libro.id, libro.cover_thumb_url ?? libro.cover_url);
  const { d, h } = dimensioni(libro);
  const larghezza = altezza * 0.667;
  return (
    <div className="flex h-full items-center justify-center" style={{ perspective: 900 }}>
      <div className="flex" style={{ transform: "rotateY(-18deg)", transformStyle: "preserve-3d" }}>
        <div
          aria-hidden="true"
          style={{ width: Math.max(10, (altezza * d) / h), height: altezza, background: colore.fondo, transform: "rotateY(-60deg)", transformOrigin: "right" }}
          className="rounded-l-[2px] brightness-90"
        />
        <BookCover libro={libro} larghezza={larghezza} className="shadow-3" priority />
      </div>
    </div>
  );
}

type Props = {
  libro: LibroScena;
  /** anteprima: entra da 70° e oscilla una volta; dettaglio/landing: oscillazione continua; statico: nessun gesto. */
  modalita: "anteprima" | "dettaglio" | "statico";
  className?: string;
  altezza2D?: number;
};

/**
 * Modello 3D del libro. Rotazione custom con pointer events (non OrbitControls):
 * Y libera 0,6°/px, X ±20°, inerzia 0,92, doppio tocco +180°, zoom 0,8–1,6×.
 */
export const BookModel3D = forwardRef<ControlliModello, Props>(function BookModel3D({ libro, modalita, className, altezza2D = 280 }, ref) {
  const [supporto, setSupporto] = useState<"?" | "webgl" | "2d">("?");
  const [pronto, setPronto] = useState(false);
  const [ridotto, setRidotto] = useState(false);
  const [largo, setLargo] = useState(false);
  const contenitore = useRef<HTMLDivElement>(null);
  const rot = useRef<Rotazione>({
    x: -6,
    y: modalita === "anteprima" ? 70 : 28,
    zoom: 1,
    vx: 0,
    vy: 0,
    tween: null,
    oscilla: modalita === "anteprima" ? "una" : modalita === "dettaglio" ? "continua" : "continua",
    oscillaT0: 0,
    toccato: false,
    autoRotazione: false,
    trascina: false,
  });
  const puntatori = useRef(new Map<number, { x: number; y: number }>());
  const ultimo = useRef<{ x: number; y: number; t: number } | null>(null);
  const pinch = useRef<number | null>(null);
  const ultimoTocco = useRef(0);

  useEffect(() => {
    const mq = matchMedia("(prefers-reduced-motion: reduce)");
    queueMicrotask(() => {
      setSupporto(webglDisponibile() ? "webgl" : "2d");
      setRidotto(mq.matches);
      setLargo(matchMedia("(min-width: 768px)").matches);
    });
    const cambia = () => setRidotto(mq.matches);
    mq.addEventListener("change", cambia);
    return () => mq.removeEventListener("change", cambia);
  }, []);

  const vaiA = useCallback((x: number, y: number, durata: number, easing = standard) => {
    const r = rot.current;
    r.vx = r.vy = 0;
    r.tween = { da: { x: r.x, y: r.y }, a: { x, y }, t0: performance.now(), durata, easing };
    r.sveglia?.();
  }, []);

  // Entrata: da Y 70° a 28° in 600 ms (ease-settle), poi una sola oscillazione ±8°.
  useEffect(() => {
    if (!pronto || modalita !== "anteprima") return;
    if (ridotto) {
      rot.current.y = 28;
      rot.current.sveglia?.();
      return;
    }
    vaiA(-6, 28, 600, settle);
  }, [pronto, modalita, ridotto, vaiA]);

  // Oscillazione solo mentre il modello è visibile.
  useEffect(() => {
    const el = contenitore.current;
    if (!el || modalita === "anteprima") return;
    const io = new IntersectionObserver(([v]) => {
      rot.current.oscilla = v.isIntersecting && !document.hidden ? "continua" : null;
      rot.current.oscillaT0 = performance.now();
      rot.current.sveglia?.();
    });
    io.observe(el);
    const vis = () => {
      rot.current.oscilla = document.hidden ? null : "continua";
      rot.current.sveglia?.();
    };
    document.addEventListener("visibilitychange", vis);
    return () => {
      io.disconnect();
      document.removeEventListener("visibilitychange", vis);
    };
  }, [modalita]);

  useImperativeHandle(
    ref,
    () => ({
      mostraLato: (lato) => {
        rot.current.toccato = true;
        rot.current.autoRotazione = false;
        // Va all'angolo più vicino con la stessa fase.
        const attuale = rot.current.y;
        const base = ANGOLI[lato];
        const giri = Math.round((attuale - base) / 360);
        vaiA(-6, base + giri * 360, ridotto ? 1 : 480);
      },
      autoRotazione: (attiva) => {
        rot.current.autoRotazione = attiva && !ridotto;
        rot.current.toccato = true;
        rot.current.sveglia?.();
      },
    }),
    [vaiA, ridotto],
  );

  const interattivo = modalita !== "statico";

  function giu(e: React.PointerEvent) {
    if (!interattivo) return;
    (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId);
    puntatori.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = rot.current;
    r.toccato = true;
    r.tween = null;
    r.vx = r.vy = 0;
    if (puntatori.current.size === 1) {
      r.trascina = true;
      ultimo.current = { x: e.clientX, y: e.clientY, t: performance.now() };
      const ora = performance.now();
      if (e.pointerType === "touch" && ora - ultimoTocco.current < 300) gira();
      ultimoTocco.current = ora;
    } else if (puntatori.current.size === 2) {
      const [a, b] = [...puntatori.current.values()];
      pinch.current = Math.hypot(a.x - b.x, a.y - b.y);
    }
    r.sveglia?.();
  }

  function muovi(e: React.PointerEvent) {
    if (!puntatori.current.has(e.pointerId)) return;
    puntatori.current.set(e.pointerId, { x: e.clientX, y: e.clientY });
    const r = rot.current;
    if (puntatori.current.size === 2 && pinch.current) {
      const [a, b] = [...puntatori.current.values()];
      const dist = Math.hypot(a.x - b.x, a.y - b.y);
      r.zoom = Math.max(0.8, Math.min(1.6, r.zoom * (dist / pinch.current)));
      pinch.current = dist;
      r.sveglia?.();
      return;
    }
    const u = ultimo.current;
    if (!u) return;
    const dx = e.clientX - u.x;
    const dy = e.clientY - u.y;
    r.y += dx * 0.6;
    r.x = Math.max(-20, Math.min(20, r.x + dy * 0.6));
    const dt = Math.max(1, performance.now() - u.t);
    r.vy = (dx * 0.6 * 16.7) / dt;
    r.vx = (dy * 0.6 * 16.7) / dt;
    ultimo.current = { x: e.clientX, y: e.clientY, t: performance.now() };
    r.sveglia?.();
  }

  function su(e: React.PointerEvent) {
    puntatori.current.delete(e.pointerId);
    if (puntatori.current.size < 2) pinch.current = null;
    if (puntatori.current.size === 0) {
      rot.current.trascina = false;
      if (ultimo.current && performance.now() - ultimo.current.t > 80) rot.current.vx = rot.current.vy = 0;
      if (ridotto) rot.current.vx = rot.current.vy = 0;
      ultimo.current = null;
      rot.current.sveglia?.();
    }
  }

  function gira() {
    const r = rot.current;
    vaiA(r.x, r.y + 180, ridotto ? 1 : 480);
  }

  // Rotella e trackpad: lo zoom resta sul modello e la pagina non scorre. React registra `wheel` come passivo
  // (da lì `preventDefault` non ferma lo scorrimento), quindi l'ascoltatore è nativo e non passivo.
  useEffect(() => {
    const el = contenitore.current;
    if (!el || !interattivo) return;
    function rotella(e: WheelEvent) {
      e.preventDefault();
      const r = rot.current;
      // Proporzionale a quanto si gira (i trackpad mandano tanti piccoli passi), con un tetto per tacca.
      const passo = Math.max(-60, Math.min(60, e.deltaMode === 1 ? e.deltaY * 16 : e.deltaY));
      r.zoom = Math.max(0.8, Math.min(1.6, r.zoom * Math.exp(-passo * 0.0025)));
      r.sveglia?.();
    }
    el.addEventListener("wheel", rotella, { passive: false });
    return () => el.removeEventListener("wheel", rotella);
  }, [interattivo]);

  return (
    <div
      ref={contenitore}
      role="img"
      aria-label={interattivo ? `Modello 3D di ${libro.title}, ruotabile` : `Copertina di ${libro.title}`}
      className={cx("relative size-full select-none", interattivo && "cursor-grab touch-none active:cursor-grabbing", className)}
      onPointerDown={giu}
      onPointerMove={muovi}
      onPointerUp={su}
      onPointerCancel={su}
      onDoubleClick={interattivo ? gira : undefined}
    >
      {supporto === "webgl" ? (
        <>
          {!pronto && (
            <div className="absolute inset-0">
              <Copertina2D libro={libro} altezza={altezza2D} />
            </div>
          )}
          <div className={cx("absolute inset-0 transition-opacity duration-[120ms]", pronto ? "opacity-100" : "opacity-0")}>
            <Scena
              libro={libro}
              rot={rot}
              ridotto={ridotto}
              conAmbiente={largo}
              onPronto={() => setPronto(true)}
              onPersoContesto={() => setSupporto("2d")}
            />
          </div>
        </>
      ) : (
        <Copertina2D libro={libro} altezza={altezza2D} />
      )}
    </div>
  );
});
