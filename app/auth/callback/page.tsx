import type { Metadata } from "next";
import SocialCallbackScreen from "./SocialCallbackScreen";

/**
 * FAC-9: Laravel vuelve aquí del login con Google o Microsoft con ?code= (un
 * solo uso, 60 s) o ?error=. La página borra el código de la barra de
 * direcciones, no envía Referer (aquí y en next.config.ts) ni carga scripts
 * de terceros.
 */
export const metadata: Metadata = {
  title: "Iniciando sesión · FacturaPro",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function SocialCallbackPage() {
  return <SocialCallbackScreen />;
}
