"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import AuthCard from "@/app/components/auth/AuthCard";
import TextField, { TermsCheckbox } from "@/app/components/auth/TextField";
import { useAuth } from "@/src/hooks/useAuth";
import { registrantErrors, splitDisplayName, type RegistrantErrors } from "@/src/lib/registration";
import { RegistrationError, clearSignupTicket, readSignupTicket, type SignupTicket } from "@/src/services/registration.services";

export const EXPIRED_MESSAGE = "La solicitud de registro expiró o se abrió en otra pestaña. Vuelve a elegir Google o Microsoft.";

type Problem = { kind: "expired" } | { kind: "taken"; message: string } | { kind: "error"; message: string };

/**
 * Registro de clientes con Google o Microsoft. /auth/callback dejó en
 * sessionStorage el ticket y el verifier PKCE; el correo ya lo verificó el
 * proveedor y no se puede cambiar. Falta nombre, apellidos, teléfono y la
 * aceptación de términos.
 */
export default function SocialSignupForm() {
  const router = useRouter();
  const { registerSocial } = useAuth();
  // Se lee una sola vez: si falta o se gasta, la pantalla pide empezar de nuevo.
  const [ticket] = useState<SignupTicket | null>(() => readSignupTicket());
  const [values, setValues] = useState(() => ({ ...splitDisplayName(ticket?.name), phone: "", accepted_terms: false }));
  const [errors, setErrors] = useState<RegistrantErrors>({});
  const [problem, setProblem] = useState<Problem | null>(ticket ? null : { kind: "expired" });
  const [saving, setSaving] = useState(false);

  const update = (patch: Partial<typeof values>, field: keyof RegistrantErrors) => {
    setValues((current) => ({ ...current, ...patch }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const handleSubmit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!ticket) return;

    const payload = {
      first_name: values.first_name.trim(),
      last_name: values.last_name.trim(),
      phone: values.phone.trim(),
      accepted_terms: values.accepted_terms,
    };
    const found = registrantErrors(payload);
    setErrors(found);
    setProblem(null);
    if (Object.keys(found).length > 0) return;

    setSaving(true);
    try {
      await registerSocial({ signup_token: ticket.signup_token, code_verifier: ticket.verifier, ...payload });
      clearSignupTicket();
      router.replace("/registro/completar");
    } catch (error: unknown) {
      setSaving(false);

      if (error instanceof RegistrationError && error.code === "EMAIL_TAKEN") {
        clearSignupTicket();
        setProblem({ kind: "taken", message: error.message });
      } else if (error instanceof RegistrationError && error.code === "SIGNUP_TOKEN_INVALID") {
        clearSignupTicket();
        setProblem({ kind: "expired" });
      } else if (error instanceof RegistrationError && Object.keys(error.errors).length > 0) {
        setErrors(Object.fromEntries(Object.entries(error.errors).map(([field, messages]) => [field, messages[0]])));
      } else {
        setProblem({ kind: "error", message: error instanceof Error ? error.message : "No se pudo crear la cuenta." });
      }
    }
  };

  const finished = problem?.kind === "expired" || problem?.kind === "taken";

  return (
    <AuthCard
      title="Crea tu cuenta"
      description={finished ? undefined : "Tu proveedor ya confirmó tu correo. Completa tus datos para empezar con 3 facturas de prueba."}
      footer={
        <Link href="/login" className="font-semibold text-[#2563EB] hover:text-[#1D4ED8]">
          Volver a iniciar sesión
        </Link>
      }
    >
      {problem && (
        <div role="alert" className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {problem.kind === "expired" ? EXPIRED_MESSAGE : problem.message}
          {problem.kind === "expired" && (
            <Link href="/login" className="mt-2 block font-semibold text-[#2563EB] hover:text-[#1D4ED8]">
              Volver a intentarlo
            </Link>
          )}
          {problem.kind === "taken" && (
            <Link href="/login" className="mt-2 block font-semibold text-[#2563EB] hover:text-[#1D4ED8]">
              Iniciar sesión
            </Link>
          )}
        </div>
      )}

      {ticket && !finished && (
        <form className="space-y-4" onSubmit={handleSubmit} noValidate aria-label="Crear cuenta">
          <TextField id="email" label="Correo electrónico" type="email" value={ticket.email} readOnly hint="Lo confirmó tu proveedor; no se puede cambiar." />
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <TextField
              id="first_name"
              label="Nombre(s)"
              autoComplete="given-name"
              maxLength={100}
              value={values.first_name}
              onChange={(event) => update({ first_name: event.target.value }, "first_name")}
              error={errors.first_name}
            />
            <TextField
              id="last_name"
              label="Apellidos"
              autoComplete="family-name"
              maxLength={100}
              value={values.last_name}
              onChange={(event) => update({ last_name: event.target.value }, "last_name")}
              error={errors.last_name}
            />
          </div>
          <TextField
            id="phone"
            label="Teléfono móvil / WhatsApp"
            type="tel"
            autoComplete="tel"
            maxLength={20}
            placeholder="55 1234 5678"
            value={values.phone}
            onChange={(event) => update({ phone: event.target.value }, "phone")}
            error={errors.phone}
          />
          <TermsCheckbox
            checked={values.accepted_terms}
            onChange={(checked) => update({ accepted_terms: checked }, "accepted_terms")}
            error={errors.accepted_terms}
          />
          <button
            type="submit"
            disabled={saving}
            className="flex h-12 w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] text-sm font-semibold text-white shadow-sm transition hover:bg-[#1D4ED8] disabled:cursor-not-allowed disabled:opacity-60"
          >
            {saving && <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
            {saving ? "Creando cuenta…" : "Crear mi cuenta"}
          </button>
        </form>
      )}
    </AuthCard>
  );
}
