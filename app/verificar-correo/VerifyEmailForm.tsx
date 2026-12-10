"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Loader2 } from "lucide-react";
import AuthCard from "@/app/components/auth/AuthCard";
import { clearLinkFromAddressBar } from "@/app/restablecer-contrasena/ResetPasswordForm";
import { useAuth } from "@/src/hooks/useAuth";
import { getToken } from "@/src/services/auth.services";
import { resendVerificationRequest, verifyEmailRequest } from "@/src/services/registration.services";

export const INCOMPLETE_LINK_MESSAGE = "El enlace no es válido o está incompleto. Pide uno nuevo desde tu cuenta.";

/** `#token=…`, tal como lo arma VerifyEmailNotification en Laravel. */
export function readVerificationToken(hash: string): string | null {
  const token = new URLSearchParams(hash.startsWith("#") ? hash.slice(1) : hash).get("token")?.trim() ?? "";
  return token === "" ? null : token;
}

type State =
  | { kind: "verifying" }
  | { kind: "verified"; message: string }
  | { kind: "failed"; message: string };

/**
 * Registro de clientes: confirma el correo con el enlace que mandó Laravel.
 * El token va después de `#` (nunca llega a un servidor ni a un Referer),
 * se borra de la barra de direcciones y se canjea una sola vez.
 */
export default function VerifyEmailForm() {
  const { refreshUser } = useAuth();
  const [token] = useState<string | null>(() => readVerificationToken(window.location.hash));
  const [hasSession] = useState(() => getToken() !== null);
  const [state, setState] = useState<State>(token ? { kind: "verifying" } : { kind: "failed", message: INCOMPLETE_LINK_MESSAGE });
  const [resend, setResend] = useState<{ sending: boolean; message: string | null; error: string | null }>({ sending: false, message: null, error: null });
  // StrictMode monta los efectos dos veces en desarrollo: el token es de un solo uso.
  const started = useRef(false);

  useEffect(() => {
    clearLinkFromAddressBar();
    if (!token || started.current) return;
    started.current = true;

    verifyEmailRequest(token)
      .then((message) => {
        setState({ kind: "verified", message });
        if (getToken()) void refreshUser().catch(() => null);
      })
      .catch((error: unknown) => setState({ kind: "failed", message: error instanceof Error ? error.message : INCOMPLETE_LINK_MESSAGE }));
  }, [token, refreshUser]);

  const sendAgain = async () => {
    setResend({ sending: true, message: null, error: null });
    try {
      const { message } = await resendVerificationRequest();
      setResend({ sending: false, message, error: null });
    } catch (error: unknown) {
      setResend({ sending: false, message: null, error: error instanceof Error ? error.message : "No se pudo enviar el enlace." });
    }
  };

  const linkClass = "font-semibold text-[#2563EB] hover:text-[#1D4ED8]";

  return (
    <AuthCard title="Verificar correo">
      {state.kind === "verifying" && (
        <p role="status" className="flex items-center gap-2.5 text-sm text-[#64748B]">
          <Loader2 className="h-4 w-4 animate-spin text-[#2563EB]" aria-hidden="true" />
          Verificando tu correo…
        </p>
      )}

      {state.kind === "verified" && (
        <div className="space-y-4">
          <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
            {state.message}
          </p>
          {hasSession ? (
            <Link href="/pages/dashboard" className={linkClass}>
              Ir al panel
            </Link>
          ) : (
            <Link href="/login" className={linkClass}>
              Iniciar sesión
            </Link>
          )}
        </div>
      )}

      {state.kind === "failed" && (
        <div className="space-y-4">
          <p role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
            {state.message}
          </p>
          {resend.message && (
            <p role="status" className="rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700">
              {resend.message}
            </p>
          )}
          {resend.error && <p className="text-sm text-red-600">{resend.error}</p>}
          {hasSession ? (
            <button
              type="button"
              onClick={() => void sendAgain()}
              disabled={resend.sending}
              className="flex h-11 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
            >
              {resend.sending && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
              Enviar un enlace nuevo
            </button>
          ) : (
            <p className="text-sm text-[#64748B]">
              Para pedir otro enlace,{" "}
              <Link href="/login" className={linkClass}>
                Iniciar sesión
              </Link>
              .
            </p>
          )}
        </div>
      )}
    </AuthCard>
  );
}
