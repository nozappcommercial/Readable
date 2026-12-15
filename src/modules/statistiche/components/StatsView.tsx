"use client";

import Link from "next/link";
import { useMemo, useState } from "react";
import { Button, cx } from "@/ui/Button";
import { BookCover } from "@/ui/Copertine";
import { IconaCalendario, IconaLibroAperto, IconaOrologio, IconaPagine, IconaPiu } from "@/ui/icone";
import { Segmented } from "@/ui/Segmented";
import { DodiciLune, libriPerMese } from "@/ui/luna/DodiciLune";
import { Card, EmptyState } from "@/ui/Varie";
import { INIZIALI_MESI, MESI, dataBreve, numero } from "@/lib/formato";
import { FoglioSessione, type LibroSessione } from "@/modules/libro/components/FoglioSessione";
import type { DatiStatistiche } from "../queries";
import { generiLeggibili } from "@/lib/generi";

type Periodo = "corrente" | "precedente" | "sempre";

export function StatsView({ dati, oggi, libriSessione }: { dati: DatiStatistiche; oggi: string; libriSessione: LibroSessione[] }) {
  const ora = new Date(`${oggi}T12:00:00`);
  const annoCorrente = ora.getFullYear();
  const [periodo, setPeriodo] = useState<Periodo>("corrente");
  const [foglio, setFoglio] = useState(false);
  const annoScelto = periodo === "precedente" ? annoCorrente - 1 : annoCorrente;
  const nelPeriodo = (data: string | null) => !!data && (periodo === "sempre" || data.startsWith(String(annoScelto)));

  // Un libro letto conta tutte le sue pagine: quelle non registrate nelle sessioni valgono il giorno in cui l'hai finito.
  const completamenti = useMemo(() => {
    const registrate = new Map<string, number>();
    dati.sessioni.forEach((s) => registrate.set(s.libroUtenteId, (registrate.get(s.libroUtenteId) ?? 0) + (s.pages ?? 0)));
    return dati.libri
      .filter((l) => l.status === "read" && l.finished_at && l.pagine)
      .map((l) => ({ data: l.finished_at!, pagine: Math.max(0, l.pagine! - (registrate.get(l.id) ?? 0)) }))
      .filter((c) => c.pagine > 0);
  }, [dati]);

  const calcoli = useMemo(() => {
    const letti = dati.libri.filter((l) => l.status === "read" && nelPeriodo(l.finished_at));
    const sessioni = dati.sessioni.filter((s) => nelPeriodo(s.read_on));
    const pagine =
      sessioni.reduce((a, s) => a + (s.pages ?? 0), 0) + completamenti.filter((c) => nelPeriodo(c.data)).reduce((a, c) => a + c.pagine, 0);
    const minuti = sessioni.reduce((a, s) => a + s.minutes, 0);
    const annoGrafico = periodo === "sempre" ? annoCorrente : annoScelto;
    const mesi = Array.from({ length: 12 }, (_, m) => {
      const pref = `${annoGrafico}-${String(m + 1).padStart(2, "0")}`;
      return {
        pagine:
          dati.sessioni.filter((s) => s.read_on.startsWith(pref)).reduce((a, s) => a + (s.pages ?? 0), 0) +
          completamenti.filter((c) => c.data.startsWith(pref)).reduce((a, c) => a + c.pagine, 0),
        libri: dati.libri.filter((l) => l.status === "read" && l.finished_at?.startsWith(pref)).length,
      };
    });
    const generi = new Map<string, number>();
    letti.forEach((l) => generiLeggibili(l.categories, 8).forEach((g) => generi.set(g, (generi.get(g) ?? 0) + 1)));
    const topGeneri = [...generi.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4);
    return { letti: letti.length, sessioni, pagine, minuti, mesi, annoGrafico, topGeneri };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [dati, completamenti, periodo, annoScelto, annoCorrente]);

  const lettiAnno = dati.libri.filter((l) => l.status === "read" && l.finished_at?.startsWith(String(annoCorrente))).length;
  const vuoto = dati.sessioni.length === 0 && dati.libri.every((l) => l.status !== "read");

  const header = (
    <header>
      <h1 className="spazio-angolo font-serif text-h1 font-semibold">Statistiche</h1>
      <p className="mt-1 text-piccolo text-inchiostro-2">Aggiornate all&apos;ultima sessione</p>
    </header>
  );

  const foglioSessione = <FoglioSessione aperto={foglio} onChiudi={() => setFoglio(false)} libri={libriSessione} />;

  if (vuoto) {
    return (
      <div className="anim-entra">
        {header}
        <div className="mt-8 flex h-[150px] items-end justify-center gap-2" aria-hidden="true">
          {[40, 70, 55, 90, 65, 110, 80].map((h, i) => (
            <span key={i} className="w-6 rounded-t-[4px] border-2 border-dashed border-linea-forte" style={{ height: h }} />
          ))}
        </div>
        <EmptyState
          titolo="I tuoi numeri iniziano qui"
          testo="Registra la prima sessione di lettura: bastano i minuti e le pagine. Il resto lo calcoliamo noi."
          azioni={libriSessione.length > 0 ? <Button onClick={() => setFoglio(true)}>Registra la prima sessione</Button> : <Link href="/aggiungi" className="inline-flex h-12 items-center justify-center rounded-pulsante bg-ambra px-5 font-semibold text-su-ambra">Aggiungi un libro</Link>}
        />
        {foglioSessione}
      </div>
    );
  }

  const meseCorrente = ora.getMonth();
  const giorniMancanti = Math.ceil((new Date(annoCorrente, 11, 31).getTime() - ora.getTime()) / 86_400_000) + 1;
  const obiettivo = dati.obiettivo;
  const mancano = obiettivo ? Math.max(0, obiettivo - lettiAnno) : 0;
  const ritmo = mancano > 0 ? fraseRitmo(mancano, giorniMancanti) : "";

  return (
    <div className="anim-entra pb-20">
      {header}
      <Segmented
        className="mt-5 max-w-md"
        ruolo="tablist"
        etichetta="Periodo"
        valore={periodo}
        onCambia={setPeriodo}
        opzioni={[
          { valore: "corrente", etichetta: String(annoCorrente) },
          { valore: "precedente", etichetta: String(annoCorrente - 1) },
          { valore: "sempre", etichetta: "Sempre" },
        ]}
      />

      <div key={periodo} className="anim-dissolvi mt-6 grid grid-cols-1 gap-4 lg:grid-cols-12">
        <Card className="lg:col-span-4">
          {obiettivo ? (
            <>
              <DodiciLune titolo={<p className="occhiello text-ambra">Obiettivo {annoCorrente}</p>} mesi={libriPerMese(dati.libri, annoCorrente)} obiettivo={obiettivo} anno={annoCorrente} />
              <div className="mt-4 min-w-0">
                <h2 className="font-serif text-h3 font-semibold">{mancano > 0 ? `Ancora ${mancano === 1 ? "1 libro" : `${mancano} libri`}` : "Obiettivo raggiunto"}</h2>
                {mancano > 0 && (
                  <p className="mt-1 text-piccolo text-inchiostro-2">
                    {ritmo}
                  </p>
                )}
                <Link href="/profilo#obiettivo" className="mt-2 inline-flex min-h-11 items-center text-piccolo font-semibold text-ambra hover:underline">
                  Modifica obiettivo
                </Link>
              </div>
            </>
          ) : (
            <div>
              <p className="occhiello text-ambra">Obiettivo {annoCorrente}</p>
              <h2 className="mt-1 font-serif text-h3 font-semibold">Nessun obiettivo</h2>
              <Link href="/profilo#obiettivo" className="mt-2 inline-flex min-h-11 items-center text-piccolo font-semibold text-ambra hover:underline">
                Scegli un obiettivo
              </Link>
            </div>
          )}
        </Card>

        <div className="grid grid-cols-2 gap-3 md:grid-cols-4 lg:col-span-8">
          <Kpi icona={<IconaLibroAperto size={20} />} etichetta="Libri letti" valore={numero(calcoli.letti)} />
          <Kpi icona={<IconaPagine size={20} />} etichetta="Pagine lette" valore={numero(calcoli.pagine)} />
          <Kpi icona={<IconaOrologio size={20} />} etichetta="Tempo di lettura" valore={`${numero(Math.floor(calcoli.minuti / 60))} h`} />
          <Kpi icona={<IconaCalendario size={20} />} etichetta="Sessioni" valore={numero(calcoli.sessioni.length)} />
        </div>

        <GraficoMensile mesi={calcoli.mesi} anno={calcoli.annoGrafico} meseCorrente={calcoli.annoGrafico === annoCorrente ? meseCorrente : -1} />

        <Card className="lg:col-span-6">
          <h2 className="font-serif text-h3 font-semibold">Generi più letti</h2>
          {calcoli.topGeneri.length === 0 ? (
            <p className="mt-2 text-piccolo text-inchiostro-2">Quando segni un libro come letto, i suoi generi finiscono qui.</p>
          ) : (
            <ul className="mt-4 flex flex-col gap-4">
              {calcoli.topGeneri.map(([g, n]) => {
                const p = Math.round((n / Math.max(1, calcoli.letti)) * 100);
                return (
                  <li key={g}>
                    <div className="flex items-baseline justify-between gap-3 text-piccolo">
                      <span className="truncate font-semibold">{g}</span>
                      <span className="shrink-0 text-inchiostro-2 tabular">
                        {n === 1 ? "1 libro" : `${n} libri`} · {p}%
                      </span>
                    </div>
                    <div className="mt-1.5 h-2.5 overflow-hidden rounded-full bg-carta-bassa">
                      <div className="anim-barra h-full rounded-full bg-legno-scuro" style={{ width: `${p}%` }} />
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </Card>

        <UltimeSessioni sessioni={calcoli.sessioni} />
      </div>

      <div className="fixed inset-x-5 bottom-[calc(94px+env(safe-area-inset-bottom))] z-30 lg:static lg:mt-8 lg:inset-auto">
        <Button largo className="shadow-3 lg:w-auto lg:shadow-none" icona={<IconaPiu size={20} />} onClick={() => setFoglio(true)} disabled={libriSessione.length === 0}>
          Registra una sessione
        </Button>
      </div>
      {foglioSessione}
    </div>
  );
}

function Kpi({ icona, etichetta, valore }: { icona: React.ReactNode; etichetta: string; valore: string }) {
  return (
    <Card className="p-4">
      <span className="flex size-9 items-center justify-center rounded-full bg-ambra-tenue text-ambra" aria-hidden="true">
        {icona}
      </span>
      <p className="mt-3 font-serif text-[30px] font-semibold leading-[36px] tabular">{valore}</p>
      <p className="text-piccolo text-inchiostro-2">{etichetta}</p>
    </Card>
  );
}

function GraficoMensile({ mesi, anno, meseCorrente }: { mesi: { pagine: number; libri: number }[]; anno: number; meseCorrente: number }) {
  const [misura, setMisura] = useState<"pagine" | "libri">("pagine");
  const [tabella, setTabella] = useState(false);
  const valori = mesi.map((m) => m[misura]);
  const max = Math.max(1, ...valori);
  const iMigliore = valori.indexOf(Math.max(...valori));
  const unita = misura === "pagine" ? "pagine" : "libri";
  const corrente = meseCorrente >= 0 ? valori[meseCorrente] : null;
  const frase = [
    corrente !== null ? `${MESI[meseCorrente][0].toUpperCase()}${MESI[meseCorrente].slice(1)} finora: ${numero(corrente)} ${unita}.` : null,
    valori[iMigliore] > 0 ? `Il mese migliore è ${MESI[iMigliore]}, con ${numero(valori[iMigliore])}.` : null,
  ]
    .filter(Boolean)
    .join(" ");
  const descrizione = `Grafico a barre delle ${unita} lette per mese nel ${anno}. ${frase}`;

  return (
    <Card className="lg:col-span-12">
      <div className="flex flex-wrap items-center gap-3">
        <h2 className="flex-1 font-serif text-h3 font-semibold">Mese per mese</h2>
        <Segmented
          ruolo="tablist"
          etichetta="Misura del grafico"
          valore={misura}
          onCambia={setMisura}
          opzioni={[
            { valore: "pagine", etichetta: "Pagine" },
            { valore: "libri", etichetta: "Libri" },
          ]}
        />
      </div>
      {tabella ? (
        <table className="mt-4 w-full text-piccolo tabular">
          <caption className="sr-only">{`Pagine e libri per mese, ${anno}`}</caption>
          <thead>
            <tr className="border-b border-linea text-left text-inchiostro-2">
              <th scope="col" className="py-2 font-semibold">Mese</th>
              <th scope="col" className="py-2 text-right font-semibold">Pagine</th>
              <th scope="col" className="py-2 text-right font-semibold">Libri</th>
            </tr>
          </thead>
          <tbody>
            {mesi.map((m, i) => (
              <tr key={i} className="border-b border-linea/60">
                <th scope="row" className="py-2 text-left font-normal capitalize">{MESI[i]}</th>
                <td className="py-2 text-right">{numero(m.pagine)}</td>
                <td className="py-2 text-right">{m.libri}</td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <div role="img" aria-label={descrizione} className="mt-5">
          <div key={misura} className="flex h-[190px] items-end gap-1.5 sm:gap-3" aria-hidden="true">
            {valori.map((v, i) => {
              const attuale = i === meseCorrente;
              return (
                <div key={i} className="relative flex h-full flex-1 flex-col justify-end">
                  {attuale && v > 0 && <span className="absolute inset-x-0 text-center text-didascalia font-semibold text-ambra tabular" style={{ bottom: `calc(${(v / max) * 100}% + 4px)` }}>{numero(v)}</span>}
                  <span
                    className={cx("anim-colonna block rounded-t-[4px]", attuale ? "bg-ambra" : "bg-legno-scuro/55")}
                    style={{ height: `${Math.max(v > 0 ? 3 : 1, (v / max) * 100)}%`, animationDelay: `${i * 30}ms` }}
                  />
                </div>
              );
            })}
          </div>
          <div className="mt-2 flex gap-1.5 sm:gap-3" aria-hidden="true">
            {INIZIALI_MESI.map((m, i) => (
              <span key={i} className={cx("flex-1 text-center text-didascalia", i === meseCorrente ? "font-semibold text-ambra" : "text-inchiostro-3")}>
                {m}
              </span>
            ))}
          </div>
        </div>
      )}
      {frase && <p className="mt-4 text-piccolo text-inchiostro-2">{frase}</p>}
      <Button variante="testo" piccolo className="mt-2 -ml-3" aria-pressed={tabella} onClick={() => setTabella(!tabella)}>
        {tabella ? "Mostra come grafico" : "Mostra come tabella"}
      </Button>
    </Card>
  );
}

function UltimeSessioni({ sessioni }: { sessioni: DatiStatistiche["sessioni"] }) {
  const [tutte, setTutte] = useState(false);
  const mostrate = tutte ? sessioni : sessioni.slice(0, 3);
  return (
    <Card className="lg:col-span-6">
      <div className="flex items-center justify-between">
        <h2 className="font-serif text-h3 font-semibold">Ultime sessioni</h2>
        {sessioni.length > 3 && (
          <button type="button" aria-expanded={tutte} onClick={() => setTutte(!tutte)} className="min-h-11 px-2 text-piccolo font-semibold text-ambra hover:underline">
            {tutte ? "Meno" : "Tutte"}
          </button>
        )}
      </div>
      {sessioni.length === 0 ? (
        <p className="mt-2 text-piccolo text-inchiostro-2">Nessuna sessione in questo periodo.</p>
      ) : (
        <ul className="mt-2 divide-y divide-linea">
          {mostrate.map((s) => (
            <li key={s.id}>
              <Link href={`/libro/${s.libroUtenteId}`} className="flex min-h-14 items-center gap-3 py-2">
                <BookCover libro={s.libro} larghezza={30} className="w-[30px] shrink-0" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-piccolo font-semibold">{s.titolo}</span>
                  <span className="block text-didascalia text-inchiostro-2 tabular">
                    {dataBreve(s.read_on)} · {s.minutes} min · {s.pages ?? 0} pagine
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Card>
  );
}

/** «Mancano 17 giorni: ce la fai con un libro ogni 3 giorni.» Con meno di un giorno a libro dice quanti al giorno, senza «ogni 1 giorni». */
export function fraseRitmo(mancano: number, giorni: number) {
  const inizio = giorni === 1 ? "Manca 1 giorno" : `Mancano ${giorni} giorni`;
  const ogni = Math.floor(giorni / mancano);
  if (ogni >= 2) return `${inizio}: ce la fai con un libro ogni ${ogni} giorni.`;
  if (ogni === 1) return `${inizio}: ce la fai con un libro al giorno.`;
  const alGiorno = Math.ceil(mancano / Math.max(1, giorni));
  return `${inizio}: servirebbero ${alGiorno} libri al giorno. Puoi sempre cambiare l'obiettivo.`;
}
