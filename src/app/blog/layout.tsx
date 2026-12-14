import Link from "next/link";

export default function BlogLayout({ children }: LayoutProps<"/blog">) {
  return (
    <div className="mx-auto max-w-2xl px-4 py-8">
      <nav className="mb-8 flex justify-between text-sm">
        <Link href="/blog" className="font-serif text-lg font-semibold">Il blog</Link>
        <Link href="/libreria" className="underline">La tua libreria</Link>
      </nav>
      {children}
    </div>
  );
}
