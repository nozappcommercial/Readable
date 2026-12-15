"use client";

import Image from "next/image";
import { useRouter } from "next/navigation";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { EditorContent, useEditor, useEditorState } from "@tiptap/react";
import StarterKit from "@tiptap/starter-kit";
import { Button, IconButton, cx } from "@/ui/Button";
import { TextField } from "@/ui/Campi";
import { Chip } from "@/ui/Chip";
import { BookCover } from "@/ui/Copertine";
import {
  IconaAvviso,
  IconaCerca,
  IconaChiudi,
  IconaCitazione,
  IconaCorsivo,
  IconaElenco,
  IconaGrassetto,
  IconaImmagine,
  IconaLibroAperto,
  IconaLink,
} from "@/ui/icone";
import { Dialog } from "@/ui/Modale";
import { useToast } from "@/ui/Toast";
import { Card } from "@/ui/Varie";
import { createClient } from "@/lib/supabase/client";
import { contaParole, fa } from "@/lib/formato";
import { GENERI } from "@/modules/onboarding/constants";
import { cercaLibroDaCitare, inviaArticolo, salvaBozza, type DatiArticolo } from "../actions";
import { cancellaLocale, leggiLocale, salvaLocale } from "../bozzaLocale";
import { LibroCitato, titoliCitati } from "../libroCitato";
import type { ArticoloRedazione, LibroDaCitare } from "../types";
import { StatoArticoloBadge } from "./StatoArticoloBadge";

type Errori = Partial<Record<"titolo" | "sommario" | "testo" | "generi", string>>;

