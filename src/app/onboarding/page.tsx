import type { Metadata } from "next";
import { OnboardingForm } from "@/modules/onboarding/components/OnboardingForm";

export const metadata: Metadata = { title: "Benvenuto" };

export default function OnboardingPage() {
  return (
    <main className="mx-auto max-w-lg px-6 py-12">
      <h1 className="mb-2 font-serif text-3xl font-semibold">Raccontaci cosa ti piace leggere</h1>
      <p className="mb-8 text-stone-600 dark:text-stone-400">Bastano trenta secondi: ci servono per consigliarti i libri giusti.</p>
      <OnboardingForm />
    </main>
  );
}
