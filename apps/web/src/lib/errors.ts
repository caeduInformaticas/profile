import type { Locale } from "@portfolio/content";
export function errorMessage(error: unknown, locale: Locale): string {
  const w = (es: string, en: string) => (locale === "es" ? es : en);
  const code =
    error && typeof error === "object" && "code" in error
      ? String(error.code)
      : error instanceof Error
        ? error.message
        : "";
  if (/permission-denied|unauthorized/.test(code))
    return w(
      "Esta cuenta no tiene permisos. Inicia sesión con la cuenta administradora.",
      "This account does not have permission. Sign in with the administrator account.",
    );
  if (/popup-closed|cancelled-popup/.test(code))
    return w(
      "Se cerró la ventana de Google. Puedes volver a intentarlo.",
      "The Google window was closed. You can try again.",
    );
  if (/unauthorized-domain/.test(code))
    return w(
      "Este dominio no está autorizado para iniciar sesión. Revisa los dominios de Authentication en Firebase.",
      "This domain is not authorized for sign-in. Check Firebase Authentication’s authorized domains.",
    );
  if (/content\/invalid/.test(code))
    return w(
      "El contenido tiene un formato no válido. Revisa el archivo JSON y sus traducciones.",
      "The content format is invalid. Check the JSON file and its translations.",
    );
  if (/quota-exceeded/.test(code))
    return w(
      "Se alcanzó el límite de almacenamiento. Revisa el uso del proyecto en Firebase.",
      "The storage quota was reached. Check the project usage in Firebase.",
    );
  return w(
    "No se pudo completar la operación. Comprueba tu conexión y vuelve a intentarlo.",
    "The operation could not be completed. Check your connection and try again.",
  );
}