export function EditorArticolo({
  articolo,
  libriIniziali,
  autoreId,
  nota,
}: {
  articolo: ArticoloRedazione | null;
  libriIniziali: LibroDaCitare[];
  autoreId: string;
  nota: { admin: string | null; quando: string } | null;
}) {
  const router = useRouter();
  const toast = useToast();
  const stato = articolo?.status ?? "draft";
  const modificabile = stato === "draft" || stato === "rejected";
  const [id, setId] = useState<string | null>(articolo?.id ?? null);
  const [titolo, setTitolo] = useState(articolo?.title ?? "");
  const [sommario, setSommario] = useState(articolo?.excerpt ?? "");
  const [copertina, setCopertina] = useState<string | null>(articolo?.cover_url ?? null);
  const [generi, setGeneri] = useState<string[]>(articolo?.tags ?? []);
  const [libri, setLibri] = useState<LibroDaCitare[]>(libriIniziali);
  const [salvatoAlle, setSalvatoAlle] = useState<string | null>(articolo ? new Date(articolo.updated_at).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }) : null);
  const [errori, setErrori] = useState<Errori>({});
  const [sporco, setSporco] = useState(0);
  const [cercaLibro, setCercaLibro] = useState(false);
  const [link, setLink] = useState(false);
  const [salvando, startSalva] = useTransition();
  const [inviando, startInvia] = useTransition();
  const chiaveLocale = `bozza-${articolo?.id ?? "nuovo"}`;

  libriIniziali.forEach((l) => l.isbn13 && titoliCitati.set(l.isbn13, l.title));

  const editor = useEditor({
    immediatelyRender: false,
    editable: modificabile,
    extensions: [
      StarterKit.configure({
        heading: { levels: [2] },
        codeBlock: false,
        code: false,
        strike: false,
        underline: false,
        horizontalRule: false,
        link: { openOnClick: false, autolink: true, HTMLAttributes: { rel: "noopener noreferrer" } },
      }),
      LibroCitato,
    ],
    content: articolo?.content ?? "",
    editorProps: {
      attributes: {
        class: "prosa min-h-[360px] max-w-[760px] outline-none !text-[18px] !leading-[29px]",
        "aria-label": "Testo",
        "aria-multiline": "true",
        role: "textbox",
      },
      handleKeyDown: (_v, e) => {
        if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "k") {
          e.preventDefault();
          setLink(true);
          return true;
        }
        return false;
      },
    },
    onUpdate: () => setSporco((n) => n + 1),
  });

  const stats = useEditorState({
    editor,
    selector: ({ editor: e }) => ({
      parole: e ? contaParole(e.getHTML()) : 0,
      h2: e?.isActive("heading", { level: 2 }) ?? false,
      b: e?.isActive("bold") ?? false,
      i: e?.isActive("italic") ?? false,
      a: e?.isActive("link") ?? false,
      ul: e?.isActive("bulletList") ?? false,
      q: e?.isActive("blockquote") ?? false,
    }),
  });

  const dati = useCallback(
    (): DatiArticolo => ({ id, title: titolo, excerpt: sommario, content: editor?.getHTML() ?? "", cover_url: copertina, tags: generi, book_ids: libri.map((l) => l.id) }),
    [id, titolo, sommario, editor, copertina, generi, libri],
  );

  const salva = useCallback(
    (manuale = false) => {
      if (!modificabile) return;
      const d = dati();
      startSalva(async () => {
        const r = await salvaBozza(d).catch(() => ({ ok: false as const, errore: "rete" }));
        if (!r.ok) {
          await salvaLocale(chiaveLocale, d);
          toast({ testo: "Bozza non salvata: sei offline. La teniamo su questo dispositivo e riproviamo.", tipo: "errore", azione: { etichetta: "Riprova ora", onClick: () => salva(true) } });
          return;
        }
        await cancellaLocale(chiaveLocale);
        setSalvatoAlle(new Date(r.salvato).toLocaleTimeString("it-IT", { hour: "2-digit", minute: "2-digit" }));
        if (!id) {
          setId(r.id);
          window.history.replaceState(null, "", `/redazione/${r.id}`);
        }
        if (manuale) toast({ testo: "Bozza salvata." });
      });
    },
    [dati, modificabile, chiaveLocale, toast, id],
  );

  // Autosalvataggio 2 s dopo l'ultima modifica.
  useEffect(() => {
    if (!sporco || !modificabile) return;
    const t = setTimeout(() => salva(), 2000);
    return () => clearTimeout(t);
  }, [sporco, modificabile, salva]);

  // Copia locale rimasta da una sessione offline: la riprendiamo.
  useEffect(() => {
    if (!modificabile || !editor) return;
    leggiLocale<DatiArticolo>(chiaveLocale).then((c) => {
      if (!c || (articolo && c.quando < new Date(articolo.updated_at).getTime())) return;
      setTitolo(c.dati.title);
      setSommario(c.dati.excerpt);
      setGeneri(c.dati.tags);
      setCopertina(c.dati.cover_url);
      editor.commands.setContent(c.dati.content);
      setSporco((n) => n + 1);
      toast({ testo: "Abbiamo ripreso la copia salvata su questo dispositivo." });
    });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [editor]);

  const tocca = () => setSporco((n) => n + 1);

  function invia() {
    const d = dati();
    startInvia(async () => {
      const r = await inviaArticolo(d).catch(() => ({ ok: false as const, errori: {}, rete: true }));
      if (r.ok) {
        await cancellaLocale(chiaveLocale);
        router.push("/redazione");
        return;
      }
      if ("rete" in r && r.rete) {
        await salvaLocale(chiaveLocale, d);
        toast({ testo: "Bozza non salvata: sei offline. La teniamo su questo dispositivo e riproviamo.", tipo: "errore", azione: { etichetta: "Riprova ora", onClick: invia } });
        return;
      }
      const err = r.errori as Errori;
      setErrori(err);
      toast({ testo: "Completa titolo, sommario, testo e genere prima di inviare.", tipo: "errore" });
      const primo = (["titolo", "sommario", "testo", "generi"] as const).find((k) => err[k]);
      if (primo === "testo") editor?.commands.focus();
      else if (primo) document.getElementById(`campo-${primo}`)?.focus();
    });
  }

  function aggiungiLibro(l: LibroDaCitare, inTesto: boolean) {
    if (l.isbn13) titoliCitati.set(l.isbn13, l.title);
    setLibri((x) => (x.some((y) => y.id === l.id) ? x : [...x, l]));
    if (inTesto && l.isbn13) editor?.chain().focus().insertContent({ type: "citedBook", attrs: { isbn: l.isbn13 } }).run();
    tocca();
  }

  const minuti = Math.max(1, Math.ceil((stats?.parole ?? 0) / 200));
  const comando = (attivo: boolean | undefined, etichetta: string, icona: React.ReactNode, azione: () => void, scorciatoia?: string) => (
    <button
      type="button"
      aria-label={etichetta}
      aria-pressed={attivo}
      aria-keyshortcuts={scorciatoia}
      title={scorciatoia ? `${etichetta} (${scorciatoia.replace("Meta", "⌘")})` : etichetta}
      onClick={azione}
      disabled={!modificabile}
      className={cx("flex size-11 items-center justify-center rounded-sm text-inchiostro-2 hover:bg-carta-bassa hover:text-inchiostro disabled:opacity-40", attivo && "bg-carta-bassa text-inchiostro")}
    >
      {icona}
    </button>
  );

  return (
    <div className="flex flex-wrap gap-8">
      <div className="min-w-0 flex-[999_1_560px]">
        {stato === "rejected" && articolo?.review_note && (
          <div role="note" className="mb-6 rounded-m border border-errore/30 bg-errore-tenue p-4">
            <p className="flex items-center gap-2 font-semibold text-errore">
              <IconaAvviso size={18} /> Rimandato indietro · nota dell&apos;admin
            </p>
            <p className="mt-2 font-serif text-[17px]">«{articolo.review_note}»</p>
            {nota && <p className="mt-2 text-didascalia text-inchiostro-2">{[nota.admin, fa(nota.quando)].filter(Boolean).join(" · ")}</p>}
          </div>
        )}
        {!modificabile && (
          <p className="mb-6 rounded-m bg-daleggere-tenue p-3 text-piccolo text-daleggere">
            {stato === "submitted" ? "Inviato: è in attesa dell'approvazione di un admin. Puoi leggerlo ma non modificarlo." : "Pubblicato: è online nel blog."}
          </p>
        )}

        <label htmlFor="campo-titolo" className="sr-only">Titolo</label>
        <input
          id="campo-titolo"
          value={titolo}
          readOnly={!modificabile}
          onChange={(e) => {
            setTitolo(e.target.value);
            setErrori((x) => ({ ...x, titolo: undefined }));
            tocca();
          }}
          placeholder="Titolo"
          aria-invalid={!!errori.titolo || undefined}
          aria-describedby={errori.titolo ? "errore-titolo" : undefined}
          className={cx("h-16 w-full border-b-[1.5px] bg-transparent font-serif text-[30px] font-semibold leading-[38px] outline-none placeholder:text-linea-forte focus:border-ambra", errori.titolo ? "border-errore" : "border-linea")}
        />
        {errori.titolo && <p id="errore-titolo" className="mt-1 text-piccolo text-errore">{errori.titolo}</p>}

        <div className="mt-4">
          <label htmlFor="campo-sommario" className="mb-1.5 block text-piccolo font-semibold">Sommario</label>
          <textarea
            id="campo-sommario"
            value={sommario}
            readOnly={!modificabile}
            maxLength={200}
            rows={2}
            onChange={(e) => {
              setSommario(e.target.value);
              setErrori((x) => ({ ...x, sommario: undefined }));
              tocca();
            }}
            aria-invalid={!!errori.sommario || undefined}
            aria-describedby="aiuto-sommario"
            className={cx("w-full rounded-m border-[1.5px] bg-carta-alta px-4 py-3 font-serif text-[17px] leading-[26px] outline-none focus:border-ambra focus:ring-[3px] focus:ring-ambra-tenue", errori.sommario ? "border-errore" : "border-linea-forte")}
          />
          <p id="aiuto-sommario" className={cx("mt-1 text-didascalia", errori.sommario ? "text-errore" : "text-inchiostro-3")}>
            {errori.sommario ? `${errori.sommario} ` : ""}Compare nell&apos;elenco del blog e nelle anteprime. {sommario.length} di 200 caratteri.
          </p>
        </div>

        <div className="mt-6">
          <div role="toolbar" aria-label="Formattazione del testo" className="sticky top-16 z-10 flex flex-wrap items-center gap-0.5 rounded-m border border-linea bg-carta-alta p-1 shadow-1">
            {comando(stats?.h2, "Titoletto", <span className="text-piccolo font-bold">H2</span>, () => editor?.chain().focus().toggleHeading({ level: 2 }).run())}
            {comando(stats?.b, "Grassetto", <IconaGrassetto size={20} />, () => editor?.chain().focus().toggleBold().run(), "Meta+B")}
            {comando(stats?.i, "Corsivo", <IconaCorsivo size={20} />, () => editor?.chain().focus().toggleItalic().run(), "Meta+I")}
            {comando(stats?.a, "Link", <IconaLink size={20} />, () => setLink(true), "Meta+K")}
            {comando(stats?.ul, "Elenco", <IconaElenco size={20} />, () => editor?.chain().focus().toggleBulletList().run())}
            {comando(stats?.q, "Citazione", <IconaCitazione size={20} />, () => editor?.chain().focus().toggleBlockquote().run())}
            <button
              type="button"
              onClick={() => setCercaLibro(true)}
              disabled={!modificabile}
              className="ml-1 inline-flex h-11 items-center gap-1.5 rounded-sm px-3 text-piccolo font-semibold text-ambra hover:bg-ambra-tenue disabled:opacity-40"
            >
              <IconaLibroAperto size={18} /> Inserisci un libro
            </button>
            <span className="ml-auto px-2 text-didascalia text-inchiostro-3 tabular" aria-live="polite">
              {stats?.parole ?? 0} parole · {minuti} min
            </span>
          </div>
          <div className={cx("mt-4 rounded-m border-[1.5px] bg-carta-alta px-5 py-4", errori.testo ? "border-errore" : "border-transparent")}>
            <EditorContent editor={editor} />
          </div>
          {errori.testo && <p className="mt-1 text-piccolo text-errore">{errori.testo}</p>}
        </div>
      </div>

      {/* Pannello */}
      <aside className="flex min-w-[300px] flex-[1_1_300px] flex-col gap-4 lg:max-w-[360px]">
        <Card className="p-4">
          <h2 className="text-piccolo font-semibold text-inchiostro-2">Stato</h2>
          <div className="mt-2 flex items-center gap-2">
            <StatoArticoloBadge stato={stato} />
            <p role="status" className="text-didascalia text-inchiostro-3">
              {salvando ? "Salvo…" : salvatoAlle ? `Salvato alle ${salvatoAlle}` : "Non ancora salvato"}
            </p>
          </div>
          {modificabile && (
            <div className="mt-4 flex flex-col gap-2">
              <Button variante="secondario" piccolo onClick={() => salva(true)} loading={salvando}>
                Salva bozza
              </Button>
              <Button piccolo onClick={invia} loading={inviando}>
                Invia per approvazione
              </Button>
            </div>
          )}
        </Card>

        <Copertina url={copertina} autoreId={autoreId} modificabile={modificabile} onCambia={(u) => { setCopertina(u); tocca(); }} />

        <Card className="p-4">
          <h2 id="campo-generi-titolo" className="text-piccolo font-semibold text-inchiostro-2">Generi</h2>
          <div id="campo-generi" tabIndex={-1} role="group" aria-labelledby="campo-generi-titolo" className="mt-2 flex flex-wrap gap-1.5 outline-none">
            {GENERI.map((g) => {
              const sel = generi.includes(g);
              return (
                <Chip
                  key={g}
                  selezionato={sel}
                  disabled={!modificabile}
                  className="!h-11 !px-3 !text-didascalia"
                  onClick={() => {
                    setGeneri(sel ? generi.filter((x) => x !== g) : [...generi, g]);
                    setErrori((x) => ({ ...x, generi: undefined }));
                    tocca();
                  }}
                >
                  {g}
                </Chip>
              );
            })}
          </div>
          {errori.generi && <p className="mt-2 text-piccolo text-errore">{errori.generi}</p>}
        </Card>

        <Card className="p-4">
          <h2 className="text-piccolo font-semibold text-inchiostro-2">Libri citati · {libri.length}</h2>
          {modificabile && <RicercaLibro onScegli={(l) => aggiungiLibro(l, false)} />}
          <ul className="mt-3 flex flex-col gap-2">
            {libri.map((l) => (
              <li key={l.id} className="flex items-center gap-3">
                <BookCover libro={l} larghezza={32} className="w-8 shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-piccolo font-semibold">{l.title}</span>
                  <span className="block truncate text-didascalia text-inchiostro-3">{l.authors.join(", ")}</span>
                </span>
                {modificabile && (
                  <IconButton aria-label={`Togli ${l.title}`} onClick={() => { setLibri(libri.filter((x) => x.id !== l.id)); tocca(); }}>
                    <IconaChiudi size={18} />
                  </IconButton>
                )}
              </li>
            ))}
          </ul>
        </Card>
      </aside>

      <Dialog aperto={cercaLibro} onChiudi={() => setCercaLibro(false)} titolo="Inserisci un libro" larghezza={520}>
        <RicercaLibro
          autofocus
          onScegli={(l) => {
            aggiungiLibro(l, true);
            setCercaLibro(false);
          }}
        />
      </Dialog>
      <FoglioLink
        aperto={link}
        iniziale={(editor?.getAttributes("link").href as string | undefined) ?? ""}
        onChiudi={() => setLink(false)}
        onSalva={(href) => {
          const c = editor?.chain().focus().extendMarkRange("link");
          if (!href) c?.unsetLink().run();
          else c?.setLink({ href: /^https?:|^mailto:/.test(href) ? href : `https://${href}` }).run();
          setLink(false);
        }}
      />
    </div>
  );
}

