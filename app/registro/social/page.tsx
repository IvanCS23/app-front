import type { Metadata } from "next";
import SocialSignupScreen from "./SocialSignupScreen";

/**
 * Registro de clientes con Google o Microsoft. El ticket vive en
 * sessionStorage de la pestaña; la pantalla no se indexa ni manda Referer.
 */
export const metadata: Metadata = {
  title: "Crear cuenta · FacturaPro",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function RegistroSocialPage() {
  return <SocialSignupScreen />;
}
