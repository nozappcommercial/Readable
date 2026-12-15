import { Logo } from "@/ui/Logo";

/**
 * Apertura dell'app installata: dopo lo splash di sistema (fondo carta + icona, dal manifest)
 * il ripiano si stende, i tre dorsi salgono, l'ultimo si appoggia e cade il segnalibro.
 * Solo in modalità standalone, una volta per sessione, mai con movimento ridotto.
 * Lo script parte prima del primo paint, così il contenuto non lampeggia sotto.
 */
export const SCRIPT_APERTURA = `(function(){try{var d=document.documentElement,s=matchMedia('(display-mode: standalone)').matches||navigator.standalone===true;if(!s||sessionStorage.getItem('readable.apertura')||matchMedia('(prefers-reduced-motion: reduce)').matches)return;sessionStorage.setItem('readable.apertura','1');d.setAttribute('data-apertura','');setTimeout(function(){d.removeAttribute('data-apertura')},2100);}catch(e){}})();`;

export function AperturaApp() {
  return (
    <div className="apertura-app" aria-hidden="true">
      <Logo size={40} />
    </div>
  );
}
