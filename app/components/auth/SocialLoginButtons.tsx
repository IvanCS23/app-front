"use client";

import { useEffect, useState, useSyncExternalStore } from "react";
import { Loader2 } from "lucide-react";
import {
  socialErrorMessage,
  startSocialLogin,
  type SocialProvider,
} from "@/src/services/socialAuth.services";

const noSubscription = () => () => {};

/**
 * Lee ?social_error= de /login (lo pone /auth/callback). useSyncExternalStore
 * evita que el HTML del servidor y el del navegador difieran al hidratar.
 */
function useSocialErrorParam(): string | null {
  const search = useSyncExternalStore(
    noSubscription,
    () => window.location.search,
    () => ""
  );
  return new URLSearchParams(search).get("social_error");
}

function GoogleIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 24 24" aria-hidden="true">
      <path d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z" fill="#4285F4" />
      <path d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z" fill="#34A853" />
      <path d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.06H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.94l2.85-2.22.81-.63z" fill="#FBBC05" />
      <path d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.06l3.66 2.84c.87-2.6 3.3-4.52 6.16-4.52z" fill="#EA4335" />
    </svg>
  );
}

function MicrosoftIcon() {
  return (
    <svg className="h-4 w-4 shrink-0" viewBox="0 0 23 23" aria-hidden="true">
      <path d="M1 1h10v10H1z" fill="#f35325" />
      <path d="M12 1h10v10H12z" fill="#81bc06" />
      <path d="M1 12h10v10H1z" fill="#05a6f0" />
      <path d="M12 12h10v10H12z" fill="#ffba08" />
    </svg>
  );
}

const PROVIDERS: { id: SocialProvider; name: string; Icon: () => React.JSX.Element }[] = [
  { id: "google", name: "Google", Icon: GoogleIcon },
  { id: "microsoft", name: "Microsoft", Icon: MicrosoftIcon },
];

/**
 * FAC-9: entrar con Google o Microsoft. Navega con window.location (sin
 * fetch) a Laravel, que manda al proveedor. Registro de clientes: el mismo
 * flujo sirve para crear la cuenta (si el correo no tiene una, el callback
 * sigue en /registro/social); "register" sólo cambia el texto y no repite
 * el error que /auth/callback dejó para la pestaña de inicio de sesión.
 */
export default function SocialLoginButtons({ mode = "login" }: { mode?: "login" | "register" }) {
  const errorParam = useSocialErrorParam();
  const returnedError = mode === "login" ? socialErrorMessage(errorParam) : null;
  const [startError, setStartError] = useState<string | null>(null);
  const [pending, setPending] = useState<SocialProvider | null>(null);

  // Si el usuario vuelve con "Atrás" desde el proveedor, la página puede
  // salir de la caché del navegador con el botón todavía deshabilitado.
  useEffect(() => {
    const reset = (event: PageTransitionEvent) => {
      if (event.persisted) setPending(null);
    };
    window.addEventListener("pageshow", reset);
    return () => window.removeEventListener("pageshow", reset);
  }, []);

  const start = async (provider: SocialProvider) => {
    setStartError(null);
    setPending(provider);
    try {
      await startSocialLogin(provider);
    } catch {
      // Sin crypto.subtle (página abierta por http fuera de localhost).
      setPending(null);
      setStartError("Este navegador no pudo iniciar sesión con el proveedor. Usa tu correo y contraseña.");
    }
  };

  const error = startError ?? returnedError;

  return (
    <div className="mb-5 space-y-2.5">
      {error && (
        <div role="alert" className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-600">
          {error}
        </div>
      )}
      {PROVIDERS.map(({ id, name, Icon }) => (
        <button
          key={id}
          type="button"
          onClick={() => start(id)}
          disabled={pending !== null}
          className="flex h-9 w-full items-center justify-center gap-2.5 rounded-xl border border-[#E2E8F0] bg-white text-sm text-[#0F172A] shadow-sm transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-60"
        >
          {pending === id ? <Loader2 className="h-4 w-4 shrink-0 animate-spin" aria-hidden="true" /> : <Icon />}
          {mode === "register" ? `Registrarme con ${name}` : `Continuar con ${name}`}
        </button>
      ))}
    </div>
  );
}
