import type { Metadata } from "next";
import { NuovaPassword } from "./NuovaPassword";

export const metadata: Metadata = { title: "Nuova password" };

export default function ReimpostaPage() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[400px] flex-col justify-center px-5">
      <NuovaPassword />
    </main>
  );
}
