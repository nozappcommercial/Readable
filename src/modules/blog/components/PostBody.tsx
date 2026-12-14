/** Testo dell'articolo: un paragrafo per ogni riga vuota. Sostituibile con un renderer Markdown. */
export function PostBody({ content }: { content: string }) {
  return (
    <div className="space-y-4 font-serif text-lg leading-relaxed">
      {content.split(/\n{2,}/).map((p, i) => (
        <p key={i}>{p}</p>
      ))}
    </div>
  );
}
