import type { Metadata } from "next";
import VerifyEmailScreen from "./VerifyEmailScreen";

/**
 * Registro de clientes: el enlace del correo trae el token después de `#`,
 * que no llega a ningún servidor. La página lo lee, lo borra de la barra de
 * direcciones y no envía Referer (aquí y en next.config.ts).
 */
export const metadata: Metadata = {
  title: "Verificar correo · FacturaPro",
  referrer: "no-referrer",
  robots: { index: false, follow: false },
};

export default function VerificarCorreoPage() {
  return <VerifyEmailScreen />;
}
