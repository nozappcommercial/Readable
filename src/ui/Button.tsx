import Link from "next/link";
import type { ButtonHTMLAttributes, ComponentProps, ReactNode } from "react";

export const cx = (...classi: (string | false | null | undefined)[]) => classi.filter(Boolean).join(" ");

export type Variante = "primario" | "secondario" | "testo" | "pericolo";

const BASE =
  "inline-flex items-center justify-center gap-2 rounded-pulsante font-sans text-[16px] font-semibold leading-none transition-[background-color,border-color,color,transform] duration-[120ms] ease-[var(--ease-standard)] active:scale-[.98] disabled:opacity-55 disabled:active:scale-100 select-none whitespace-nowrap";

const VARIANTI: Record<Variante, string> = {
  primario: "bg-ambra text-su-ambra hover:bg-ambra-hover px-5",
  secondario: "bg-carta-alta text-inchiostro border-[1.5px] border-linea-forte hover:border-inchiostro-3 px-5",
  testo: "text-ambra hover:text-ambra-hover px-3 underline-offset-4 hover:underline",
  pericolo: "bg-carta-alta text-errore border-[1.5px] border-errore hover:bg-errore-tenue px-5",
};

export function classiBottone(variante: Variante = "primario", piccolo = false, largo = false) {
  return cx(BASE, VARIANTI[variante], piccolo ? "h-11 text-[15px]" : "h-12", largo && "w-full");
}

export function Spinner({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" className="anim-gira" aria-hidden="true">
      <circle cx="12" cy="12" r="9" fill="none" stroke="currentColor" strokeOpacity=".25" strokeWidth="3" />
      <path d="M21 12a9 9 0 0 0-9-9" fill="none" stroke="currentColor" strokeWidth="3" strokeLinecap="round" />
    </svg>
  );
}

type ButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & {
  variante?: Variante;
  piccolo?: boolean;
  largo?: boolean;
  loading?: boolean;
  icona?: ReactNode;
};

export function Button({ variante = "primario", piccolo, largo, loading, icona, className, children, disabled, type = "button", ...rest }: ButtonProps) {
  return (
    <button
      type={type}
      className={cx(classiBottone(variante, piccolo, largo), className)}
      disabled={disabled || loading}
      aria-busy={loading || undefined}
      {...rest}
    >
      {loading ? <Spinner /> : icona}
      {children}
    </button>
  );
}

type LinkButtonProps = ComponentProps<typeof Link> & { variante?: Variante; piccolo?: boolean; largo?: boolean; icona?: ReactNode };

export function LinkButton({ variante = "primario", piccolo, largo, icona, className, children, ...rest }: LinkButtonProps) {
  return (
    <Link className={cx(classiBottone(variante, piccolo, largo), className)} {...rest}>
      {icona}
      {children}
    </Link>
  );
}

type IconButtonProps = ButtonHTMLAttributes<HTMLButtonElement> & { "aria-label": string; pieno?: boolean };

export function IconButton({ pieno, className, children, type = "button", ...rest }: IconButtonProps) {
  return (
    <button
      type={type}
      className={cx(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-inchiostro transition-colors duration-[120ms] hover:bg-carta-bassa disabled:opacity-40",
        pieno && "bg-carta-alta shadow-1 hover:bg-carta-alta",
        className,
      )}
      {...rest}
    >
      {children}
    </button>
  );
}

export function IconLink({ pieno, className, children, ...rest }: ComponentProps<typeof Link> & { "aria-label": string; pieno?: boolean }) {
  return (
    <Link
      className={cx(
        "inline-flex size-11 shrink-0 items-center justify-center rounded-full text-inchiostro transition-colors duration-[120ms] hover:bg-carta-bassa",
        pieno && "bg-carta-alta shadow-1",
        className,
      )}
      {...rest}
    >
      {children}
    </Link>
  );
}
