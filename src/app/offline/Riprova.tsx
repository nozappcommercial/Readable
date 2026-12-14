"use client";

import { useEffect } from "react";
import { Button } from "@/ui/Button";

/** «Riprova» ricarica; si riprova da solo all'evento online. */
export function Riprova() {
  useEffect(() => {
    const online = () => location.reload();
    window.addEventListener("online", online);
    return () => window.removeEventListener("online", online);
  }, []);
  return (
    <Button className="mt-8" onClick={() => location.reload()}>
      Riprova
    </Button>
  );
}
