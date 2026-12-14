import { Badge } from "@/ui/Stato";
import { IconaAereo, IconaAvviso, IconaMatita, IconaSpuntaCerchio } from "@/ui/icone";
import { STATI_ARTICOLO, type StatoArticolo } from "../types";

export function StatoArticoloBadge({ stato }: { stato: StatoArticolo }) {
  const conf = {
    draft: { tono: "neutro" as const, icona: <IconaMatita size={14} /> },
    submitted: { tono: "blu" as const, icona: <IconaAereo size={14} /> },
    published: { tono: "verde" as const, icona: <IconaSpuntaCerchio size={14} /> },
    rejected: { tono: "rosso" as const, icona: <IconaAvviso size={14} /> },
  }[stato];
  return (
    <Badge tono={conf.tono} icona={conf.icona}>
      {STATI_ARTICOLO[stato]}
    </Badge>
  );
}
