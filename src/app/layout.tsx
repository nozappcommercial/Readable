import type { Metadata, Viewport } from "next";
import { Instrument_Sans, Newsreader } from "next/font/google";
import { ToastProvider } from "@/ui/Toast";
import { ServiceWorker } from "@/core/components/ServiceWorker";
import { AperturaApp, SCRIPT_APERTURA } from "@/core/components/AperturaApp";
import "./globals.css";

const newsreader = Newsreader({
  variable: "--font-newsreader",
  subsets: ["latin", "latin-ext"],
  axes: ["opsz"],
  style: ["normal", "italic"],
});
const instrument = Instrument_Sans({ variable: "--font-instrument", subsets: ["latin", "latin-ext"] });

export const metadata: Metadata = {
  title: { default: "Readable · La tua libreria personale", template: "%s · Readable" },
  description: "Aggiungi un libro con l'ISBN o il codice a barre, guardalo in 3D e mettilo al suo posto sullo scaffale. Statistiche di lettura e consigli su misura.",
  appleWebApp: { capable: true, title: "Readable", statusBarStyle: "default" },
  applicationName: "Readable",
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f8f3ea" },
    { media: "(prefers-color-scheme: dark)", color: "#17130f" },
  ],
  viewportFit: "cover",
};

/** Applica il tema prima del primo paint, senza flash (localStorage readable.tema: chiaro | scuro | sistema). */
const SCRIPT_TEMA = `(function(){try{var t=localStorage.getItem('readable.tema')||'sistema';var s=t==='scuro'||(t==='sistema'&&matchMedia('(prefers-color-scheme: dark)').matches);document.documentElement.classList.toggle('dark',s);}catch(e){}})();`;

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="it" suppressHydrationWarning className={`${newsreader.variable} ${instrument.variable} h-full`}>
      <head>
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_TEMA }} />
        <script dangerouslySetInnerHTML={{ __html: SCRIPT_APERTURA }} />
      </head>
      <body className="min-h-full bg-carta font-sans text-inchiostro">
        <AperturaApp />
        <ToastProvider>{children}</ToastProvider>
        <ServiceWorker />
      </body>
    </html>
  );
}
