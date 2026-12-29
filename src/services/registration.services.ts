import { API_URL } from "@/src/config/api";
import { AccountFormError, type AuthCompany, type LoginResponse, type PacSetupState } from "@/src/services/auth.services";
import { getStamps } from "@/src/services/billing.services";
import { CompanyApiError } from "@/src/services/company.services";
import { getAuthHeaders, tooManyAttemptsMessage, translateApiMessage } from "@/src/services/http";
import type { CompanyFiscalInput } from "@/src/types/company";
import type { FiscalIssue } from "@/src/types/sat";

/**
 * Registro de clientes: alta con correo o con Google/Microsoft, verificación
 * del correo, datos fiscales por primera vez y alta en Facturapi.
 */

const TOO_MANY = "Demasiados intentos. Espera un momento y vuelve a intentarlo.";

type ErrorBody = { code?: string; message?: string; errors?: Record<string, string[]>; issues?: FiscalIssue[] } | null;

async function readBody(response: Response): Promise<ErrorBody> {
  return (await response.json().catch(() => null)) as ErrorBody;
}

/** Error con el código propio del backend (EMAIL_TAKEN, SIGNUP_TOKEN_INVALID, …). */
export class RegistrationError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string | null = null,
    public readonly errors: Record<string, string[]> = {},
  ) {
    super(message);
    this.name = "RegistrationError";
  }
}

async function registrationError(response: Response, fallback: string): Promise<RegistrationError> {
  const body = await readBody(response);
  const message = response.status === 429 ? TOO_MANY : translateApiMessage(body?.message, response.status, fallback);

  return new RegistrationError(message, response.status, body?.code ?? null, body?.errors ?? {});
}

function postJson(path: string, body: unknown, headers: Record<string, string> = {}): Promise<Response> {
  return fetch(`${API_URL}${path}`, {
    method: "POST",
    headers: { Accept: "application/json", "Content-Type": "application/json", ...headers },
    body: body === undefined ? undefined : JSON.stringify(body),
  });
}

export interface RegisterPayload {
  first_name: string;
  last_name: string;
  email: string;
  phone: string;
  password: string;
  password_confirmation: string;
  accepted_terms: boolean;
}

/** POST /api/register: misma respuesta que POST /api/login. */
export async function registerRequest(payload: RegisterPayload): Promise<LoginResponse> {
  const response = await postJson("/api/register", payload);

  if (!response.ok) {
    const body = await readBody(response);
    const message = response.status === 429 ? TOO_MANY : translateApiMessage(body?.message, response.status, "No se pudo crear la cuenta.");
    throw new AccountFormError(message, response.status, body?.errors ?? {});
  }

  return (await response.json()) as LoginResponse;
}

export interface SocialRegisterPayload {
  signup_token: string;
  code_verifier: string;
  first_name: string;
  last_name: string;
  phone: string;
  accepted_terms: boolean;
}

/** POST /api/register/social: gasta el ticket (atado al verifier de esta pestaña). */
export async function socialRegisterRequest(payload: SocialRegisterPayload): Promise<LoginResponse> {
  const response = await postJson("/api/register/social", payload);

  if (!response.ok) throw await registrationError(response, "No se pudo crear la cuenta.");

  return (await response.json()) as LoginResponse;
}

/** POST /api/email/verify (público): el token va en el cuerpo, nunca en la URL. */
export async function verifyEmailRequest(token: string): Promise<string> {
  const response = await postJson("/api/email/verify", { token });

  if (!response.ok) throw await registrationError(response, "No se pudo verificar el correo.");

  const body = (await response.json().catch(() => null)) as { message?: string } | null;
  return body?.message ?? "Tu correo quedó verificado.";
}

/** POST /api/email/verification-notification: manda otro enlace (con límite). */
export async function resendVerificationRequest(): Promise<{ alreadyVerified: boolean; message: string }> {
  const response = await postJson("/api/email/verification-notification", undefined, getAuthHeaders());

  if (!response.ok) throw await registrationError(response, "No se pudo enviar el enlace.");

  const body = (await response.json().catch(() => null)) as { already_verified?: boolean; message?: string } | null;
  return { alreadyVerified: body?.already_verified === true, message: body?.message ?? "Te enviamos un nuevo enlace de verificación." };
}

