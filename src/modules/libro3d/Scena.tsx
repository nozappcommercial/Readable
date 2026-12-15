"use client";

/* eslint-disable react-hooks/immutability -- three.js è imperativo: materiali, texture e stato della rotazione si modificano fuori dal render, nei frame. */

import { Canvas, useFrame, useThree } from "@react-three/fiber";
import { ContactShadows } from "@react-three/drei";
import { useEffect, useMemo, useRef, type MutableRefObject } from "react";
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { ottieniDominante, urlProxy } from "./coloreDominante";
import { coloriLibro, fontPronti, generaDorso, generaFrontePiatto, generaPagine, generaRetro, ridimensiona } from "./texture";
import type { LibroVisuale } from "@/modules/libro/types";
import { senzaArricciatura } from "@/ui/Copertine";

export type Rotazione = {
  x: number; // gradi
  y: number;
  zoom: number;
  vx: number; // inerzia (gradi/frame)
  vy: number;
  tween: { da: { x: number; y: number }; a: { x: number; y: number }; t0: number; durata: number; easing: (t: number) => number } | null;
  oscilla: "continua" | "una" | null;
  oscillaT0: number;
  toccato: boolean;
  autoRotazione: boolean;
  trascina: boolean;
  /** Chiede un nuovo frame (frameloop="demand"). */
  sveglia?: () => void;
};

export type LibroScena = Pick<LibroVisuale, "id" | "title" | "authors" | "cover_url" | "cover_thumb_url" | "page_count" | "height_cm"> & { description?: string | null };

const rad = THREE.MathUtils.degToRad;

/** Dimensioni in unità three.js (1 = 10 cm). */
export function dimensioni(libro: Pick<LibroScena, "height_cm" | "page_count">) {
  const h = (libro.height_cm ?? 21) / 10;
  const w = h * 0.667;
  const d = Math.min(6, Math.max(0.6, (libro.page_count ?? 200) * 0.006 + 0.3)) / 10;
  return { w, h, d };
}

const cache = new Map<string, { dorso: THREE.Texture; retro: THREE.Texture; usi: number }>();

function texture(canvas: HTMLCanvasElement, anisotropia = 8) {
  const t = new THREE.CanvasTexture(canvas);
  t.colorSpace = THREE.SRGBColorSpace;
  t.anisotropy = anisotropia;
  t.needsUpdate = true;
  return t;
}

