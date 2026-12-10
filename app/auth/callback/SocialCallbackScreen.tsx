"use client";

import { useEffect, useRef } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { useAuth } from "@/src/hooks/useAuth";
import {
  SocialLoginError,
  isSocialSignupRequired,
  normalizeSocialError,
  takeSocialVerifier,
  type SocialErrorCode,
} from "@/src/services/socialAuth.services";
import { saveSignupTicket } from "@/src/services/registration.services";

/**
 * Recibe ?code= o ?error= de Laravel y hace un solo canje. El código sólo
 * sirve con el verifier que /login guardó en sessionStorage de esta pestaña.
 * Si el correo no tiene cuenta, el canje devuelve un ticket de registro: se
 * guarda con el mismo verifier (lo exige POST /api/register/social) y se
 * sigue en /registro/social.
 */
export default function SocialCallbackScreen() {
  const router = useRouter();
  const { loginWithSocialCode } = useAuth();
  // StrictMode monta los efectos dos veces en desarrollo: el código es de un
  // solo uso, así que el canje sólo se intenta la primera.
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;

    const params = new URLSearchParams(window.location.search);
    window.history.replaceState(null, "", window.location.pathname);
    const verifier = takeSocialVerifier();

    const backToLogin = (code: SocialErrorCode) => router.replace(`/login?social_error=${code}`);

    if (params.has("error")) {
      backToLogin(normalizeSocialError(params.get("error")));
      return;
    }

    const code = params.get("code");
    if (!code) {
      backToLogin("provider_error");
      return;
    }

    if (!verifier) {
      backToLogin("session_expired");
      return;
    }

    // Una contraseña temporal la descarta Laravel en el canje: va directo
    // al panel (si aun así llegara la bandera, la guardia de AppLayout manda).
    loginWithSocialCode(code, verifier)
      .then((result) => {
        if (isSocialSignupRequired(result)) {
          saveSignupTicket({ signup_token: result.signup_token, email: result.email, name: result.name, verifier });
          router.replace("/registro/social");
          return;
        }
        router.replace("/pages/dashboard");
      })
      .catch((error: unknown) => backToLogin(error instanceof SocialLoginError ? error.code : "provider_error"));
  }, [router, loginWithSocialCode]);

  return (
    <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] px-6">
      <p role="status" className="flex items-center gap-2.5 text-sm text-[#64748B]">
        <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
        Iniciando sesión…
      </p>
    </main>
  );
}
