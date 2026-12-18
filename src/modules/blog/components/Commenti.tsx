import { LinkButton } from "@/ui/Button";
import { Avatar } from "@/ui/Varie";
import { getCommenti } from "../queries";
import type { Commento } from "../types";
import { EliminaCommento } from "./EliminaCommento";
import { FormCommento } from "./FormCommento";
import { TempoCommento } from "./TempoCommento";

/**
 * Commenti sotto l'articolo (larghi quanto il testo, 680 px): dal più vecchio, poi il modulo.
 * Senza account si leggono e c'è l'invito ad accedere; «Elimina» sui propri, e su tutti per l'admin.
 */
export async function SezioneCommenti({ postId, slug }: { postId: string; slug: string }) {
  const { commenti, utente, admin } = await getCommenti(postId);
  return <VistaCommenti postId={postId} slug={slug} commenti={commenti} utente={utente} admin={admin} />;
}

/** La sezione con i dati già caricati (usata anche dalle pagine di prova). */
export function VistaCommenti({ postId, slug, commenti, utente, admin }: { postId: string; slug: string; commenti: Commento[]; utente: string | null; admin: boolean }) {
  return (
    <section id="commenti" aria-labelledby="titolo-commenti" className="mt-16 max-w-[680px] scroll-mt-6 border-t border-linea pt-10">
      <h2 id="titolo-commenti" className="font-serif text-h2 font-semibold">
        Commenti{commenti.length > 0 && <span className="ml-2 text-inchiostro-3 tabular">{commenti.length}</span>}
      </h2>

      {commenti.length === 0 ? (
        <p className="mt-3 text-corpo text-inchiostro-2">{utente ? "Ancora nessun commento. Scrivi il primo." : "Ancora nessun commento."}</p>
      ) : (
        <ol className="mt-6 flex flex-col">
          {commenti.map((c) => (
            <VoceCommento key={c.id} commento={c} eliminabile={c.user_id === utente || admin} />
          ))}
        </ol>
      )}

      <div className="mt-8">
        {utente ? (
          <FormCommento postId={postId} />
        ) : (
          <div className="flex flex-wrap items-center gap-x-4 gap-y-3 rounded-lg border border-linea bg-carta-alta p-5">
            <p className="min-w-0 flex-1 text-corpo text-inchiostro-2">Accedi per dire la tua su questo articolo.</p>
            <LinkButton href={`/login?next=${encodeURIComponent(`/blog/${slug}#commenti`)}`} variante="secondario" piccolo>
              Accedi per commentare
            </LinkButton>
          </div>
        )}
      </div>
    </section>
  );
}

function VoceCommento({ commento: c, eliminabile }: { commento: Commento; eliminabile: boolean }) {
  return (
    <li className="flex gap-3 border-b border-linea py-5 first:pt-0 last:border-b-0">
      <Avatar nome={c.author_name} size={40} testo={15} className="shrink-0" />
      <div className="min-w-0 flex-1">
        <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-piccolo">
          <span className="font-semibold text-inchiostro">{c.author_name}</span>
          {c.author_staff && <span className="rounded-pulsante bg-ambra-tenue px-2 py-0.5 text-didascalia font-semibold text-ambra">Redazione</span>}
          <span aria-hidden="true" className="text-inchiostro-3">·</span>
          <TempoCommento iso={c.created_at} />
        </p>
        <p className="mt-1.5 whitespace-pre-line break-words text-corpo text-inchiostro">{c.body}</p>
        {eliminabile && <EliminaCommento id={c.id} />}
      </div>
    </li>
  );
}

export function ScheletroCommenti() {
  return (
    <div aria-hidden="true" className="mt-16 max-w-[680px] border-t border-linea pt-10">
      <div className="scheletro h-8 w-40 rounded-sm" />
      <div className="scheletro mt-6 h-16 w-full rounded-sm" />
    </div>
  );
}