/**
 * POST /api/registration/fiscal-data: datos fiscales por primera vez. Se
 * guardan sin Facturapi; con el correo verificado empieza el alta.
 */
export async function completeRegistrationRequest(values: CompanyFiscalInput): Promise<AuthCompany> {
  const response = await postJson("/api/registration/fiscal-data", values, getAuthHeaders());

  if (!response.ok) {
    const body = await readBody(response);
    const issues: FiscalIssue[] =
      body?.issues ??
      Object.entries(body?.errors ?? {}).map(([field, messages]) => ({ code: "VALIDATION_ERROR", field, message: messages[0] ?? "" }));
    const message = response.status === 429 ? TOO_MANY : translateApiMessage(body?.message, response.status, "No fue posible guardar los datos fiscales.");

    throw new CompanyApiError(message, response.status, body?.code ?? null, issues);
  }

  const body = (await response.json()) as { company: AuthCompany };
  return body.company;
}

/** POST /api/registration/pac-setup/retry: vuelve a intentar un alta fallida. */
export async function retryPacSetupRequest(): Promise<PacSetupState> {
  const response = await postJson("/api/registration/pac-setup/retry", undefined, getAuthHeaders());

  if (!response.ok) throw await registrationError(response, "No se pudo reintentar el alta.");

  const body = (await response.json()) as { pac_setup: PacSetupState };
  return body.pac_setup;
}

/** Lo que le falta a la empresa para activar su prueba (TrialPackageService). */
export type TrialRequirement = "email_verified" | "fiscal_data" | "pac_setup" | "pac_organization";

export interface TrialStatus {
  /** Cuenta en el saldo de la empresa, aunque ya no le queden facturas. */
  active: boolean;
  /** unavailable: no la ha activado y ya opera en Live, donde no sirve. */
  status: "available" | "unavailable" | "active" | "exhausted" | "expired" | "used";
  missing_requirements: TrialRequirement[];
  total: number;
  used: number;
  remaining: number;
  expires_at: string | null;
}

/**
 * GET /api/billing/stamps → estado de la prueba de la empresa; null si no se
 * pudo leer. Comparte la petición con quien lea el saldo al mismo tiempo.
 */
export async function getTrialStatus(): Promise<TrialStatus | null> {
  try {
    return (await getStamps()).trial;
  } catch {
    return null;
  }
}

/** POST /api/billing/trial/activate: sólo client, una vez por empresa. */
export async function activateTrialRequest(): Promise<void> {
  const response = await postJson("/api/billing/trial/activate", undefined, getAuthHeaders());

  // El límite es de 10 por minuto: aquí sí cabe decir cuántos segundos faltan.
  if (response.status === 429) throw new RegistrationError(tooManyAttemptsMessage(response), 429);
  if (!response.ok) throw await registrationError(response, "No se pudo activar la prueba.");
}

/**
 * Ticket del registro social: lo deja /auth/callback y lo gasta
 * /registro/social. Va en sessionStorage (sólo esta pestaña) junto con el
 * verifier PKCE, sin el cual el ticket no sirve.
 */
export const SIGNUP_TICKET_KEY = "social_signup_ticket";

export interface SignupTicket {
  signup_token: string;
  email: string;
  name: string | null;
  verifier: string;
}

export function saveSignupTicket(ticket: SignupTicket): void {
  sessionStorage.setItem(SIGNUP_TICKET_KEY, JSON.stringify(ticket));
}

export function readSignupTicket(): SignupTicket | null {
  const raw = sessionStorage.getItem(SIGNUP_TICKET_KEY);
  if (!raw) return null;

  try {
    const ticket = JSON.parse(raw) as Partial<SignupTicket>;
    if (typeof ticket.signup_token !== "string" || typeof ticket.email !== "string" || typeof ticket.verifier !== "string") return null;

    return { signup_token: ticket.signup_token, email: ticket.email, name: typeof ticket.name === "string" ? ticket.name : null, verifier: ticket.verifier };
  } catch {
    return null;
  }
}

export function clearSignupTicket(): void {
  sessionStorage.removeItem(SIGNUP_TICKET_KEY);
}
