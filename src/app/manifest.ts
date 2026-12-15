import type { MetadataRoute } from "next";
import { iconaVersionata } from "@/lib/icone";

export default function manifest(): MetadataRoute.Manifest {
  return {
    // Identità fissa dell'app installata: è quella che Chrome ricavava finora da start_url. Se un giorno cambia
    // start_url, l'app installata resta la stessa invece di diventarne una nuova.
    id: "/libreria",
    name: "Readable",
    short_name: "Readable",
    description: "La tua libreria personale: aggiungi un libro con l'ISBN, guardalo in 3D e mettilo al suo posto.",
    lang: "it",
    start_url: "/libreria",
    display: "standalone",
    background_color: "#f8f3ea",
    theme_color: "#f8f3ea",
    // Indirizzi con l'impronta del file: un logo nuovo arriva da solo alle app già installate (Android e computer).
    icons: [
      { src: iconaVersionata("/icons/icon-192.png"), sizes: "192x192", type: "image/png", purpose: "any" },
      { src: iconaVersionata("/icons/icon-512.png"), sizes: "512x512", type: "image/png", purpose: "any" },
      { src: iconaVersionata("/icons/icon-maskable-512.png"), sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
