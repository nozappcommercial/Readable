import { Suspense } from "react";
import type { Metadata } from "next";
import { LoginForm } from "./LoginForm";
import { BookSpine, Vano } from "@/ui/Scaffale";

export const metadata: Metadata = { title: "Accedi", description: "Accedi o crea il tuo account Readable." };

const DORSI = [
  { id: "a1", title: "Le stagioni del faro", authors: ["Irene Valli"], page_count: 320, height_cm: 21 },
  { id: "a2", title: "Mappe per perdersi", authors: ["Tommaso Ferri"], page_count: 180, height_cm: 19 },
  { id: "a3", title: "Il giardino d'inverno", authors: ["Clara Neri"], page_count: 540, height_cm: 23 },
  { id: "a4", title: "Cento lettere", authors: ["Ada Rossi"], page_count: 260, height_cm: 20 },
  { id: "a5", title: "Sale e ruggine", authors: ["Paolo Brera"], page_count: 410, height_cm: 22 },
].map((l) => ({ ...l, cover_url: null, cover_thumb_url: null }));

export default function LoginPage() {
  return (
    <main className="flex min-h-dvh items-center justify-center px-5 py-10 lg:bg-carta-bassa">
      <div className="flex w-full max-w-[400px] lg:max-w-[920px] lg:overflow-hidden lg:rounded-xl lg:bg-carta-alta lg:shadow-3">
        <div className="hidden flex-1 items-end bg-parete p-10 lg:flex" aria-hidden="true">
          <Vano className="w-full">
            {DORSI.map((d) => (
              <BookSpine key={d.id} libro={d} statico />
            ))}
          </Vano>
        </div>
        <div className="w-full lg:w-[440px] lg:p-10">
          <Suspense>
            <LoginForm />
          </Suspense>
        </div>
      </div>
    </main>
  );
}
