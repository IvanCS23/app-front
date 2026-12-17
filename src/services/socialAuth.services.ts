import { API_URL } from "@/src/config/api";
import type { LoginResponse } from "@/src/services/auth.services";
import { navigateTo } from "@/src/services/browserNavigation";

/**
 * Login social (FAC-9) para clientes que ya existen.
 *
 * El canje del código está atado a este navegador con PKCE simple (S256):
 * 1. /login genera un verifier al azar, lo guarda en sessionStorage y manda
 *    a Laravel sólo su challenge (SHA-256 en base64url).
 * 2. Laravel guarda el challenge con el `state` y, al volver del proveedor,
 *    redirige a /auth/callback con un código de un solo uso.
 * 3. /auth/callback manda código y verifier; un código abierto en otro
 *    navegador o pestaña no sirve porque ahí no existe el verifier.
 */

export type SocialProvider = "google" | "microsoft";

export const SOCIAL_VERIFIER_KEY = "social_login_verifier";

/** Códigos que /login sabe mostrar (los de Laravel y session_expired, propio). */
export type SocialErrorCode =
  | "invalid_credentials"
  | "account_not_found"
  | "email_not_verified"
  | "user_inactive"
  | "provider_error"
  | "account_conflict"
  | "session_expired";

const SOCIAL_ERROR_MESSAGES: Record<SocialErrorCode, string> = {
  // El mismo texto que Laravel da con una contraseña incorrecta.
  invalid_credentials: "Las credenciales proporcionadas son incorrectas.",
  account_not_found:
    "No encontramos una cuenta con ese correo. Pide a tu administrador que te dé de alta.",
  email_not_verified:
    "Tu proveedor no confirmó tu correo. Usa otra cuenta o inicia sesión con tu correo y contraseña.",
  user_inactive: "Tu cuenta está desactivada. Contacta a un administrador.",
  provider_error: "No se pudo iniciar sesión con el proveedor. Inténtalo de nuevo.",
  account_conflict:
    "Tu usuario ya está vinculado a otra cuenta de este proveedor. Entra con esa cuenta o con tu correo y contraseña.",
  session_expired:
    "La solicitud de inicio de sesión expiró o se abrió en otra pestaña. Inténtalo de nuevo.",
};

function isSocialErrorCode(value: string): value is SocialErrorCode {
  return Object.prototype.hasOwnProperty.call(SOCIAL_ERROR_MESSAGES, value);
}

/**
 * Cualquier valor fuera de la lista cerrada se trata como provider_error.
 * not_client es el código antiguo de invalid_credentials.
 */
export function normalizeSocialError(value: string | null | undefined): SocialErrorCode {
  if (value === "not_client") return "invalid_credentials";
  return value && isSocialErrorCode(value) ? value : "provider_error";
}

export function socialErrorMessage(value: string | null): string | null {
  return value === null ? null : SOCIAL_ERROR_MESSAGES[normalizeSocialError(value)];
}

export class SocialLoginError extends Error {
  constructor(public readonly code: SocialErrorCode) {
    super(SOCIAL_ERROR_MESSAGES[code]);
    this.name = "SocialLoginError";
  }
}

function base64Url(bytes: Uint8Array): string {
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary).replace(/\+/g, "-").replace(/\//g, "_").replace(/=+$/, "");
}

/** 32 bytes al azar en base64url: 43 caracteres. */
export function createCodeVerifier(): string {
  return base64Url(crypto.getRandomValues(new Uint8Array(32)));
}

export async function codeChallengeFor(verifier: string): Promise<string> {
  const digest = await crypto.subtle.digest("SHA-256", new TextEncoder().encode(verifier));
  return base64Url(new Uint8Array(digest));
}

/** Guarda el verifier y sale de la app hacia Laravel (sin fetch). */
export async function startSocialLogin(provider: SocialProvider): Promise<void> {
  const verifier = createCodeVerifier();
  sessionStorage.setItem(SOCIAL_VERIFIER_KEY, verifier);
  const challenge = await codeChallengeFor(verifier);

  navigateTo(`${API_URL}/api/auth/${provider}/redirect?code_challenge=${challenge}`);
}

/** Lee el verifier y lo borra: sirve para un solo canje. */
export function takeSocialVerifier(): string | null {
  const verifier = sessionStorage.getItem(SOCIAL_VERIFIER_KEY);
  sessionStorage.removeItem(SOCIAL_VERIFIER_KEY);
  return verifier;
}

/**
 * Registro de clientes: el correo verificado no tiene cuenta. El canje
 * devuelve un ticket (en el cuerpo, nunca en la URL) para /registro/social.
 */
export interface SocialSignupRequired {
  status: "signup_required";
  signup_token: string;
  email: string;
  name: string | null;
}

export function isSocialSignupRequired(value: unknown): value is SocialSignupRequired {
  const candidate = value as Partial<SocialSignupRequired> | null;
  return candidate?.status === "signup_required" && typeof candidate.signup_token === "string" && typeof candidate.email === "string";
}

const EXCHANGE_ERRORS: Record<string, SocialErrorCode> = {
  INVALID_CODE: "session_expired",
  INVALID_CREDENTIALS: "invalid_credentials",
  NOT_CLIENT: "invalid_credentials",
  ACCOUNT_NOT_FOUND: "account_not_found",
  USER_INACTIVE: "user_inactive",
};

/** POST /api/auth/social/exchange: misma respuesta que POST /api/login, o el ticket de registro. */
export async function exchangeSocialCode(code: string, verifier: string): Promise<LoginResponse | SocialSignupRequired> {
  let res: Response;
  try {
    res = await fetch(`${API_URL}/api/auth/social/exchange`, {
      method: "POST",
      headers: { "Content-Type": "application/json", Accept: "application/json" },
      body: JSON.stringify({ code, code_verifier: verifier }),
    });
  } catch {
    throw new SocialLoginError("provider_error");
  }

  const data = (await res.json().catch(() => null)) as
    | (Partial<LoginResponse> & { code?: string; errors?: unknown })
    | null;

  if (!res.ok) {
    if (res.status === 422 && data?.code && Object.prototype.hasOwnProperty.call(EXCHANGE_ERRORS, data.code)) {
      throw new SocialLoginError(EXCHANGE_ERRORS[data.code]);
    }
    // 422 de validación: el verifier o el código no tienen la forma esperada.
    throw new SocialLoginError(res.status === 422 && data?.errors ? "session_expired" : "provider_error");
  }

  if (isSocialSignupRequired(data)) {
    return { status: "signup_required", signup_token: data.signup_token, email: data.email, name: data.name ?? null };
  }

  return data as LoginResponse;
}
