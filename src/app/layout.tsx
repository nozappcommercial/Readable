import type { Metadata, Viewport } from "next";
import { Inter, Lora } from "next/font/google";
import "./globals.css";

const sans = Inter({ variable: "--font-sans-app", subsets: ["latin"] });
const serif = Lora({ variable: "--font-serif-app", subsets: ["latin"] });

export const metadata: Metadata = {
  title: { default: "La tua libreria", template: "%s · La tua libreria" },
  description: "La tua libreria personale, statistiche di lettura e consigli su misura.",
  appleWebApp: { capable: true, title: "Libreria", statusBarStyle: "default" },
};

export const viewport: Viewport = {
  themeColor: "#b45309",
};

export default function RootLayout({ children }: LayoutProps<"/">) {
  return (
    <html lang="it" className={`${sans.variable} ${serif.variable} h-full antialiased`}>
      <body className="min-h-full font-sans">{children}</body>
    </html>
  );
}
