"use client";

import { useEffect, useRef, useState } from "react";
import { Button, cx } from "@/ui/Button";
import { IconaChiudi, IconaTorcia } from "@/ui/icone";
import { aggiornaColoreBrowser } from "@/ui/tema/useTema";

type Rilevatore = { detect: (src: HTMLVideoElement) => Promise<{ rawValue: string }[]> };
type CostruttoreRilevatore = new (o: { formats: string[] }) => Rilevatore;

/**
 * Vista fotocamera a tutto schermo: BarcodeDetector (ean_13, ean_8) dove esiste,
 * altrimenti @zxing/browser. Si accettano solo codici 978 o 979.
 */
export function Scanner({ onLetto, onChiudi, onNegato }: { onLetto: (isbn: string) => void; onChiudi: () => void; onNegato: () => void }) {
  // Barra di stato nera con la fotocamera, poi di nuovo del colore del tema (su iOS altrimenti restava nera).
  useEffect(() => {
    aggiornaColoreBrowser("#000000");
    return () => aggiornaColoreBrowser();
  }, []);
  const video = useRef<HTMLVideoElement>(null);
  const [torcia, setTorcia] = useState<{ supportata: boolean; accesa: boolean }>({ supportata: false, accesa: false });
  const [letto, setLetto] = useState<string | null>(null);
  const traccia = useRef<MediaStreamTrack | null>(null);

  useEffect(() => {
    let fermo = false;
    let flusso: MediaStream | null = null;
    let fermaZxing: (() => void) | null = null;
    let raf = 0;

    function trovato(codice: string) {
      if (fermo || !/^97[89]\d{10}$/.test(codice)) return;
      fermo = true;
      navigator.vibrate?.(50);
      setLetto(codice);
      setTimeout(() => onLetto(codice), 200);
    }

    async function avvia() {
      try {
        flusso = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "environment", width: { ideal: 1280 } }, audio: false });
      } catch (e) {
        if (!fermo) onNegato();
        void e;
        return;
      }
      if (fermo || !video.current) {
        flusso.getTracks().forEach((t) => t.stop());
        return;
      }
      video.current.srcObject = flusso;
      await video.current.play().catch(() => {});
      const t = flusso.getVideoTracks()[0];
      traccia.current = t;
      const capacita = (t.getCapabilities?.() ?? {}) as { torch?: boolean };
      if (capacita.torch) setTorcia({ supportata: true, accesa: false });

      const BD = (window as unknown as { BarcodeDetector?: CostruttoreRilevatore }).BarcodeDetector;
      if (BD) {
        const rilevatore = new BD({ formats: ["ean_13", "ean_8"] });
        const giro = async () => {
          if (fermo || !video.current) return;
          try {
            const codici = await rilevatore.detect(video.current);
            codici.forEach((c) => trovato(c.rawValue));
          } catch {}
          raf = requestAnimationFrame(() => setTimeout(giro, 120));
        };
        giro();
      } else {
        const { BrowserMultiFormatReader } = await import("@zxing/browser");
        const lettore = new BrowserMultiFormatReader();
        const controlli = await lettore.decodeFromVideoElement(video.current, (r) => r && trovato(r.getText()));
        fermaZxing = () => controlli.stop();
      }
    }
    avvia();
    return () => {
      fermo = true;
      cancelAnimationFrame(raf);
      fermaZxing?.();
      flusso?.getTracks().forEach((t) => t.stop());
    };
  }, [onLetto, onNegato]);

  async function cambiaTorcia() {
    const accesa = !torcia.accesa;
    try {
      await traccia.current?.applyConstraints({ advanced: [{ torch: accesa } as MediaTrackConstraintSet] });
      setTorcia({ supportata: true, accesa });
    } catch {}
  }

  return (
    <div className="fixed inset-0 z-[60] bg-black text-white">
      <video ref={video} className="absolute inset-0 size-full object-cover" muted playsInline aria-hidden="true" />
      {/* Mirino 290×170: fuori dal riquadro una tinta unita nera, così si vede solo la zona da inquadrare. */}
      <div className="absolute inset-0 flex items-center justify-center">
        <div
          className={cx("relative h-[170px] w-[290px] rounded-[18px] transition-colors duration-[200ms]", letto && "bg-letto/30")}
          style={{ boxShadow: "0 0 0 100vmax #000" }}
        >
          {(["left-0 top-0 border-l-4 border-t-4 rounded-tl-[18px]", "right-0 top-0 border-r-4 border-t-4 rounded-tr-[18px]", "bottom-0 left-0 border-b-4 border-l-4 rounded-bl-[18px]", "bottom-0 right-0 border-b-4 border-r-4 rounded-br-[18px]"] as const).map((c) => (
            <span key={c} aria-hidden="true" className={cx("absolute size-8", letto ? "border-[#86c8a5]" : "border-white", c)} />
          ))}
          {!letto && <span aria-hidden="true" className="anim-scansione absolute inset-x-4 h-0.5 rounded-full bg-[#f3b985] shadow-[0_0_12px_#f3b985]" />}
        </div>
      </div>
      <div className="absolute inset-x-0 top-0 flex items-center justify-between p-3 pt-[calc(12px+env(safe-area-inset-top))]">
        <button type="button" onClick={onChiudi} aria-label="Chiudi" className="flex size-11 items-center justify-center rounded-full bg-white/10">
          <IconaChiudi />
        </button>
        {torcia.supportata && (
          <button
            type="button"
            onClick={cambiaTorcia}
            aria-label="Accendi la torcia"
            aria-pressed={torcia.accesa}
            className={cx("flex size-11 items-center justify-center rounded-full", torcia.accesa ? "bg-white text-black" : "bg-white/10")}
          >
            <IconaTorcia />
          </button>
        )}
      </div>
      <div className="absolute inset-x-0 top-[calc(50%-170px)] -translate-y-full px-6 text-center">
        <p className="font-serif text-[22px] leading-[28px]">Inquadra il codice a barre sul retro del libro</p>
      </div>
      <div className="absolute inset-x-0 bottom-0 flex flex-col items-center gap-2 p-6 pb-[calc(24px+env(safe-area-inset-bottom))] text-center">
        <p role="status" className="text-piccolo font-semibold">
          {letto ? `Codice letto: ${letto}` : "Cerco il codice…"}
        </p>
        <p className="text-didascalia text-white/75">Le immagini restano sul telefono: leggiamo solo le cifre.</p>
      </div>
    </div>
  );
}

export function FotocameraNegata({ onRiprova, onIsbn }: { onRiprova: () => void; onIsbn: () => void }) {
  return (
    <div className="flex flex-col items-center py-8 text-center">
      <h2 className="font-serif text-h2 font-semibold">Serve la fotocamera</h2>
      <p className="mt-2 max-w-sm text-inchiostro-2">
        Per leggere il codice a barre, consenti a Readable di usare la fotocamera. Su iPhone: Impostazioni › Safari › Fotocamera.
      </p>
      <div className="mt-6 flex w-full max-w-xs flex-col gap-3">
        <Button onClick={onRiprova}>Consenti la fotocamera</Button>
        <Button variante="secondario" onClick={onIsbn}>
          Inserisci l&apos;ISBN a mano
        </Button>
      </div>
    </div>
  );
}
