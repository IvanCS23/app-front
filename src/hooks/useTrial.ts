"use client";

import { useEffect, useState } from "react";
import { useAuth } from "@/src/hooks/useAuth";
import { getTrialStatus, type TrialStatus } from "@/src/services/registration.services";

export const TRIAL_CHANGED = "trial:changed";

/** Vuelve a leer la prueba en todos los que la muestran (aviso y pantalla de planes). */
export function notifyTrialChanged(): void {
  window.dispatchEvent(new Event(TRIAL_CHANGED));
}

/**
 * Registro de clientes: estado de la prueba de la empresa, se haya registrado
 * sola o la haya dado de alta el operador. Sólo el client la puede activar:
 * para los demás roles no se consulta.
 */
export function useTrial(): TrialStatus | null {
  const { user } = useAuth();
  const isClient = user?.role === "client" && user.company != null;
  const [trial, setTrial] = useState<TrialStatus | null>(null);

  useEffect(() => {
    if (!isClient) return;
    let mounted = true;
    const load = () =>
      void getTrialStatus().then((status) => {
        // Si una recarga falla se conserva lo último que se leyó.
        if (mounted && status) setTrial(status);
      });

    load();
    window.addEventListener(TRIAL_CHANGED, load);
    return () => {
      mounted = false;
      window.removeEventListener(TRIAL_CHANGED, load);
    };
  }, [isClient]);

  return isClient ? trial : null;
}
