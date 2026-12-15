"use client";

import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import { useRef, useState, useTransition } from "react";
import { Button, IconButton, cx } from "@/ui/Button";
import { TextArea } from "@/ui/Campi";
import { IconaIndietro } from "@/ui/icone";
import { Dialog } from "@/ui/Modale";
import { Badge } from "@/ui/Stato";
import { useToast } from "@/ui/Toast";
import { EmptyState } from "@/ui/Varie";
import { fa, minutiDiLettura } from "@/lib/formato";
import { approva, rimandaIndietro } from "@/modules/redazione/actions";
import type { ArticoloRedazione, LibroDaCitare } from "@/modules/redazione/types";

/** Coda (340 px) + area di lettura con «Rimanda indietro» e «Approva e pubblica». */
export function Approvazioni({ coda, libri, corpi }: { coda: ArticoloRedazione[]; libri: LibroDaCitare[]; corpi: Record<string, React.ReactNode> }) {
  const router = useRouter();
  const params = useSearchParams();
  const toast = useToast();
  const scelto = coda.find((a) => a.id === params.get("id")) ?? null;
  const attivo = scelto ?? coda[0] ?? null;
  const [rimanda, setRimanda] = useState(false);
  const [pending, start] = useTransition();

  const vai = (id: string | null) => router.replace(id ? `/admin?id=${id}` : "/admin", { scroll: false });

  if (coda.length === 0) {
    return (
      <EmptyState
        titolo="Nessun articolo da approvare"
        testo="Quando un editor invia un articolo, lo trovi qui. Gli autori ricevono l'esito appena decidi."
      />
    );
  }

  const prossimo = (id: string) => {
    const i = coda.findIndex((a) => a.id === id);
    return coda[i + 1]?.id ?? coda[i - 1]?.id ?? null;
  };

  function pubblica(a: ArticoloRedazione) {
    start(async () => {
      const r = await approva(a.id);
      if (!r.ok) return toast({ testo: "Non riusciamo a salvare. Controlla la connessione.", tipo: "errore", azione: { etichetta: "Riprova", onClick: () => pubblica(a) } });
      toast({ testo: "Pubblicato. È online nel blog.", azione: { etichetta: "Vedi", onClick: () => router.push(`/blog/${r.slug}`) } });
      vai(prossimo(a.id));
    });
  }

  return (
    <div className="lg:flex lg:gap-8">
      {/* Coda */}
      <section aria-labelledby="titolo-coda" className={cx("lg:w-[340px] lg:shrink-0", scelto && "hidden lg:block")}>
        <h1 id="titolo-coda" className="text-[28px] font-semibold leading-[34px]">
          Da approvare <span className="text-inchiostro-3 tabular">{coda.length}</span>
        </h1>
        <p className="mt-1 text-piccolo text-inchiostro-2">In ordine di invio, il più vecchio in fondo.</p>
        <ul className="mt-4 flex flex-col gap-2">
          {coda.map((a) => {
            const on = attivo?.id === a.id;
            return (
              <li key={a.id}>
                <Link
                  href={`/admin?id=${a.id}`}
                  scroll={false}
                  replace
                  aria-current={on ? "true" : undefined}
                  className={cx("block rounded-m border-[1.5px] bg-carta-alta p-4 hover:border-linea-forte", on ? "border-ambra" : "border-linea")}
                >
                  <p className="font-semibold leading-5">{a.title}</p>
                  <p className="mt-1 text-didascalia text-inchiostro-2">
                    {a.author_name ?? "Autore"} · inviato {a.submitted_at ? fa(a.submitted_at) : ""}
                  </p>
                  {a.tags[0] && <Badge className="mt-2">{a.tags[0]}</Badge>}
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      {/* Lettura */}
      {attivo && (
        <section aria-label="Articolo da approvare" className={cx("min-w-0 flex-1", !scelto && "hidden lg:block")}>
          <div className="sticky top-16 z-10 -mx-4 flex flex-wrap items-center gap-3 border-b border-linea bg-carta/95 px-4 py-3 backdrop-blur lg:mx-0 lg:rounded-m lg:border lg:px-4">
            <IconButton aria-label="Indietro" className="lg:hidden" onClick={() => vai(null)}>
              <IconaIndietro />
            </IconButton>
            <p className="flex-1 text-piccolo text-inchiostro-2">
              {attivo.author_name ?? "Autore"} · inviato {attivo.submitted_at ? fa(attivo.submitted_at) : ""}
              {attivo.reviewed_by ? " · seconda revisione" : ""}
            </p>
            <Button variante="secondario" piccolo onClick={() => setRimanda(true)}>
              Rimanda indietro
            </Button>
            <Button piccolo loading={pending} onClick={() => pubblica(attivo)}>
              Approva e pubblica
            </Button>
          </div>
          <article className="mx-auto max-w-[760px] py-8">
            <p className="occhiello text-ambra">{[attivo.tags[0], `${minutiDiLettura(attivo.content)} minuti di lettura`].filter(Boolean).join(" · ")}</p>
            <h2 className="mt-3 font-serif font-semibold leading-[1.08]" style={{ fontSize: "clamp(32px, 4vw, 52px)" }}>
              {attivo.title}
            </h2>
            {attivo.excerpt && <p className="mt-4 font-serif text-[21px] leading-[32px] text-inchiostro-2">{attivo.excerpt}</p>}
            {attivo.cover_url && (
              // eslint-disable-next-line @next/next/no-img-element
              <img src={attivo.cover_url} alt={attivo.title} className="mt-6 aspect-[16/7] w-full rounded-lg object-cover" />
            )}
            <div className="mt-8">{corpi[attivo.id]}</div>
            {(attivo.book_ids ?? []).length > 0 && (
              <div className="mt-8 border-t border-linea pt-6">
                <h3 className="text-piccolo font-semibold text-inchiostro-2">Libri citati</h3>
                <div className="mt-2 flex flex-wrap gap-1.5">
                  {libri.filter((l) => attivo.book_ids.includes(l.id)).map((l) => (
                    <Badge key={l.id}>{l.title}</Badge>
                  ))}
                </div>
              </div>
            )}
          </article>
          {rimanda && (
            <DialogoRimanda
              articolo={attivo}
              onChiudi={() => setRimanda(false)}
              onFatto={() => {
                setRimanda(false);
                toast({ testo: `Rimandato a ${attivo.author_name ?? "l'autore"}.` });
                vai(prossimo(attivo.id));
              }}
            />
          )}
        </section>
      )}
    </div>
  );
}

function DialogoRimanda({ articolo, onChiudi, onFatto }: { articolo: ArticoloRedazione; onChiudi: () => void; onFatto: () => void }) {
  const autore = articolo.author_name ?? "l'autore";
  const [nota, setNota] = useState("");
  const [errore, setErrore] = useState<string | null>(null);
  const [pending, start] = useTransition();
  const campo = useRef<HTMLTextAreaElement>(null);
  return (
    <Dialog
      aperto
      onChiudi={onChiudi}
      titolo={`Rimanda indietro a ${autore}`}
      focusIniziale={campo}
      larghezza={520}
      azioni={
        <>
          <Button variante="secondario" onClick={onChiudi}>Annulla</Button>
          <Button
            loading={pending}
            onClick={() => {
              if (!nota.trim()) {
                setErrore("Scrivi una nota per l'autore.");
                campo.current?.focus();
                return;
              }
              start(async () => {
                const r = await rimandaIndietro(articolo.id, nota);
                if (!r.ok) return setErrore(r.errore);
                onFatto();
              });
            }}
          >
            Rimanda indietro
          </Button>
        </>
      }
    >
      <TextArea
        ref={campo}
        etichetta="Nota per l'autore"
        value={nota}
        required
        onChange={(e) => {
          setNota(e.target.value);
          setErrore(null);
        }}
        errore={errore}
        aiuto={`Obbligatoria. ${autore} la vedrà in cima all'editor.`}
      />
    </Dialog>
  );
}
