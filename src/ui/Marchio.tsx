import { cx } from "./Button";

/** Segno «R» ambra + nome in Newsreader. */
export function Segno({ size = 32, className }: { size?: number; className?: string }) {
  return (
    <span
      aria-hidden="true"
      className={cx("inline-flex shrink-0 items-center justify-center rounded-[28%] bg-ambra font-serif font-semibold text-su-ambra", className)}
      style={{ width: size, height: size, fontSize: size * 0.62, lineHeight: 1 }}
    >
      R
    </span>
  );
}

export function Marchio({ className, size = 32 }: { className?: string; size?: number }) {
  return (
    <span className={cx("inline-flex items-center gap-2.5", className)}>
      <Segno size={size} />
      <span className="font-serif text-[22px] font-semibold tracking-[-0.01em] text-inchiostro">Readable</span>
    </span>
  );
}