function Libro({ libro, rot, ridotto, onPronto }: { libro: LibroScena; rot: MutableRefObject<Rotazione>; ridotto: boolean; onPronto?: () => void }) {
  const gruppo = useRef<THREE.Group>(null);
  const pronto = useRef(onPronto);
  useEffect(() => {
    pronto.current = onPronto;
  });
  const { invalidate, gl } = useThree();
  const { w, h, d } = dimensioni(libro);
  const geometria = useMemo(() => new RoundedBoxGeometry(w, h, d, 2, 0.006), [w, h, d]);

  useEffect(() => {
    rot.current.sveglia = invalidate;
    invalidate();
  }, [rot, invalidate]);

  const materiali = useMemo(() => {
    const pagineV = texture(generaPagine(true), 4);
    const pagineO = texture(generaPagine(false), 4);
    const base = { roughness: 0.9 };
    return [
      new THREE.MeshStandardMaterial({ ...base, map: pagineV }), // +x taglio
      new THREE.MeshStandardMaterial({ color: "#5b3a5e", roughness: 0.6 }), // −x dorso
      new THREE.MeshStandardMaterial({ ...base, map: pagineO }), // +y testa
      new THREE.MeshStandardMaterial({ ...base, map: pagineO }), // −y piede
      new THREE.MeshStandardMaterial({ color: "#efe6d6", roughness: 0.65 }), // +z fronte
      new THREE.MeshStandardMaterial({ color: "#5b3a5e", roughness: 0.65 }), // −z retro
    ];
  }, []);

  // Texture: fronte a tinta unita subito, poi la copertina vera in dissolvenza (200 ms); dorso e retro generati una volta.
  useEffect(() => {
    let vivo = true;
    const anis = Math.min(8, gl.capabilities.getMaxAnisotropy());
    (async () => {
      const f = await fontPronti();
      if (!vivo) return;
      const piatto = generaFrontePiatto(libro, f);
      const fronte = document.createElement("canvas");
      fronte.width = piatto.width;
      fronte.height = piatto.height;
      const ctxF = fronte.getContext("2d")!;
      ctxF.drawImage(piatto, 0, 0);
      const texF = texture(fronte, anis);
      materiali[4].map = texF;
      materiali[4].color.set("#ffffff");
      materiali[4].needsUpdate = true;
      invalidate();
      pronto.current?.();

      const url = senzaArricciatura(libro.cover_url ?? libro.cover_thumb_url);
      const dominante = await ottieniDominante(libro.id, url);
      if (!vivo) return;
      const colori = coloriLibro(libro.id, dominante);
      let voce = cache.get(libro.id);
      if (!voce) {
        voce = { dorso: texture(generaDorso(libro, colori, d, h, f), anis), retro: texture(generaRetro(libro, colori, f), anis), usi: 0 };
        cache.set(libro.id, voce);
      }
      voce.usi++;
      materiali[1].map = voce.dorso;
      materiali[5].map = voce.retro;
      materiali[1].color.set("#ffffff");
      materiali[5].color.set("#ffffff");
      materiali[1].needsUpdate = materiali[5].needsUpdate = true;
      invalidate();

      if (!url) return;
      const img = new Image();
      img.crossOrigin = "anonymous";
      img.src = urlProxy(url);
      try {
        await img.decode();
      } catch {
        return;
      }
      if (!vivo) return;
      const vera = ridimensiona(img);
      const t0 = performance.now();
      const dissolvi = () => {
        if (!vivo) return;
        const a = Math.min(1, (performance.now() - t0) / 200);
        ctxF.globalAlpha = 1;
        ctxF.drawImage(piatto, 0, 0);
        ctxF.globalAlpha = a;
        ctxF.drawImage(vera, 0, 0, fronte.width, fronte.height);
        texF.needsUpdate = true;
        invalidate();
        if (a < 1) requestAnimationFrame(dissolvi);
      };
      dissolvi();
    })();
    return () => {
      vivo = false;
      const voce = cache.get(libro.id);
      if (voce && --voce.usi <= 0) {
        voce.dorso.dispose();
        voce.retro.dispose();
        cache.delete(libro.id);
      }
    };
  }, [libro, materiali, invalidate, gl, d, h]);

  useEffect(
    () => () => {
      geometria.dispose();
      materiali.forEach((m) => {
        if (m.map && m !== materiali[1] && m !== materiali[5]) m.map.dispose();
        m.dispose();
      });
    },
    [geometria, materiali],
  );

  useFrame((_, delta) => {
    const r = rot.current;
    const g = gruppo.current;
    if (!g) return;
    let animando = false;
    const ora = performance.now();

    if (r.tween) {
      const p = Math.min(1, (ora - r.tween.t0) / r.tween.durata);
      const e = r.tween.easing(p);
      r.x = r.tween.da.x + (r.tween.a.x - r.tween.da.x) * e;
      r.y = r.tween.da.y + (r.tween.a.y - r.tween.da.y) * e;
      if (p >= 1) {
        r.tween = null;
        r.oscillaT0 = ora;
      }
      animando = true;
    } else if (!r.trascina && (Math.abs(r.vx) > 0.01 || Math.abs(r.vy) > 0.01)) {
      const k = Math.pow(0.92, delta * 60);
      r.y += r.vy;
      r.x = Math.max(-20, Math.min(20, r.x + r.vx));
      r.vx *= k;
      r.vy *= k;
      animando = true;
    } else if (r.autoRotazione && !r.trascina) {
      r.y += 20 * delta;
      animando = true;
    }

    let ox = 0, oy = 0;
    if (!ridotto && !r.toccato && !r.tween && r.oscilla) {
      const t = (ora - r.oscillaT0) / 1000;
      if (r.oscilla === "continua") {
        oy = 14 * Math.sin((t / 7) * Math.PI * 2);
        ox = 3 * Math.sin((t / 7) * Math.PI * 4);
        animando = true;
      } else if (t < 2.4) {
        oy = 8 * Math.sin((t / 2.4) * Math.PI * 2);
        animando = true;
      }
    }
    g.rotation.set(rad(r.x + ox), rad(r.y + oy), 0);
    if (animando) invalidate();
  });

  return (
    <group ref={gruppo}>
      <mesh geometry={geometria} material={materiali} castShadow />
    </group>
  );
}

