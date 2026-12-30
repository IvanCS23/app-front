"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { TRIAL_CHANGED, notifyTrialChanged } from "@/src/hooks/useTrial";
import {
  confirmPendingOrders,
  getBillingMe,
  getBillingPackages,
  getStamps,
  type BillingMe,
  type BillingOrder,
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

/**
 * Nombre del plan contratado de la empresa, para mostrarlo en una línea: la
 * suscripción activa o, si no hay, los paquetes vigentes. Se vuelve a leer
 * cada vez que `enabled` pasa a true. (companies.plan no se actualiza al
 * contratar, por eso no se usa.)
 */
export function useCurrentPlanLabel(hasCompany: boolean, enabled: boolean): string {
  const plan = useLoadable<BillingMe>(getBillingMe, hasCompany && enabled, TRIAL_CHANGED);

  if (!hasCompany) return "Sin plan";
  if (plan.status === "loading") return "Cargando…";
  if (plan.status === "error") return "No disponible";

  const { subscription, balance } = plan.data;
  if (subscription?.status === "active") return subscription.package ?? "Suscripción";
  return [...new Set(balance.packages.map((item) => item.package))].join(", ") || "Sin plan";
}

/**
 * Compras que se pagaron y no se activaron: si Mercado Pago no avisó y el
 * usuario no volvió por la página de regreso, al abrir los planes el backend
 * las revisa en Mercado Pago (una vez por visita). Devuelve las que se
 * activaron y vuelve a leer plan y saldo.
 */
export function usePendingPayments(orders: BillingOrder[] | null): BillingOrder[] {
  const [activated, setActivated] = useState<BillingOrder[]>([]);
  const checked = useRef(false);
  const hasPending = orders?.some((order) => order.status === "pending") ?? false;

  useEffect(() => {
    if (!hasPending || checked.current) return;
    checked.current = true;
    confirmPendingOrders()
      .then((result) => {
        // Con o sin activadas: también pudo registrarse un pago en proceso.
        if (result.checked > 0) notifyTrialChanged();
        setActivated(result.activated);
      })
      .catch(() => undefined); // Se vuelve a intentar en la siguiente visita.
  }, [hasPending]);

  return activated;
}
