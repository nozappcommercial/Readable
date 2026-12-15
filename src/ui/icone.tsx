import type { SVGProps } from "react";

/** Icone a tratto (24×24, stroke 1,75), decorative: aria-hidden di default. */
export type PropsIcona = SVGProps<SVGSVGElement> & { size?: number };
type Props = PropsIcona;

function Icona({ size = 24, children, ...rest }: Props) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.75}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      focusable="false"
      {...rest}
    >
      {children}
    </svg>
  );
}

export const IconaLibreria = (p: Props) => (
  <Icona {...p}><path d="M4 4h4v16H4zM10 4h4v16h-4z" /><path d="m16 5 3.5-1 2.5 15.5-3.5 1z" /></Icona>
);
export const IconaStatistiche = (p: Props) => (
  <Icona {...p}><path d="M4 20V10M10 20V4M16 20v-7M22 20H2" /></Icona>
);
export const IconaConsigli = (p: Props) => (
  <Icona {...p}><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3Z" /></Icona>
);
export const IconaBlog = (p: Props) => (
  <Icona {...p}><path d="M4 5h12v14H6a2 2 0 0 1-2-2z" /><path d="M16 9h4v8a2 2 0 0 1-2 2h-2M8 9h4M8 13h4" /></Icona>
);
export const IconaProfilo = (p: Props) => (
  <Icona {...p}><circle cx="12" cy="8" r="4" /><path d="M4 21a8 8 0 0 1 16 0" /></Icona>
);
export const IconaPiu = (p: Props) => <Icona {...p}><path d="M12 5v14M5 12h14" /></Icona>;
export const IconaMeno = (p: Props) => <Icona {...p}><path d="M5 12h14" /></Icona>;
export const IconaChiudi = (p: Props) => <Icona {...p}><path d="M6 6l12 12M18 6 6 18" /></Icona>;
export const IconaIndietro = (p: Props) => <Icona {...p}><path d="M15 5l-7 7 7 7" /></Icona>;
export const IconaAvanti = (p: Props) => <Icona {...p}><path d="m9 5 7 7-7 7" /></Icona>;
export const IconaSu = (p: Props) => <Icona {...p}><path d="m5 15 7-7 7 7" /></Icona>;
export const IconaGiu = (p: Props) => <Icona {...p}><path d="m5 9 7 7 7-7" /></Icona>;
export const IconaSpunta = (p: Props) => <Icona {...p}><path d="m5 12.5 4.5 4.5L19 7.5" /></Icona>;
export const IconaOcchio = (p: Props) => (
  <Icona {...p}><path d="M2 12s3.5-7 10-7 10 7 10 7-3.5 7-10 7S2 12 2 12Z" /><circle cx="12" cy="12" r="3" /></Icona>
);
export const IconaOcchioBarrato = (p: Props) => (
  <Icona {...p}><path d="M3 3l18 18M10.6 5.1A10 10 0 0 1 12 5c6.5 0 10 7 10 7a17 17 0 0 1-3.2 4M6.6 6.6A17 17 0 0 0 2 12s3.5 7 10 7a9.700 9.700 0 0 0 5.4-1.6M9.9 9.9a3 3 0 0 0 4.2 4.2" /></Icona>
);
export const IconaLibroAperto = (p: Props) => (
  <Icona {...p}><path d="M2 5c3-1 7-1 10 1.5C15 4 19 4 22 5v14c-3-1-7-1-10 1.5C9 18 5 18 2 19z" /><path d="M12 6.5v14" /></Icona>
);
export const IconaSegnalibro = (p: Props) => <Icona {...p}><path d="M6 3h12v18l-6-4.5L6 21z" /></Icona>;
export const IconaSpuntaCerchio = (p: Props) => (
  <Icona {...p}><circle cx="12" cy="12" r="9" /><path d="m8 12.5 2.8 2.8L16.5 9.5" /></Icona>
);
export const IconaTrattinoCerchio = (p: Props) => (
  <Icona {...p}><circle cx="12" cy="12" r="9" /><path d="M8 12h8" /></Icona>
);
export const IconaStella = ({ piena, ...p }: Props & { piena?: boolean }) => (
  <Icona {...p} fill={piena ? "currentColor" : "none"}>
    <path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9z" />
  </Icona>
);
export const IconaAvviso = (p: Props) => (
  <Icona {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7.5v5.5M12 16.5v.01" /></Icona>
);
export const IconaMatita = (p: Props) => <Icona {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="m13.5 6.5 4 4" /></Icona>;
export const IconaAereo = (p: Props) => <Icona {...p}><path d="M21 3 10 14M21 3l-7 18-4-7-7-4z" /></Icona>;
export const IconaCodiceBarre = (p: Props) => (
  <Icona {...p}><path d="M3 7V4h3M21 7V4h-3M3 17v3h3M21 17v3h-3M7 8v8M10 8v8M13 8v8M16 8v8" /></Icona>
);
export const IconaTastiera = (p: Props) => (
  <Icona {...p}><rect x="2.5" y="6" width="19" height="12" rx="2" /><path d="M6 10h.01M9 10h.01M12 10h.01M15 10h.01M18 10h.01M7 14h10" /></Icona>
);
export const IconaTorcia = (p: Props) => <Icona {...p}><path d="M8 2h8v5l-2 3v12h-4V10L8 7z" /><path d="M12 14v2" /></Icona>;
/** Ingranaggio: impostazioni. */
export const IconaImpostazioni = (p: Props) => (
  <Icona {...p}>
    <circle cx="12" cy="12" r="3" />
    <path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z" />
  </Icona>
);
export const IconaRuota = (p: Props) => (
  <Icona {...p}><path d="M21 12a9 9 0 1 1-3-6.7" /><path d="M21 4v5h-5" /></Icona>
);
export const IconaAltro = (p: Props) => (
  <Icona {...p}><circle cx="5" cy="12" r="1" fill="currentColor" /><circle cx="12" cy="12" r="1" fill="currentColor" /><circle cx="19" cy="12" r="1" fill="currentColor" /></Icona>
);
export const IconaCestino = (p: Props) => <Icona {...p}><path d="M4 7h16M10 11v6M14 11v6M6 7l1 13h10l1-13M9 7V4h6v3" /></Icona>;
export const IconaOrologio = (p: Props) => <Icona {...p}><circle cx="12" cy="12" r="9" /><path d="M12 7v5l3 2" /></Icona>;
export const IconaPagine = (p: Props) => <Icona {...p}><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5M9 13h7M9 17h7" /></Icona>;
export const IconaCalendario = (p: Props) => (
  <Icona {...p}><rect x="3" y="5" width="18" height="16" rx="2" /><path d="M3 10h18M8 3v4M16 3v4" /></Icona>
);
export const IconaLampadina = (p: Props) => (
  <Icona {...p}><path d="M9 18h6M10 21h4M12 3a6 6 0 0 0-3.5 10.9c.6.4 1 1.1 1 1.8V16h5v-.3c0-.7.4-1.4 1-1.8A6 6 0 0 0 12 3Z" /></Icona>
);
export const IconaMondoBarrato = (p: Props) => (
  <Icona {...p}><path d="M2 8.8a15 15 0 0 1 4.2-2.6M22 8.8A15 15 0 0 0 10.7 5M5 12.5a10 10 0 0 1 3.4-2M19 12.5a10 10 0 0 0-1.9-1.4M8.5 16a5 5 0 0 1 7 0M12 20h.01M3 3l18 18" /></Icona>
);
export const IconaCondividi = (p: Props) => <Icona {...p}><path d="M12 3v12M8 7l4-4 4 4" /><path d="M5 12v8h14v-8" /></Icona>;
export const IconaQuadratoPiu = (p: Props) => <Icona {...p}><rect x="4" y="4" width="16" height="16" rx="3" /><path d="M12 8v8M8 12h8" /></Icona>;
export const IconaManiglia = (p: Props) => (
  <Icona {...p}><path d="M9 6h.01M15 6h.01M9 12h.01M15 12h.01M9 18h.01M15 18h.01" strokeWidth={3} /></Icona>
);
export const IconaGrassetto = (p: Props) => <Icona {...p}><path d="M7 4h6a4 4 0 0 1 0 8H7zM7 12h7a4 4 0 0 1 0 8H7z" /></Icona>;
export const IconaCorsivo = (p: Props) => <Icona {...p}><path d="M14 4h-4M14 20h-4M14 4l-4 16" /></Icona>;
export const IconaLink = (p: Props) => (
  <Icona {...p}><path d="M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1" /><path d="M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1" /></Icona>
);
export const IconaElenco = (p: Props) => <Icona {...p}><path d="M9 6h11M9 12h11M9 18h11M4 6h.01M4 12h.01M4 18h.01" /></Icona>;
export const IconaCitazione = (p: Props) => (
  <Icona {...p}><path d="M7 7h4v4c0 3-1.5 5-4 6M15 7h4v4c0 3-1.5 5-4 6" /></Icona>
);
export const IconaImmagine = (p: Props) => (
  <Icona {...p}><rect x="3" y="4" width="18" height="16" rx="2" /><circle cx="9" cy="10" r="2" /><path d="m21 16-5-5-9 9" /></Icona>
);
export const IconaUscita = (p: Props) => <Icona {...p}><path d="M14 4h5v16h-5M10 8l-4 4 4 4M6 12h10" /></Icona>;
export const IconaCerca = (p: Props) => <Icona {...p}><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></Icona>;
export const IconaInstalla = (p: Props) => <Icona {...p}><path d="M12 3v12M7 10l5 5 5-5M5 21h14" /></Icona>;
export const IconaRedazione = (p: Props) => <Icona {...p}><path d="M4 20h4L19 9l-4-4L4 16z" /><path d="M13 20h7" /></Icona>;
export const IconaScudo = (p: Props) => <Icona {...p}><path d="M12 3 4 6v6c0 5 3.5 8 8 9 4.5-1 8-4 8-9V6z" /><path d="m9 12 2 2 4-4" /></Icona>;
export const IconaFile = (p: Props) => <Icona {...p}><path d="M6 3h9l4 4v14H6z" /><path d="M14 3v5h5" /></Icona>;
export const IconaWifiBarrato = IconaMondoBarrato;
