"use client";

import { useEffect } from "react";
import { aggiornaColoreBrowser, seguiSistema } from "./useTema";

/** Nel layout radice: colore del browser dal tema e, con `luna = sistema`, segue il sistema operativo. */
export function SincroTema() {
  useEffect(() => {
    aggiornaColoreBrowser();
    return seguiSistema();
  }, []);
  return null;
}
