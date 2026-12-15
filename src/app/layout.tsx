import { Suspense } from "react";
import type { Metadata, Viewport } from "next";
import { Bodoni_Moda, Cormorant_Garamond, Instrument_Sans, Newsreader } from "next/font/google";
import { ToastProvider } from "@/ui/Toast";
import { ServiceWorker } from "@/core/components/ServiceWorker";
import { AperturaApp, SCRIPT_APERTURA } from "@/core/components/AperturaApp";
import { SCRIPT_TEMA } from "@/lib/tema";
import { SincroTema } from "@/ui/tema/SincroTema";
import { NavigazioneLettore } from "@/core/components/NavigazioneLettore";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin", "latin-ext"],
  axes: ["opsz"],
  style: ["normal", "italic"],
});
const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin", "latin-ext"] });
// Titoli dei temi Argento ed Eclissi: niente preload, il browser li scarica solo quando il tema li usa.
const cormorant = Cormorant_Garamond({
  variable: "--font-cormorant",
  subsets: ["latin"],
  weight: ["500", "600"],
  style: ["normal", "italic"],
  display: "swap",
  preload: false,
});
const bodoni = Bodoni_Moda({ variable: "--font-bodoni", subsets: ["latin"], axes: ["opsz"], style: ["normal", "italic"], display: "swap", preload: false });

export const metadata: Metadata = {
  title: { default: "Readable · La tua libreria personale", template: "%s · Readable" },
  description: "Aggiungi un libro con l'ISBN o il codice a barre, guardalo in 3D e mettilo al suo posto sullo scaffale. Statistiche di lettura e consigli su misura.",
  appleWebApp: { capable: true, title: "Readable", statusBarStyle: "default" },
  applicationName: "Readable",
};

export const viewport: Viewport = {
  // Valore iniziale (Raccolto · Luna chiara): SincroTema lo allinea a `--carta` del tema attivo.
  themeColor: "#f8f3ea",
  viewportFit: "cover",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html
      lang="it"
      suppressHydrationWarning
      data-tema="raccolto"
      data-luna="chiara"
      className={`${newsreader.variable} ${instrument.variable} ${cormorant.variable} ${bodoni.variable} h-full`}
    >
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_APERTURA }} />
      </head>
      <body className="min-h-full bg-carta font-sans text-inchiostro">
        <SincroTema />
        <AperturaApp />
        <ToastProvider>{children}</ToastProvider>
        <Suspense>
          <NavigazioneLettore />
        </Suspense>
        <ServiceWorker />
      </body>
    </html>
  );
}
