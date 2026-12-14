import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "La tua libreria",
    short_name: "Libreria",
    description: "La tua libreria personale, statistiche di lettura e consigli su misura.",
    lang: "it",
    start_url: "/libreria",
    display: "standalone",
    background_color: "#fbf8f3",
    theme_color: "#b45309",
    icons: [
      { src: "/icons/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icons/icon-512.png", sizes: "512x512", type: "image/png" },
      { src: "/icons/icon-maskable-512.png", sizes: "512x512", type: "image/png", purpose: "maskable" },
    ],
  };
}