function RicercaLibro({ onScegli, autofocus }: { onScegli: (l: LibroDaCitare) => void; autofocus?: boolean }) {
  const [q, setQ] = useState("");
  const [risultati, setRisultati] = useState<LibroDaCitare[] | null>(null);
  const [cerco, setCerco] = useState(false);
  const turno = useRef(0);
  useEffect(() => {
    if (q.trim().length < 2) {
      queueMicrotask(() => setRisultati(null));
      return;
    }
    const mio = ++turno.current;
    const t = setTimeout(async () => {
      setCerco(true);
      const r = await cercaLibroDaCitare(q).catch(() => []);
      if (mio !== turno.current) return;
      setRisultati(r);
      setCerco(false);
    }, 300);
    return () => clearTimeout(t);
  }, [q]);
  return (
    <div className="mt-2">
      <div className="relative">
        <IconaCerca size={18} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-inchiostro-3" />
        <label className="sr-only" htmlFor={autofocus ? "cerca-libro-dialogo" : "cerca-libro"}>Cerca per titolo o ISBN</label>
        <input
          id={autofocus ? "cerca-libro-dialogo" : "cerca-libro"}
          data-autofocus={autofocus || undefined}
          type="search"
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Cerca per titolo o ISBN"
          className="h-11 w-full rounded-m border-[1.5px] border-linea-forte bg-carta-alta pl-10 pr-3 text-piccolo outline-none focus:border-ambra"
        />
      </div>
      <div aria-live="polite">
        {cerco && <p role="status" className="mt-2 text-didascalia text-inchiostro-2">Cerco…</p>}
        {risultati && !cerco && risultati.length === 0 && <p className="mt-2 text-didascalia text-inchiostro-2">Nessun libro trovato. Prova con l&apos;ISBN.</p>}
        {risultati && risultati.length > 0 && (
          <ul className="mt-2 max-h-72 divide-y divide-linea overflow-y-auto">
            {risultati.map((l) => (
              <li key={l.id}>
                <button type="button" onClick={() => onScegli(l)} className="flex min-h-14 w-full items-center gap-3 py-2 text-left hover:bg-carta-bassa">
                  <BookCover libro={l} larghezza={28} className="w-7 shrink-0" />
                  <span className="min-w-0 flex-1">
                    <span className="block truncate text-piccolo font-semibold">{l.title}</span>
                    <span className="block truncate text-didascalia text-inchiostro-3">{l.authors.join(", ")}</span>
                  </span>
                </button>
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}

/** Copertina 16:9: upload su Supabase Storage (articoli/), JPG o PNG, almeno 1600 px. */
function Copertina({ url, autoreId, modificabile, onCambia }: { url: string | null; autoreId: string; modificabile: boolean; onCambia: (u: string) => void }) {
  const toast = useToast();
  const input = useRef<HTMLInputElement>(null);
  const [caricando, setCaricando] = useState(false);
  const [errore, setErrore] = useState<string | null>(null);

  async function scegli(file: File) {
    setErrore(null);
    if (!/^image\/(jpeg|png)$/.test(file.type)) return setErrore("Usa un'immagine JPG o PNG.");
    const larghezza = await new Promise<number>((ok) => {
      const img = new window.Image();
      img.onload = () => ok(img.naturalWidth);
      img.onerror = () => ok(0);
      img.src = URL.createObjectURL(file);
    });
    if (larghezza < 1600) return setErrore("L'immagine è troppo piccola: servono almeno 1600 px di larghezza.");
    setCaricando(true);
    const supabase = createClient();
    const percorso = `${autoreId}/${Date.now()}.${file.type === "image/png" ? "png" : "jpg"}`;
    const { error } = await supabase.storage.from("articoli").upload(percorso, file, { contentType: file.type, upsert: false });
    setCaricando(false);
    if (error) return toast({ testo: "Non riusciamo a caricare l'immagine. Controlla la connessione.", tipo: "errore" });
    onCambia(supabase.storage.from("articoli").getPublicUrl(percorso).data.publicUrl);
  }

  return (
    <Card className="p-4">
      <h2 className="text-piccolo font-semibold text-inchiostro-2">Copertina</h2>
      <div className="relative mt-2 aspect-video overflow-hidden rounded-m bg-carta-bassa">
        {url ? (
          <Image src={url} alt="Copertina dell'articolo" fill sizes="360px" className="object-cover" />
        ) : (
          <div className="flex size-full items-center justify-center text-inchiostro-3" aria-hidden="true">
            <IconaImmagine size={32} />
          </div>
        )}
      </div>
      {modificabile && (
        <>
          <input ref={input} type="file" accept="image/jpeg,image/png" className="sr-only" tabIndex={-1} onChange={(e) => e.target.files?.[0] && scegli(e.target.files[0])} aria-hidden="true" />
          <Button variante="secondario" piccolo largo className="mt-3" loading={caricando} onClick={() => input.current?.click()}>
            {url ? "Cambia immagine" : "Carica immagine"}
          </Button>
        </>
      )}
      <p className={cx("mt-2 text-didascalia", errore ? "text-errore" : "text-inchiostro-3")}>{errore ?? "JPG o PNG, almeno 1600 px di larghezza."}</p>
    </Card>
  );
}

function FoglioLink({ aperto, iniziale, onChiudi, onSalva }: { aperto: boolean; iniziale: string; onChiudi: () => void; onSalva: (href: string) => void }) {
  const [href, setHref] = useState(iniziale);
  useEffect(() => {
    if (aperto) queueMicrotask(() => setHref(iniziale));
  }, [aperto, iniziale]);
  return (
    <Dialog aperto={aperto} onChiudi={onChiudi} titolo="Link" larghezza={440}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          onSalva(href.trim());
        }}
      >
        <TextField etichetta="Indirizzo" type="url" value={href} onChange={(e) => setHref(e.target.value)} placeholder="https://" data-autofocus />
        <div className="mt-5 flex justify-end gap-2">
          {iniziale && (
            <Button variante="testo" onClick={() => onSalva("")}>
              Togli il link
            </Button>
          )}
          <Button type="submit">Salva il link</Button>
        </div>
      </form>
    </Dialog>
  );
}
