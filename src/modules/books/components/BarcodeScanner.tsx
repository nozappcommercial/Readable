"use client";

import { useEffect, useRef, useState } from "react";
import { BrowserMultiFormatReader, type IScannerControls } from "@zxing/browser";

/** Legge il codice a barre (EAN-13 = ISBN) con la fotocamera posteriore. */
export function BarcodeScanner({ onDetected, onClose }: { onDetected: (code: string) => void; onClose: () => void }) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const reader = new BrowserMultiFormatReader();
    let controls: IScannerControls | undefined;
    let stopped = false;

    reader
      .decodeFromConstraints({ video: { facingMode: "environment" } }, videoRef.current!, (result) => {
        const text = result?.getText();
        if (text && /^97[89]\d{10}$/.test(text) && !stopped) {
          stopped = true;
          controls?.stop();
          onDetected(text);
        }
      })
      .then((c) => {
        controls = c;
        if (stopped) c.stop();
      })
      .catch(() => setError("Non riesco ad accedere alla fotocamera. Inserisci l'ISBN a mano."));

    return () => {
      stopped = true;
      controls?.stop();
    };
  }, [onDetected]);

  return (
    <div className="rounded-xl border border-stone-300 p-3 dark:border-stone-700">
      {error ? (
        <p className="text-sm text-red-700">{error}</p>
      ) : (
        <video ref={videoRef} className="aspect-video w-full rounded-lg bg-black object-cover" muted playsInline />
      )}
      <button type="button" onClick={onClose} className="mt-2 text-sm text-stone-600 underline">
        Chiudi fotocamera
      </button>
    </div>
  );
}
