"use client";

import { useState } from "react";
import { saveOnboarding } from "../actions";
import { GENRES } from "../constants";

const field = "mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 dark:border-stone-700 dark:bg-stone-900";

/** Onboarding in tre passi: generi, autori e libri amati, obiettivo. */
export function OnboardingForm() {
  const [step, setStep] = useState(0);

  return (
    <form action={saveOnboarding} className="space-y-6">
      <p className="text-sm text-stone-500">Passo {step + 1} di 3</p>

      <fieldset className={step === 0 ? "" : "hidden"}>
        <legend className="mb-3 font-serif text-xl">Quali generi ami?</legend>
        <div className="flex flex-wrap gap-2">
          {GENRES.map((g) => (
            <label key={g} className="cursor-pointer">
              <input type="checkbox" name="genres" value={g} className="peer sr-only" />
              <span className="inline-block rounded-full border border-stone-300 px-3 py-1.5 text-sm capitalize peer-checked:border-amber-700 peer-checked:bg-amber-100 peer-checked:text-amber-900 dark:border-stone-700">
                {g}
              </span>
            </label>
          ))}
        </div>
      </fieldset>

      <fieldset className={step === 1 ? "space-y-4" : "hidden"}>
        <legend className="mb-3 font-serif text-xl">Autori e libri del cuore</legend>
        <label className="block">
          <span className="text-sm font-medium">Autori preferiti (separati da virgola)</span>
          <input name="authors" className={field} placeholder="Elena Ferrante, Italo Calvino" />
        </label>
        <label className="block">
          <span className="text-sm font-medium">Libri che hai amato</span>
          <input name="loved_books" className={field} placeholder="Il nome della rosa, …" />
        </label>
      </fieldset>

      <fieldset className={step === 2 ? "" : "hidden"}>
        <legend className="mb-3 font-serif text-xl">Quanti libri vuoi leggere quest&apos;anno?</legend>
        <input name="yearly_goal" type="number" min={1} max={365} className={field} placeholder="12" />
      </fieldset>

      <div className="flex justify-between">
        {step > 0 ? (
          <button type="button" onClick={() => setStep(step - 1)} className="underline">Indietro</button>
        ) : <span />}
        {step < 2 ? (
          <button type="button" onClick={() => setStep(step + 1)} className="rounded-lg bg-amber-700 px-5 py-2 font-semibold text-white">Avanti</button>
        ) : (
          <button className="rounded-lg bg-amber-700 px-5 py-2 font-semibold text-white">Vai alla mia libreria</button>
        )}
      </div>
      <button className="block w-full text-center text-sm text-stone-500 underline">Salta per ora</button>
    </form>
  );
}
