import type { Metadata } from "next";
import { ImpostazioniView } from "@/modules/profilo/components/ImpostazioniView";

export const metadata: Metadata = { title: "Impostazioni" };

export default function ImpostazioniPage() {
  return <ImpostazioniView />;
}
