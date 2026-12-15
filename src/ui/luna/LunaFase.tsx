/** Raggio del disco nel viewBox 0 0 100 100 (lascia spazio al bordo). */
const R = 46;

/**
 * Path della parte illuminata (a destra) per la frazione `f`: semicerchio destro più terminatore ellittico
 * con `rx = r·|1−2f|`, sweep 0 sotto la metà (falce) e 1 da metà in su (gibbosa).
 * `null` se non c'è parte illuminata, `"pieno"` per la luna piena.
 */
export function pathFase(f: number): string | null | "pieno" {
  if (f <= 0.005) return null;
  if (f >= 0.995) return "pieno";
  const rx = (R * Math.abs(1 - 2 * f)).toFixed(2);
  const sweep = f < 0.5 ? 0 : 1;
  return `M50 ${50 - R}A${R} ${R} 0 0 1 50 ${50 + R}A${rx} ${R} 0 0 ${sweep} 50 ${50 - R}Z`;
}

/**
 * Luna crescente, illuminata a destra: fondo `luna-ombra` con bordo sottile (`luna` al 45 %), parte illuminata `luna`.
 * Sempre `aria-hidden`: il valore lo legge chi la contiene.
 */
export function LunaFase({ frazione, size = 40, anello = true, className }: { frazione: number; size?: number; anello?: boolean; className?: string }) {
  const f = Math.max(0, Math.min(1, Number.isFinite(frazione) ? frazione : 0));
  const parte = pathFase(f);
  return (
    <svg viewBox="0 0 100 100" width={size} height={size} aria-hidden="true" focusable="false" className={className}>
      <circle cx="50" cy="50" r={R} fill="var(--color-luna-ombra)" stroke={anello ? "var(--color-luna)" : "none"} strokeOpacity={0.45} strokeWidth={size < 24 ? 5 : 3} />
      {parte === "pieno" ? <circle cx="50" cy="50" r={R} fill="var(--color-luna)" /> : parte && <path d={parte} fill="var(--color-luna)" />}
    </svg>
  );
}
