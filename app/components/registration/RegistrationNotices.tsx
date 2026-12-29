"use client";

import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { AlertTriangle, CircleCheck, FlaskConical, Info, Loader2, MailWarning, RotateCcw } from "lucide-react";
import TrialActivation from "@/app/components/registration/TrialActivation";
import { useAuth } from "@/src/hooks/useAuth";
import { useTrial } from "@/src/hooks/useTrial";
import { pacSetupNotice } from "@/src/lib/registration";
import { takePaidNotice } from "@/src/services/billing.services";
import { resendVerificationRequest, retryPacSetupRequest } from "@/src/services/registration.services";

/**
 * Registro de clientes: avisos de una cuenta recién creada. Sólo
 * experiencia de usuario; Laravel decide (no crea la organización sin
 * correo verificado ni deja emitir sin ella).
 */

const box = {
  success: "border-emerald-200 bg-emerald-50 text-emerald-900",
  info: "border-blue-200 bg-blue-50 text-blue-900",
  warning: "border-amber-200 bg-amber-50 text-amber-900",
  error: "border-red-200 bg-red-50 text-red-800",
} as const;

const actionClass =
  "inline-flex items-center gap-1.5 rounded-lg border border-current/20 bg-white px-3 py-1.5 text-xs font-semibold shadow-sm transition hover:bg-white/70 disabled:cursor-not-allowed disabled:opacity-60";

/** Correo sin verificar (sólo con el dato explícito: null). */
export function EmailVerificationNotice() {
  const { user } = useAuth();
  const [state, setState] = useState<{ sending: boolean; message: string | null; error: string | null }>({ sending: false, message: null, error: null });

  if (!user || user.email_verified_at !== null) return null;

  const resend = async () => {
    setState({ sending: true, message: null, error: null });
    try {
      const { message } = await resendVerificationRequest();
      setState({ sending: false, message, error: null });
    } catch (error: unknown) {
      setState({ sending: false, message: null, error: error instanceof Error ? error.message : "No se pudo enviar el enlace." });
    }
  };

  return (
    <div className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm ${box.warning}`}>
      <MailWarning className="h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        Confirma tu correo <strong className="font-semibold">{user.email}</strong> con el enlace que te enviamos.
        {state.message && <span role="status" className="mt-1 block">{state.message}</span>}
        {state.error && <span role="alert" className="mt-1 block text-red-700">{state.error}</span>}
      </p>
      <button type="button" onClick={() => void resend()} disabled={state.sending} className={actionClass}>
        {state.sending && <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />}
        Reenviar enlace
      </button>
    </div>
  );
}

/** Estado del alta en Facturapi, con "Reintentar" si el backend lo permite. */
export function PacSetupNoticeBox() {
  const { user, setUser } = useAuth();
  const [retrying, setRetrying] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const company = user?.company ?? null;
  const notice = pacSetupNotice(company?.pac_setup, user?.email_verified_at !== null);
  if (!user || !company || !notice) return null;

  const retry = async () => {
    setRetrying(true);
    setError(null);
    try {
      const pacSetup = await retryPacSetupRequest();
      setUser({ ...user, company: { ...company, pac_setup: pacSetup } });
    } catch (err: unknown) {
      setError(err instanceof Error ? err.message : "No se pudo reintentar el alta.");
    } finally {
      setRetrying(false);
    }
  };

  const Icon = notice.tone === "error" ? AlertTriangle : Info;

  return (
    <div role={notice.tone === "error" ? "alert" : "status"} className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm ${box[notice.tone]}`}>
      <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
      <p className="min-w-0 flex-1">
        {notice.message}
        {error && <span className="mt-1 block font-medium">{error}</span>}
      </p>
      {notice.canRetry && (
        <button type="button" onClick={() => void retry()} disabled={retrying} className={actionClass}>
          {retrying ? <Loader2 className="h-3.5 w-3.5 animate-spin" aria-hidden="true" /> : <RotateCcw className="h-3.5 w-3.5" aria-hidden="true" />}
          Reintentar
        </button>
      )}
    </div>
  );
}

function formatDate(value: string): string {
  const [year, month, day] = value.split("-");
  return year && month && day ? `${day}/${month}/${year}` : value;
}

/**
 * Modo prueba: facturas sin validez fiscal con el paquete de prueba, o el
 * botón para activarla si aún no lo hace (en /pages/subscriptions no: esa
 * pantalla ya lo muestra).
 */
export function TrialNotice() {
  const pathname = usePathname();
  const trial = useTrial();

  if (trial?.status === "available" && pathname !== "/pages/subscriptions") {
    return (
      <div role="note" className={`flex flex-wrap items-center gap-3 rounded-xl border p-3 text-sm ${box.info}`}>
        <p className="min-w-0 flex-1">
          <strong className="font-semibold">Modo prueba:</strong> prueba la facturación con {trial.total} facturas sin validez fiscal.
        </p>
        <TrialActivation trial={trial} />
      </div>
    );
  }

  if (!trial?.active) return null;

  return (
    <div role="note" className={`flex items-center gap-3 rounded-xl border p-3 text-sm ${box.info}`}>
      <FlaskConical className="h-4 w-4 shrink-0" aria-hidden="true" />
      <p>
        <strong className="font-semibold">Modo prueba:</strong> tus facturas no tienen validez fiscal. Te quedan {trial.remaining} de {trial.total} facturas de prueba
        {trial.expires_at ? ` (vence el ${formatDate(trial.expires_at)})` : ""}.
      </p>
    </div>
  );
}

/** Al volver de pagar, en el inicio y una sola vez (lo deja la página de regreso). */
export function PaidNotice() {
  const pathname = usePathname();
  const [plan, setPlan] = useState<string | null>(null);

  useEffect(() => {
    if (pathname !== "/pages/dashboard") return;
    let mounted = true;
    void Promise.resolve().then(() => {
      if (!mounted) return;
      const paid = takePaidNotice();
      if (paid !== null) setPlan(paid);
    });
    return () => {
      mounted = false;
    };
  }, [pathname]);

  if (plan === null) return null;

  return (
    <div role="status" className={`flex items-center gap-3 rounded-xl border p-3 text-sm ${box.success}`}>
      <CircleCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
      <p>
        <strong className="font-semibold">Pago confirmado:</strong> tu plan {plan} ya está activo.
      </p>
    </div>
  );
}

/** Los avisos del encabezado del panel. */
export default function RegistrationNotices() {
  return (
    <div className="mb-4 space-y-2 empty:hidden">
      <PaidNotice />
      <EmailVerificationNotice />
      <PacSetupNoticeBox />
      <TrialNotice />
    </div>
  );
}
