import Link from "next/link";

/** Area riservata a redazione e admin, separata dall'app dei lettori. */
export default function StaffLayout({ children }: LayoutProps<"/">) {
  return (
    <div className="min-h-screen bg-stone-100 dark:bg-stone-950">
      <nav className="border-b border-stone-200 bg-white px-4 py-3 text-sm dark:border-stone-800 dark:bg-stone-900">
        <div className="mx-auto flex max-w-4xl items-center gap-4">
          <span className="font-serif text-lg font-semibold">Redazione</span>
          <Link href="/redazione" className="underline">I miei articoli</Link>
          <Link href="/admin" className="underline">Approvazioni</Link>
          <Link href="/libreria" className="ml-auto underline">Torna all&apos;app</Link>
        </div>
      </nav>
      <main className="mx-auto max-w-4xl px-4 py-8">{children}</main>
    </div>
  );
}
