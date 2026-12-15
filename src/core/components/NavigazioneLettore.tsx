import { ETICHETTE_RUOLO, getPreferenzeTema, getProfilo } from "@/core/auth";
import { AllineaTema } from "@/ui/tema/AllineaTema";
import { NavigazionePersistente } from "./NavigazionePersistente";

/**
 * Nel layout radice: barra mobile, luna e profilo per chi ha fatto l'accesso.
 * Stanno qui e non nei layout delle sezioni perché il layout radice non si smonta mai: passando da un'altra
 * sezione al Blog (che ha un layout suo) la barra anima il cambio di voce e l'avatar non ricompare in ritardo.
 */
export async function NavigazioneLettore() {
  const [profilo, tema] = await Promise.all([getProfilo(), getPreferenzeTema()]);
  if (!profilo) return null;
  return (
    <>
      <AllineaTema account={tema} />
      <NavigazionePersistente profilo={{ nome: profilo.display_name, ruolo: ETICHETTE_RUOLO[profilo.role], email: profilo.email }} />
    </>
  );
}
