export function PageHeader({ title, subtitle }: { title: string; subtitle?: string }) {
  return (
    <header className="mb-6">
      <h1 className="font-serif text-3xl font-semibold">{title}</h1>
      {subtitle && <p className="mt-1 text-stone-600 dark:text-stone-400">{subtitle}</p>}
    </header>
  );
}
