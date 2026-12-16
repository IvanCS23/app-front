import {
  loginRequest,
  type LoginCredentials,
  type LoginResponse,
} from "@/src/services/auth.services";

/** Login de /admin/login. Laravel decide quién entra y con qué mensaje falla. */
export function adminLoginRequest(
  credentials: LoginCredentials,
): Promise<LoginResponse> {
  return loginRequest(credentials, "admin");
}
