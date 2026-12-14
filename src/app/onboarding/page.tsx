import { Suspense } from "react";
import type { Metadata } from "next";
import { richiediUtente } from "@/core/auth";
import { getGusti } from "@/modules/onboarding/queries";
import { Onboarding } from "@/modules/onboarding/components/Onboarding";

export const metadata: Metadata = { title: "I tuoi gusti" };

async function Contenuto() {
  await richiediUtente();
  return <Onboarding iniziali={await getGusti()} />;
}

export default function OnboardingPage() {
  return (
    <Suspense>
      <Contenuto />
    </Suspense>
  );
}
