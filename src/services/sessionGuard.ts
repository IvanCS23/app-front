import type { AuthUser, LoginPortal } from "@/src/services/auth.services";

export const LOGIN_PATH = "/login";
export const ADMIN_LOGIN_PATH = "/admin/login";
export const CHANGE_PASSWORD_PATH = "/cambiar-contrasena";
export const COMPLETE_REGISTRATION_PATH = "/registro/completar";

type GuardedUser = Pick<AuthUser, "must_change_password"> & {
  role?: AuthUser["role"];
  company?: { fiscal_data_complete?: boolean } | null;
};

/**
 * Las dos consolas comparten localStorage: una sesión abierta en un portal
 * puede llegar al otro. El layout la cierra y vuelve a su login, sin explicar
 * el motivo. Sólo experiencia de usuario: quien decide el portal es Laravel.
 */
export function isWrongPortal(portal: LoginPortal, user: Pick<AuthUser, "role"> | null): boolean {
  return user !== null && (user.role === "admin") !== (portal === "admin");
}

/**
 * Fase 6.32 (D7): a dónde mandar a quien abre una pantalla protegida.
 * Sin token, al login; con contraseña temporal, a cambiarla; un client que
 * se registró y aún no captura sus datos fiscales, a completarlos; si no, a
 * ningún lado. Sólo experiencia de usuario: el backend sigue respondiendo
 * 401 o 403 PASSWORD_CHANGE_REQUIRED aunque esta guardia no exista.
 */
export function sessionRedirect(token: string | null, user: GuardedUser | null): string | null {
  if (!token) return LOGIN_PATH;
  if (user?.must_change_password === true) return CHANGE_PASSWORD_PATH;
  // Registro de clientes: sólo con el dato explícito (un usuario guardado
  // antes de este cambio no lo trae y no se redirige).
  if (user?.role === "client" && user.company?.fiscal_data_complete === false) return COMPLETE_REGISTRATION_PATH;
  return null;
}
