import { Suspense } from "react";
import { utenteVeloce } from "@/modules/blog/queries";
import { LinkButton } from "@/ui/Button";
import { Marchio } from "@/ui/Marchio";
import { BookSpine, DorsoMancante, Vano } from "@/ui/Scaffale";

const DORSI = [
  { id: "n1", title: "Le stagioni del faro", authors: ["Irene Valli"], page_count: 320, height_cm: 21 },
  { id: "n2", title: "Mappe per perdersi", authors: ["Tommaso Ferri"], page_count: 180, height_cm: 19 },
  { id: "n3", title: "Cento lettere", authors: ["Ada Rossi"], page_count: 260, height_cm: 20 },
  { id: "n4", title: "Sale e ruggine", authors: ["Paolo Brera"], page_count: 410, height_cm: 22 },
].map((l) => ({ ...l, cover_url: null, cover_thumb_url: null }));

async function Ritorno() {
  const utente = await utenteVeloce();
  return utente ? <LinkButton href="/libreria">Torna alla libreria</LinkButton> : <LinkButton href="/">Torna alla home</LinkButton>;
}

/** §18.1 Pagina non trovata: scaffale con un dorso mancante. */
export default function NonTrovata() {
  return (
    <main className="mx-auto flex min-h-dvh max-w-[480px] flex-col justify-center px-5 py-10">
      <Marchio />
      <div aria-hidden="true" className="mt-10">
        <Vano altezza={170}>
          <BookSpine libro={DORSI[0]} statico />
          <BookSpine libro={DORSI[1]} statico />
          <DorsoMancante altezza={150} larghezza={34} />
          <BookSpine libro={DORSI[2]} statico />
          <BookSpine libro={DORSI[3]} statico />
        </Vano>
      </div>
      <p className="occhiello mt-10 text-ambra">Errore 404</p>
      <h1 className="mt-2 font-serif text-h1 font-semibold">Questa pagina non è sullo scaffale</h1>
      <p className="mt-3 text-inchiostro-2">Il link potrebbe essere sbagliato, oppure la pagina è stata spostata.</p>
      <div className="mt-8 flex flex-col gap-3">
        <Suspense fallback={<LinkButton href="/">Torna alla home</LinkButton>}>
          <Ritorno />
        </Suspense>
        <LinkButton href="/blog" variante="secondario">Vai al blog</LinkButton>
      </div>
    </main>
  );
}
