"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouter } from "next/navigation";
import { API_URL } from "@/src/config/api";
import { resetDashboardTipDismissal } from "@/src/data/dashboardTip";
import { watchPasswordChangeRequired } from "@/src/services/http";
import { adminLoginRequest } from "@/src/services/adminAuth.services";
import { exchangeSocialCode, isSocialSignupRequired, type SocialSignupRequired } from "@/src/services/socialAuth.services";
import {
  registerRequest,
  socialRegisterRequest,
  type RegisterPayload,
  type SocialRegisterPayload,
} from "@/src/services/registration.services";
import {
  AuthRequestError,
  changeMyPasswordRequest,
  clearSession,
  getMeRequest,
  getToken,
  getUser,
  loginRequest,
  logoutRequest,
  saveSession,
  saveUser,
  type AuthUser,
  type ChangeMyPasswordPayload,
  type LoginCredentials,
  type LoginResponse,
} from "@/src/services/auth.services";

export interface AuthContextValue {
  user: AuthUser | null;
  setUser: (user: AuthUser | null) => void;
  loading: boolean;
  isAuthenticated: boolean;
  /** Fase 6.32: contraseña temporal pendiente de cambiar. */
  mustChangePassword: boolean;
  login: (credentials: LoginCredentials) => Promise<AuthUser>;
  loginAdmin: (credentials: LoginCredentials) => Promise<AuthUser>;
  /**
   * FAC-9: canjea el código del login social; guarda la sesión igual que
   * login. Si el correo no tiene cuenta devuelve el ticket de registro (sin
   * sesión).
   */
  loginWithSocialCode: (code: string, verifier: string) => Promise<AuthUser | SocialSignupRequired>;
  /** Registro de clientes: crea la cuenta con correo y entra. */
  register: (payload: RegisterPayload) => Promise<AuthUser>;
  /** Registro de clientes: crea la cuenta con el ticket del proveedor y entra. */
  registerSocial: (payload: SocialRegisterPayload) => Promise<AuthUser>;
  /** Vuelve a leer GET /api/user (correo verificado, estado del alta, …). */
  refreshUser: () => Promise<AuthUser | null>;
  /** Fase 6.32: cambia la propia contraseña y guarda el token nuevo (D1). */
  changePassword: (payload: ChangeMyPasswordPayload) => Promise<AuthUser>;
  logout: () => Promise<void>;
  /** Termina la sesión en este navegador y la revoca en Laravel; no navega. */
  closeSession: () => void;
}

export const AuthContext = createContext<AuthContextValue | undefined>(
  undefined
);

export function AuthProvider({ children }: { children: ReactNode }) {
  const router = useRouter();
  const [user, setUserState] = useState<AuthUser | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const token = getToken();
    const cachedUser = getUser();

    if (cachedUser) {
      setUserState(cachedUser);
      setLoading(false);
    }

    if (!token) {
      setLoading(false);
      return;
    }

    getMeRequest(token)
      .then((freshUser) => {
        // La sesión se cerró o cambió mientras llegaba la respuesta.
        if (getToken() !== token) return;
        setUserState(freshUser);
        saveUser(freshUser);
      })
      .catch((error: unknown) => {
        if (getToken() !== token) return;
        // Fase 6.35 (D10): sólo un 401 cierra la sesión. Un 429 (límite de
        // peticiones), un 5xx o un error de red conservan el token y el
        // usuario guardado; la siguiente llamada lo vuelve a intentar.
        if (error instanceof AuthRequestError && error.status === 401) {
          clearSession();
          setUserState(null);
        }
      })
      .finally(() => setLoading(false));
  }, []);

  // Fase 6.32: un 403 PASSWORD_CHANGE_REQUIRED de cualquier llamada marca la
  // sesión; la guardia de AppLayout lleva entonces a /cambiar-contrasena.
  useEffect(
    () =>
      watchPasswordChangeRequired(API_URL, () => {
        setUserState((current) => {
          if (!current || current.must_change_password) return current;
          const next = { ...current, must_change_password: true };
          saveUser(next);
          return next;
        });
      }),
    []
  );

  const setUser = useCallback((next: AuthUser | null) => {
    setUserState(next);
    if (next) {
      saveUser(next);
    }
  }, []);

  const login = useCallback(async (credentials: LoginCredentials) => {
    const { token, user: loggedInUser } = await loginRequest(credentials, "app");
    resetDashboardTipDismissal();
    saveSession(token, loggedInUser);
    setUserState(loggedInUser);
    return loggedInUser;
  }, []);

  const loginAdmin = useCallback(async (credentials: LoginCredentials) => {
    const { token, user: loggedInUser } = await adminLoginRequest(credentials);
    resetDashboardTipDismissal();
    saveSession(token, loggedInUser);
    setUserState(loggedInUser);
    return loggedInUser;
  }, []);

  const startSession = useCallback(({ token, user: loggedInUser }: LoginResponse) => {
    saveSession(token, loggedInUser);
    setUserState(loggedInUser);
    return loggedInUser;
  }, []);

  const loginWithSocialCode = useCallback(
    async (code: string, verifier: string) => {
      const result = await exchangeSocialCode(code, verifier);
      return isSocialSignupRequired(result) ? result : startSession(result);
    },
    [startSession]
  );

  const register = useCallback(
    async (payload: RegisterPayload) => startSession(await registerRequest(payload)),
    [startSession]
  );

  const registerSocial = useCallback(
    async (payload: SocialRegisterPayload) => startSession(await socialRegisterRequest(payload)),
    [startSession]
  );

  const refreshUser = useCallback(async () => {
    const token = getToken();
    if (!token) return null;

    const freshUser = await getMeRequest(token);
    setUserState(freshUser);
    saveUser(freshUser);
    return freshUser;
  }, []);

  const changePassword = useCallback(async (payload: ChangeMyPasswordPayload) => {
    const token = getToken();
    if (!token) throw new Error("Tu sesión terminó. Inicia sesión de nuevo.");

    const { token: rotatedToken, user: updatedUser } = await changeMyPasswordRequest(token, payload);
    saveSession(rotatedToken, updatedUser);
    setUserState(updatedUser);
    return updatedUser;
  }, []);

  const logout = useCallback(async () => {
    const token = getToken();
    if (token) {
      try {
        await logoutRequest(token);
      } catch (error) {
        console.error("No se pudo cerrar sesión en el backend:", error);
      }
    }
    clearSession();
    setUserState(null);
    router.push("/login");
  }, [router]);

  const closeSession = useCallback(() => {
    const token = getToken();
    clearSession();
    setUserState(null);
    if (token) {
      logoutRequest(token).catch((error: unknown) => {
        console.error("No se pudo cerrar sesión en el backend:", error);
      });
    }
  }, []);

  const value = useMemo<AuthContextValue>(
    () => ({
      user,
      setUser,
      loading,
      isAuthenticated: !!user,
      mustChangePassword: user?.must_change_password === true,
      login,
      loginAdmin,
      loginWithSocialCode,
      register,
      registerSocial,
      refreshUser,
      changePassword,
      logout,
      closeSession,
    }),
    [user, setUser, loading, login, loginAdmin, loginWithSocialCode, register, registerSocial, refreshUser, changePassword, logout, closeSession]
  );

  return <AuthContext.Provider value={value}>{children}</AuthContext.Provider>;
}
