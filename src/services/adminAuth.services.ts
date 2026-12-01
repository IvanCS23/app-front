import {
  loginRequest,
  logoutRequest,
  type LoginCredentials,
  type LoginResponse,
} from "@/src/services/auth.services";

export async function adminLoginRequest(
  credentials: LoginCredentials,
): Promise<LoginResponse> {
  const session = await loginRequest(credentials);

  if (session.user.role !== "admin") {
    try {
      await logoutRequest(session.token);
    } catch (error) {
      console.error("No se pudo revocar la sesión sin permisos administrativos:", error);
    }

    throw new Error("Esta cuenta no tiene permisos para acceder a la consola administrativa.");
  }

  return session;
}