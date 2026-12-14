"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { enabledModules } from "@/core/modules";

/** Barra di navigazione in basso, stile app mobile. */
export function AppNav() {
  const path = usePathname();
  return (
    <nav className="fixed inset-x-0 bottom-0 z-10 border-t border-stone-200 bg-white/95 backdrop-blur dark:border-stone-800 dark:bg-stone-950/95">
      <ul className="mx-auto flex max-w-2xl justify-around px-2 py-2 text-xs">
        {enabledModules().map((m) => {
          const active = path === m.href || path.startsWith(`${m.href}/`);
          return (
            <li key={m.id}>
              <Link
                href={m.href}
                className={`block rounded-lg px-3 py-2 ${active ? "bg-amber-100 font-semibold text-amber-900 dark:bg-amber-900/40 dark:text-amber-100" : "text-stone-600 dark:text-stone-300"}`}
              >
                {m.label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
