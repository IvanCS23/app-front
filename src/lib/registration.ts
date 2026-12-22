import { PASSWORD_MIN_LENGTH } from "@/src/lib/passwordRules";
import type { PacSetupState } from "@/src/services/auth.services";
import type { TrialRequirement } from "@/src/services/registration.services";

/**
 * Registro de clientes: ayuda de UX con las mismas reglas y textos que
 * ValidatesRegistrant en Laravel (que vuelve a validar). Si cambian allá,
 * cambian aquí.
 */
export interface RegistrantInput {
  first_name: string;
  last_name: string;
  phone: string;
  accepted_terms: boolean;
}

export type RegistrantErrors = Partial<Record<keyof RegistrantInput, string>>;

const PHONE_PATTERN = /^\+?[0-9][0-9 -]{6,18}[0-9]$/;

export function registrantErrors(input: RegistrantInput): RegistrantErrors {
  const errors: RegistrantErrors = {};
  const firstName = input.first_name.trim();
  const lastName = input.last_name.trim();
  const phone = input.phone.trim();

  if (firstName === "") errors.first_name = "Escribe tu nombre.";
  else if (firstName.length > 100) errors.first_name = "El nombre admite hasta 100 caracteres.";

  if (lastName === "") errors.last_name = "Escribe tus apellidos.";
  else if (lastName.length > 100) errors.last_name = "Los apellidos admiten hasta 100 caracteres.";

  if (phone === "") errors.phone = "Escribe tu teléfono.";
  else if (phone.length > 20) errors.phone = "El teléfono admite hasta 20 caracteres.";
  else if (!PHONE_PATTERN.test(phone)) errors.phone = "Escribe un teléfono válido (sólo números, con lada opcional).";

  if (!input.accepted_terms) errors.accepted_terms = "Debes aceptar los términos y condiciones.";

  return errors;
}

/** Nombre del proveedor → nombre(s) y apellidos para prellenar (la persona lo corrige). */
export function splitDisplayName(name: string | null | undefined): { first_name: string; last_name: string } {
  const parts = (name ?? "").trim().split(/\s+/).filter(Boolean);

  return { first_name: parts[0] ?? "", last_name: parts.slice(1).join(" ") };
}

export interface PacSetupNotice {
  tone: "info" | "error";
  message: string;
  canRetry: boolean;
}

/** Aviso del alta en Facturapi; null si no hay nada que decir. */
export function pacSetupNotice(state: PacSetupState | null | undefined, emailVerified: boolean): PacSetupNotice | null {
  if (!state || state.status === "ready") return null;

  if (state.status === "failed") {
    return {
      tone: "error",
      message: state.message ?? "No pudimos terminar el alta de facturación. Vuelve a intentarlo.",
      canRetry: state.can_retry,
    };
  }

  return {
    tone: "info",
    message: emailVerified
      ? "Estamos preparando tu organización de facturación. Podrás emitir facturas en cuanto termine; esto suele tardar unos minutos."
      : "Tu organización de facturación se creará en cuanto verifiques tu correo. Revisa tu bandeja de entrada.",
    canRetry: false,
  };
}

const TRIAL_REQUIREMENTS: Record<TrialRequirement, string> = {
  email_verified: "confirmar tu correo",
  fiscal_data: "completar tus datos fiscales",
  pac_setup: "terminar tu alta de facturación",
  pac_organization: "que soporte vincule tu organización de facturación",
};

/** Por qué no se puede activar la prueba todavía; null si ya se puede. */
export function trialMissingMessage(missing: TrialRequirement[]): string | null {
  if (missing.length === 0) return null;

  const steps = new Intl.ListFormat("es", { type: "conjunction" }).format(missing.map((requirement) => TRIAL_REQUIREMENTS[requirement]));
  return `Para activarla falta: ${steps}.`;
}

export interface EmailRegistrationInput extends RegistrantInput {
  email: string;
  password: string;
  password_confirmation: string;
}

export type EmailRegistrationErrors = Partial<Record<keyof EmailRegistrationInput, string>>;

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;

/**
 * Registro con correo: RegisterRequest + PasswordValidationRules. Del
 * resto de las reglas de la contraseña (mayúsculas, símbolos, filtraciones)
 * responde Laravel; aquí sólo lo que se puede revisar sin servidor.
 */
export function emailRegistrationErrors(input: EmailRegistrationInput): EmailRegistrationErrors {
  const errors: EmailRegistrationErrors = registrantErrors(input);
  const email = input.email.trim();

  if (email === "") errors.email = "Escribe tu correo.";
  else if (email.length > 255) errors.email = "El correo admite hasta 255 caracteres.";
  else if (!EMAIL_PATTERN.test(email)) errors.email = "Escribe un correo válido.";

  if (input.password === "") errors.password = "Escribe la contraseña nueva.";
  else if (input.password.length < PASSWORD_MIN_LENGTH) errors.password = `La contraseña debe tener al menos ${PASSWORD_MIN_LENGTH} caracteres.`;

  if (input.password !== "" && input.password !== input.password_confirmation) {
    errors.password_confirmation = "La confirmación no coincide con la contraseña nueva.";
  }

  return errors;
}
