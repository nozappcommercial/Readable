import { cx } from "./Button";

type LogoProps = {
  /** `full`: marchio + «Readable». `mark`: solo il marchio. */
  variant?: "full" | "mark";
  /** `full`: font-size della scritta in px (il marchio scala con il testo). `mark`: lato del marchio in px. */
  size?: number;
  className?: string;
  /** Nome accessibile (default «Readable»). */
  title?: string;
};

/**
 * «Lo scaffale»: tre dorsi su un ripiano. Colori dai token, così il tema scuro funziona da sé.
 * Le classi `logo-*` servono all'animazione d'apertura (globals.css, `.apertura-app`).
 */
export function LogoMarchio({ className, style }: { className?: string; style?: React.CSSProperties }) {
  return (
    <svg viewBox="0 0 64 64" aria-hidden="true" focusable="false" className={className} style={style}>
      <rect className="logo-ripiano" x="8" y="50" width="48" height="5" rx="2.5" fill="var(--color-inchiostro)" />
      <rect className="logo-dorso logo-dorso-1" x="12" y="20" width="10" height="30" rx="2" fill="var(--color-inchiostro)" />
      <path className="logo-dorso logo-dorso-2" d="M25 11h11a1.5 1.5 0 0 1 1.5 1.5V50h-14V12.5A1.5 1.5 0 0 1 25 11z" fill="var(--color-ambra)" />
      <path className="logo-segnalibro" d="M28.5 11v12l2.5-2.4 2.5 2.4V11z" fill="var(--color-carta)" />
      {/* La rotazione sta sul gruppo, così l'animazione del dorso non la sovrascrive. */}
      <g className="logo-appoggio" transform="rotate(14 50.5 50.5)">
        <rect className="logo-dorso logo-dorso-3" x="41" y="17" width="9.5" height="33.5" rx="2" fill="var(--color-inchiostro)" />
      </g>
    </svg>
  );
}

export function Logo({ variant = "full", size = 24, className, title = "Readable" }: LogoProps) {
  if (variant === "mark") {
    return (
      <span role="img" aria-label={title} className={cx("inline-flex shrink-0", className)}>
        <LogoMarchio style={{ width: size, height: size }} />
      </span>
    );
  }
  return (
    <span
      role="img"
      aria-label={title}
      className={cx("inline-flex items-center gap-[0.32em] whitespace-nowrap font-serif leading-none", className)}
      style={{ fontSize: size }}
    >
      <LogoMarchio className="relative top-[-0.06em] size-[1.15em] shrink-0" />
      {/* Colori espliciti: la scritta non prende mai quello dei link. */}
      <span className="logo-scritta font-semibold tracking-[-0.02em] text-inchiostro">
        Read<span className="font-medium italic text-ambra">able</span>
      </span>
    </span>
  );
}
