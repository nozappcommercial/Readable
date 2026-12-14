import { logSession } from "../actions";
import type { ReadingStats } from "../queries";

const field = "rounded-lg border border-stone-300 bg-white px-3 py-2 dark:border-stone-700 dark:bg-stone-900";

function Tile({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-white p-4 shadow-sm dark:bg-stone-900">
      <p className="text-sm text-stone-500">{label}</p>
      <p className="mt-1 font-serif text-3xl font-semibold">{value}</p>
    </div>
  );
}

export function StatsView({ stats }: { stats: ReadingStats }) {
  const hours = Math.floor(stats.minutesRead / 60);
  const goal = stats.yearlyGoal;
  const progress = goal ? Math.min(100, Math.round((stats.booksReadThisYear / goal) * 100)) : null;

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-2 gap-3">
        <Tile label="Libri letti" value={String(stats.booksRead)} />
        <Tile label="Pagine lette" value={stats.pagesRead.toLocaleString("it-IT")} />
        <Tile label="Tempo di lettura" value={`${hours} h ${stats.minutesRead % 60} min`} />
        <Tile label="Sessioni" value={String(stats.sessions)} />
      </div>

      {goal && (
        <div>
          <p className="text-sm">
            Obiettivo {new Date().getFullYear()}: {stats.booksReadThisYear} di {goal} libri
          </p>
          <div className="mt-2 h-3 rounded-full bg-stone-200 dark:bg-stone-800">
            <div className="h-3 rounded-full bg-amber-700" style={{ width: `${progress}%` }} />
          </div>
        </div>
      )}

      <section>
        <h2 className="mb-2 font-serif text-xl">Registra una sessione</h2>
        {stats.readingNow.length === 0 ? (
          <p className="text-sm text-stone-500">Segna un libro come &quot;Sto leggendo&quot; per registrare il tempo.</p>
        ) : (
          <form action={logSession} className="grid gap-2 sm:grid-cols-4">
            <select name="user_book_id" className={`${field} sm:col-span-2`}>
              {stats.readingNow.map((b) => (
                <option key={b.id} value={b.id}>{b.title}</option>
              ))}
            </select>
            <input name="minutes" type="number" min={1} placeholder="Minuti" required className={field} />
            <input name="pages" type="number" min={0} placeholder="Pagine" className={field} />
            <button className="rounded-lg bg-amber-700 py-2 font-semibold text-white sm:col-span-4">Salva</button>
          </form>
        )}
      </section>
    </div>
  );
}
