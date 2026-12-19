"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TRIAL_CHANGED } from "@/src/hooks/useTrial";
import {
  getBillingMe,
  getBillingPackages,
  getStamps,
  type BillingMe,
  type BillingPackage,
  type StampBalance,
} from "@/src/services/billing.services";

export type Loadable<T> = { status: "loading" } | { status: "error" } | { status: "ready"; data: T };

/**
 * Lee algo de la API con estado de carga y error. `retry` vuelve a "cargando";
 * la recarga por evento conserva lo último leído hasta que llegue lo nuevo.
 * La recarga se pide en el mismo momento del evento, así quien lea el saldo
 * a la vez comparte la petición (getStamps).
 */
function useLoadable<T>(load: () => Promise<T>, enabled = true, reloadOn?: string): Loadable<T> & { retry: () => void } {
  const [state, setState] = useState<Loadable<T>>({ status: "loading" });
  const latest = useRef(0);

  const run = useCallback(() => {
    const request = ++latest.current;
    load()
      .then((data) => {
        if (latest.current === request) setState({ status: "ready", data });
      })
      .catch(() => {
        if (latest.current === request) setState({ status: "error" });
      });
  }, [load]);

  useEffect(() => {
    if (!enabled) return;
    const requests = latest;
    run();
    return () => {
      // Lo que llegue después de desmontar ya no se aplica.
      requests.current++;
    };
  }, [enabled, run]);

  useEffect(() => {
    if (!enabled || !reloadOn) return;
    window.addEventListener(reloadOn, run);
    return () => window.removeEventListener(reloadOn, run);
  }, [enabled, reloadOn, run]);

  const retry = useCallback(() => {
    setState({ status: "loading" });
    run();
  }, [run]);

  return { ...state, retry };
}

/** Catálogo comprable de GET /api/billing/packages (sin la Prueba). */
export function useBillingPackages() {
  return useLoadable<BillingPackage[]>(getBillingPackages);
}

export interface BillingSummary {
  me: BillingMe;
  balance: StampBalance;
}

const loadSummary = async (): Promise<BillingSummary> => {
  const [me, stamps] = await Promise.all([getBillingMe(), getStamps()]);
  return { me, balance: stamps.stamp_balance };
};

/**
 * Plan (GET /api/billing/me) y saldo (GET /api/billing/stamps) actuales. Se
 * vuelve a leer cuando se activa la prueba, porque cambia el saldo. El plan es
 * de la empresa: lo ve cualquier rol que pertenezca a una.
 */
export function useBillingSummary(enabled: boolean) {
  return useLoadable<BillingSummary>(loadSummary, enabled, TRIAL_CHANGED);
}
