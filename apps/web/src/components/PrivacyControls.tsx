import { useEffect, useState, useSyncExternalStore } from "react";
import type { Locale } from "@portfolio/content";
import { Dialog, words } from "./UI";
import { getPreferences, openPrivacyPreferences, privacySignal, setPreferences, subscribePreferences } from "../lib/privacy";

export function PrivacyButton({ locale }: { locale: Locale }) {
  return <button type="button" className="text-link privacy-link" onClick={openPrivacyPreferences}>{words(locale, "Preferencias de privacidad", "Privacy preferences")}</button>;
}
export function PrivacyControls() {
  const preferences = useSyncExternalStore(subscribePreferences, getPreferences);
  const [open, setOpen] = useState(false);
  const [basic, setBasic] = useState(preferences.basic);
  const [optional, setOptional] = useState(preferences.optional === "accepted");
  const [locale, setLocale] = useState<Locale>(location.pathname.startsWith("/en") ? "en" : "es");
  useEffect(() => {
    const show = () => { setBasic(getPreferences().basic); setOptional(getPreferences().optional === "accepted"); setLocale(location.pathname.startsWith("/en") ? "en" : "es"); setOpen(true); };
    window.addEventListener("portfolio:privacy", show);
    const observer = new MutationObserver(() => setLocale(document.documentElement.lang.startsWith("en") ? "en" : "es"));
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ["lang"] });
    return () => { window.removeEventListener("portfolio:privacy", show); observer.disconnect(); };
  }, []);
  const w = (es: string, en: string) => words(locale, es, en);
  const gpc = privacySignal();
  const choose = (accepted: boolean) => setPreferences({ basic: preferences.basic, optional: accepted ? "accepted" : "rejected" });
  return <>
    {preferences.optional === "pending" && !open && <aside className="privacy-banner" aria-label={w("Opciones de privacidad", "Privacy choices")}>
      <div><strong>{w("Tu visita, tus preferencias", "Your visit, your preferences")}</strong>
        <p>{w("Contamos interacciones básicas sin cookies de seguimiento. Puedes desactivarlas en Preferencias. Google Analytics y Performance solo se activan si aceptas; los registros técnicos del sitio funcionan por separado.", "We count basic interactions without tracking cookies. You can disable them in Preferences. Google Analytics and Performance only run if you accept; technical site logs operate separately.")}</p>
        {gpc && <p>{w("Global Privacy Control está activo: no enviamos mediciones desde tu navegador.", "Global Privacy Control is active: we do not send browser measurements.")}</p>}
      </div>
      <div className="privacy-actions">
        <button className="button button-small button-secondary" onClick={() => choose(false)}>{w("Rechazar analítica opcional", "Reject optional analytics")}</button>
        <button className="button button-small button-secondary" disabled={gpc} onClick={() => choose(true)}>{w("Aceptar analítica opcional", "Accept optional analytics")}</button>
        <PrivacyButton locale={locale} />
        <a className="text-link" href={`/${locale}/privacy`}>{w("Leer privacidad", "Read privacy notice")}</a>
      </div>
    </aside>}
    {open && <Dialog title={w("Preferencias de privacidad", "Privacy preferences")} onClose={() => setOpen(false)} footer={<button className="button button-primary" onClick={() => { setPreferences({ basic, optional: optional ? "accepted" : "rejected" }); setOpen(false); }}>{w("Guardar preferencias", "Save preferences")}</button>}>
      <div className="privacy-options">
        <label><input type="checkbox" checked={basic && !gpc} disabled={gpc} onChange={(e) => setBasic(e.target.checked)} /> <span>{w("Estadísticas básicas", "Basic statistics")}</span></label>
        <p>{w("Conteos de páginas y clics, errores y rendimiento, sin identificadores persistentes. Desactivar esta opción detiene los envíos al recolector propio.", "Page and click counts, errors and performance, without persistent identifiers. Disabling this stops submissions to our own collector.")}</p>
        <label><input type="checkbox" checked={optional && !gpc} disabled={gpc} onChange={(e) => setOptional(e.target.checked)} /> <span>{w("Analítica opcional de Google", "Optional Google analytics")}</span></label>
        <p>{w("Google Analytics y Firebase Performance. Puede utilizar cookies para medir sesiones y comportamiento.", "Google Analytics and Firebase Performance. May use cookies to measure sessions and behavior.")}</p>
        {gpc && <p>{w("Tu señal Global Privacy Control mantiene ambas opciones desactivadas.", "Your Global Privacy Control signal keeps both options disabled.")}</p>}
        <p>{w("Los registros técnicos de Hosting, incluida la IP y ubicación aproximada, se gestionan por separado. Retirar permisos no borra información ya enviada.", "Technical Hosting logs, including IP and approximate location, are managed separately. Withdrawing permission does not delete information already sent.")}</p>
        <a className="text-link" href={`/${locale}/privacy`}>{w("Leer privacidad", "Read privacy notice")}</a>
      </div>
    </Dialog>}
  </>;
}
