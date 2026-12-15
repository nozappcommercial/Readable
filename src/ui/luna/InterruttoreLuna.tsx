"use client";

import { cx } from "../Button";
import { useTema } from "../tema/useTema";

/**
 * Interruttore Luna chiara / Luna scura (68 × 38). Vero = Luna scura.
 * L'aspetto segue `html[data-luna]` (CSS `.interruttore-luna`), così è giusto già al primo paint.
 * Clic o Spazio alternano e impostano `luna` esplicitamente (non più `sistema`).
 * `ruolo="menuitemcheckbox"` dentro `MenuProfilo`, dove un `switch` non è ammesso.
 */
export function InterruttoreLuna({ ruolo = "switch", className, tabIndex }: { ruolo?: "switch" | "menuitemcheckbox"; className?: string; tabIndex?: number }) {
  const { lunaEffettiva, setLuna } = useTema();
  const scura = lunaEffettiva === "scura";
  return (
    <button
      type="button"
      role={ruolo}
      aria-checked={scura}
      aria-label="Luna scura"
      tabIndex={tabIndex}
      onClick={() => setLuna(scura ? "chiara" : "scura")}
      className={cx("interruttore-luna", className)}
    >
      <span className="interruttore-luna-pomello" aria-hidden="true">
        <span className="interruttore-luna-ombra" />
      </span>
    </button>
  );
}
