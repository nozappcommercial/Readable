"use client";

import { useActionState, useCallback, useState } from "react";
import { addBookByIsbn, type AddBookState } from "../actions";
import { BarcodeScanner } from "./BarcodeScanner";

export function AddBookForm() {
  const [state, action, pending] = useActionState<AddBookState, FormData>(addBookByIsbn, {});
  const [isbn, setIsbn] = useState("");
  const [scanning, setScanning] = useState(false);

  const onDetected = useCallback((code: string) => {
    setIsbn(code);
    setScanning(false);
  }, []);

  return (
    <form action={action} className="space-y-4">
      {scanning ? (
        <BarcodeScanner onDetected={onDetected} onClose={() => setScanning(false)} />
      ) : (
        <button
          type="button"
          onClick={() => setScanning(true)}
          className="w-full rounded-xl border-2 border-dashed border-amber-600 py-6 font-semibold text-amber-800 dark:text-amber-300"
        >
          Scansiona il codice a barre
        </button>
      )}

      <label className="block">
        <span className="text-sm font-medium">ISBN</span>
        <input
          name="isbn"
          value={isbn}
          onChange={(e) => setIsbn(e.target.value)}
          inputMode="numeric"
          placeholder="978…"
          required
          className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 dark:border-stone-700 dark:bg-stone-900"
        />
      </label>

      <label className="block">
        <span className="text-sm font-medium">Dove lo metto?</span>
        <select
          name="status"
          defaultValue="to_read"
          className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 dark:border-stone-700 dark:bg-stone-900"
        >
          <option value="to_read">Da leggere</option>
          <option value="reading">Sto leggendo</option>
          <option value="read">Già letto</option>
        </select>
      </label>

      {state.error && <p className="text-sm text-red-700">{state.error}</p>}

      <button disabled={pending} className="w-full rounded-lg bg-amber-700 py-3 font-semibold text-white disabled:opacity-60">
        {pending ? "Cerco il libro…" : "Aggiungi alla libreria"}
      </button>
    </form>
  );
}
