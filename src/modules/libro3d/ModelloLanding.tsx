"use client";

import { BookModel3D } from "./BookModel3D";

const LIBRO = {
  id: "readable-landing",
  title: "Le stagioni del faro",
  authors: ["Irene Valli"],
  page_count: 320,
  height_cm: 21,
  cover_url: null,
  cover_thumb_url: null,
  description: "Un'isola, un faro e quattro stagioni per imparare a restare. Un romanzo di mare, di luce e di lettere mai spedite.",
};

/** Modello 3D decorativo della landing: oscilla da solo, nessun gesto. */
export function ModelloLanding() {
  return <BookModel3D libro={LIBRO} modalita="statico" altezza2D={300} />;
}
