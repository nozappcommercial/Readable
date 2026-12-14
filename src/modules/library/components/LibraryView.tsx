"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { reorderBooks, setStatus, moveToShelf, createShelf, removeFromLibrary } from "../actions";
import { STATUS_LABELS, type LibraryItem, type ReadingStatus, type Shelf } from "../types";
import { BookCover } from "./BookCover";

const TABS: ReadingStatus[] = ["reading", "to_read", "read"];

export function LibraryView({ items: initial, shelves }: { items: LibraryItem[]; shelves: Shelf[] }) {
  const [items, setItems] = useState(initial);
  const [tab, setTab] = useState<ReadingStatus>("reading");
  const [shelf, setShelf] = useState<string>("all");
  const [editing, setEditing] = useState(false);
  const [, startTransition] = useTransition();

  const visible = useMemo(
    () => items.filter((i) => i.status === tab && (shelf === "all" || i.shelf_id === shelf)),
    [items, tab, shelf],
  );

  function move(id: string, delta: -1 | 1) {
    const index = visible.findIndex((i) => i.id === id);
    const target = visible[index + delta];
    if (!target) return;
    const next = [...items];
    const a = next.findIndex((i) => i.id === id);
    const b = next.findIndex((i) => i.id === target.id);
    [next[a], next[b]] = [next[b], next[a]];
    setItems(next);
    startTransition(() => reorderBooks(next.map((i) => i.id)));
  }

  if (items.length === 0) {
    return (
      <div className="rounded-xl border border-dashed border-stone-300 p-8 text-center dark:border-stone-700">
        <p className="font-serif text-lg">La tua libreria è ancora vuota.</p>
        <Link href="/aggiungi" className="mt-4 inline-block rounded-lg bg-amber-700 px-4 py-2 font-semibold text-white">
          Aggiungi il primo libro
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex gap-2 overflow-x-auto">
        {TABS.map((s) => (
          <button
            key={s}
            onClick={() => setTab(s)}
            className={`whitespace-nowrap rounded-full px-4 py-1.5 text-sm ${tab === s ? "bg-stone-900 text-white dark:bg-stone-100 dark:text-stone-900" : "bg-stone-200 dark:bg-stone-800"}`}
          >
            {STATUS_LABELS[s]} ({items.filter((i) => i.status === s).length})
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 text-sm">
        <select value={shelf} onChange={(e) => setShelf(e.target.value)} className="rounded-lg border border-stone-300 bg-white px-2 py-1 dark:border-stone-700 dark:bg-stone-900">
          <option value="all">Tutti gli scaffali</option>
          {shelves.map((s) => (
            <option key={s.id} value={s.id}>{s.name}</option>
          ))}
        </select>
        <form action={createShelf} className="flex gap-1">
          <input name="name" placeholder="Nuovo scaffale" className="w-36 rounded-lg border border-stone-300 bg-white px-2 py-1 dark:border-stone-700 dark:bg-stone-900" />
          <button className="rounded-lg bg-stone-200 px-2 py-1 dark:bg-stone-800">+</button>
        </form>
        <button onClick={() => setEditing((e) => !e)} className="ml-auto rounded-lg px-2 py-1 underline">
          {editing ? "Fatto" : "Riordina"}
        </button>
      </div>

      {visible.length === 0 ? (
        <p className="text-stone-500">Nessun libro qui.</p>
      ) : (
        <ul className="grid grid-cols-3 gap-4 sm:grid-cols-4">
          {visible.map((item, i) => (
            <li key={item.id} className="space-y-1">
              <BookCover book={item.book} />
              <p className="line-clamp-2 text-sm font-medium leading-tight">{item.book.title}</p>
              <p className="line-clamp-1 text-xs text-stone-500">{item.book.authors.join(", ")}</p>
              {editing && (
                <div className="space-y-1 text-xs">
                  <div className="flex justify-between">
                    <button disabled={i === 0} onClick={() => move(item.id, -1)} className="rounded bg-stone-200 px-2 disabled:opacity-30 dark:bg-stone-800" aria-label="Sposta prima">←</button>
                    <button disabled={i === visible.length - 1} onClick={() => move(item.id, 1)} className="rounded bg-stone-200 px-2 disabled:opacity-30 dark:bg-stone-800" aria-label="Sposta dopo">→</button>
                  </div>
                  <select
                    value={item.status}
                    onChange={(e) => startTransition(() => setStatus(item.id, e.target.value as ReadingStatus))}
                    className="w-full rounded border border-stone-300 bg-white dark:border-stone-700 dark:bg-stone-900"
                  >
                    {Object.entries(STATUS_LABELS).map(([v, l]) => (
                      <option key={v} value={v}>{l}</option>
                    ))}
                  </select>
                  {shelves.length > 0 && (
                    <select
                      value={item.shelf_id ?? ""}
                      onChange={(e) => startTransition(() => moveToShelf(item.id, e.target.value || null))}
                      className="w-full rounded border border-stone-300 bg-white dark:border-stone-700 dark:bg-stone-900"
                    >
                      <option value="">Nessuno scaffale</option>
                      {shelves.map((s) => (
                        <option key={s.id} value={s.id}>{s.name}</option>
                      ))}
                    </select>
                  )}
                  <button onClick={() => startTransition(() => removeFromLibrary(item.id))} className="text-red-700 underline">
                    Rimuovi
                  </button>
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