/**
 * Libro e ombra nello stesso gruppo: lo zoom scala il gruppo, quindi l'ombra resta appoggiata sotto il libro
 * e cresce o si riduce con lui (prima scalava solo il libro: ingrandendo affondava nel piano, rimpicciolendo restava sospeso).
 * La scala raggiunge `rot.zoom` con un'interpolazione morbida (istantanea con movimento ridotto).
 */
function Palco({ rot, ridotto, children }: { rot: MutableRefObject<Rotazione>; ridotto: boolean; children: React.ReactNode }) {
  const gruppo = useRef<THREE.Group>(null);
  useFrame((stato, delta) => {
    const g = gruppo.current;
    if (!g) return;
    const obiettivo = rot.current.zoom;
    const attuale = g.scale.x;
    if (Math.abs(obiettivo - attuale) < 0.0005) {
      if (attuale !== obiettivo) g.scale.setScalar(obiettivo);
      return;
    }
    // Circa il 90 % della distanza in 160 ms, indipendente dai fotogrammi al secondo.
    const k = ridotto ? 1 : 1 - Math.pow(0.0005, delta);
    g.scale.setScalar(attuale + (obiettivo - attuale) * k);
    stato.invalidate();
  });
  return <group ref={gruppo}>{children}</group>;
}

export default function Scena({
  libro,
  rot,
  ridotto,
  conAmbiente,
  onPronto,
  onPersoContesto,
}: {
  libro: LibroScena;
  rot: MutableRefObject<Rotazione>;
  ridotto: boolean;
  conAmbiente: boolean;
  onPronto?: () => void;
  onPersoContesto: () => void;
}) {
  const { h } = dimensioni(libro);
  return (
    <Canvas
      dpr={[1, 2]}
      frameloop="demand"
      gl={{ antialias: true, powerPreference: "low-power", alpha: true }}
      camera={{ fov: 30, position: [0, 0.2, 7] }}
      onCreated={({ gl, camera }) => {
        camera.lookAt(0, 0, 0);
        gl.domElement.addEventListener("webglcontextlost", (e) => {
          e.preventDefault();
          onPersoContesto();
        });
      }}
      style={{ touchAction: "none" }}
    >
      <ambientLight intensity={0.55} />
      <directionalLight color="#fff1dc" intensity={1.1} position={[3, 4, 5]} />
      <directionalLight intensity={0.35} position={[-4, 1, 2]} />
      {conAmbiente && <hemisphereLight args={["#fff6ea", "#d6c09f", 0.3]} />}
      <Palco rot={rot} ridotto={ridotto}>
        <Libro libro={libro} rot={rot} ridotto={ridotto} onPronto={onPronto} />
        {/* Ricalcolata a ogni fotogramma disegnato (la scena disegna solo quando si muove): segue rotazione e zoom. */}
        <ContactShadows position={[0, -h / 2 - 0.05, 0]} opacity={0.35} blur={2.5} far={4} frames={Infinity} resolution={256} scale={6} />
      </Palco>
    </Canvas>
  );
}
