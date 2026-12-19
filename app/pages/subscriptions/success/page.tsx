"use client";

import { useEffect, useMemo, useState, useSyncExternalStore, type ReactNode } from "react";
import Link from "next/link";
import { ArrowRight, Check, Clock, LoaderCircle, X } from "lucide-react";
import AppLayout from "@/app/components/layout/AppLayout";
import { formatSubscriptionPrice } from "@/src/data/subscriptionPlans";
import {
  PENDING_CHECKOUT_KEY,
  clearPendingCheckout,
  getBillingMe,
  readPendingCheckout,
  type BillingOrder,
} from "@/src/services/billing.services";

/** Cada cuánto se consulta la orden y hasta cuándo. */
const CONFIRMATION_POLL_MS = 3000;
const CONFIRMATION_LIMIT_MS = 60000;

type Confirmation =
  | { phase: "confirming" }
  | { phase: "paid"; order: BillingOrder }
  | { phase: "failed" }
  | { phase: "processing" };

const noSubscription = () => () => undefined;

/**
 * La compra que salió a Mercado Pago desde esta pestaña (sessionStorage).
 * En el servidor no hay ninguna.
 */
function usePendingOrderId(): number | null {
  const raw = useSyncExternalStore(
    noSubscription,
    () => sessionStorage.getItem(PENDING_CHECKOUT_KEY),
    () => null,
  );

  return useMemo(() => (raw === null ? null : (readPendingCheckout()?.order_id ?? null)), [raw]);
}

/**
 * Regreso de Mercado Pago. Nunca da nada por pagado con los parámetros de la
 * URL (status, collection_status…): sólo el webhook activa, y aquí se
 * consulta la orden en GET /api/billing/me cada 3 s hasta 60 s.
 */
function useOrderConfirmation(orderId: number | null): Confirmation {
  const [confirmation, setConfirmation] = useState<Confirmation>({ phase: "confirming" });

  useEffect(() => {
    if (orderId === null) return;
    let active = true;
    let timer: ReturnType<typeof setTimeout> | undefined;
    let elapsed = 0;

    const check = async () => {
      try {
        const order = (await getBillingMe()).orders.find((item) => item.id === orderId);

        if (order?.status === "paid") {
          clearPendingCheckout();
          if (active) setConfirmation({ phase: "paid", order });
          return;
        }

        if (order?.status === "failed" || order?.status === "cancelled") {
          clearPendingCheckout();
          if (active) setConfirmation({ phase: "failed" });
          return;
        }
      } catch {
        // Un error de red no cambia nada: se vuelve a intentar.
      }

      if (!active) return;
      if (elapsed >= CONFIRMATION_LIMIT_MS) {
        setConfirmation({ phase: "processing" });
        return;
      }

      elapsed += CONFIRMATION_POLL_MS;
      timer = setTimeout(() => void check(), CONFIRMATION_POLL_MS);
    };

    void check();

    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [orderId]);

  return confirmation;
}

const iconBox = {
  confirming: "border-blue-100 bg-blue-50 text-blue-600",
  paid: "border-emerald-100 bg-emerald-50 text-emerald-600",
  failed: "border-red-100 bg-red-50 text-red-600",
  processing: "border-amber-100 bg-amber-50 text-amber-600",
};

function Links({ primary }: { primary: "dashboard" | "plans" }) {
  const dashboard = (
    <Link
      href="/pages/dashboard"
      className={
        primary === "dashboard"
          ? "flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          : "flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2"
      }
    >
      Ir al panel principal
      {primary === "dashboard" && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
    </Link>
  );
  const plans = (
    <Link
      href="/pages/subscriptions"
      className={
        primary === "plans"
          ? "flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
          : "flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2"
      }
    >
      Ver mi plan
      {primary === "plans" && <ArrowRight className="h-4 w-4" aria-hidden="true" />}
    </Link>
  );

  return <div className="mt-6 space-y-2">{primary === "dashboard" ? <>{dashboard}{plans}</> : <>{plans}{dashboard}</>}</div>;
}

function Panel({
  tone,
  icon,
  title,
  live,
  children,
}: {
  tone: keyof typeof iconBox;
  icon: ReactNode;
  title: string;
  live?: boolean;
  children: ReactNode;
}) {
  return (
    <section
      role={live ? "status" : undefined}
      className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.08)] sm:p-7"
    >
      <header className="text-center">
        <div aria-hidden="true" className={`mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border ${iconBox[tone]}`}>
          {icon}
        </div>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">{title}</h1>
      </header>
      {children}
    </section>
  );
}

function SubscriptionSuccessContent() {
  const orderId = usePendingOrderId();
  const confirmation = useOrderConfirmation(orderId);

  if (confirmation.phase === "paid") {
    const { order } = confirmation;
    return (
      <Panel tone="paid" icon={<Check className="h-6 w-6" strokeWidth={2.5} />} title="Pago confirmado">
        <p className="mx-auto mt-2 max-w-md text-center text-sm leading-relaxed text-slate-500">
          Mercado Pago confirmó tu pago y tu plan ya quedó registrado.
        </p>
        <dl className="mt-5 space-y-2 rounded-xl border border-slate-100 bg-slate-50/80 p-4 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Paquete</dt>
            <dd className="text-right font-semibold text-slate-900">{order.package ?? "—"}</dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Monto pagado</dt>
            <dd className="text-right font-semibold text-slate-900">
              ${formatSubscriptionPrice(order.amount)} {order.currency}
            </dd>
          </div>
        </dl>
        <Links primary="dashboard" />
      </Panel>
    );
  }

  if (confirmation.phase === "failed") {
    return (
      <Panel tone="failed" icon={<X className="h-6 w-6" />} title="El pago no se completó">
        <p className="mx-auto mt-2 max-w-md text-center text-sm leading-relaxed text-slate-500">
          Mercado Pago no aprobó el pago o se canceló, así que no activamos ningún plan. Puedes intentarlo de nuevo.
        </p>
        <Links primary="plans" />
      </Panel>
    );
  }

  // Va después de pagado y rechazado: al confirmar se borra la compra de la pestaña.
  if (orderId === null) {
    return (
      <Panel tone="processing" icon={<Clock className="h-6 w-6" />} title="No encontramos una compra en curso">
        <p className="mx-auto mt-2 max-w-md text-center text-sm leading-relaxed text-slate-500">
          Si acabas de pagar, revisa tu plan: lo activamos en cuanto Mercado Pago nos confirma el pago.
        </p>
        <Links primary="plans" />
      </Panel>
    );
  }

  if (confirmation.phase === "processing") {
    return (
      <Panel tone="processing" icon={<Clock className="h-6 w-6" />} title="Tu pago está en proceso">
        <p className="mx-auto mt-2 max-w-md text-center text-sm leading-relaxed text-slate-500">
          Mercado Pago todavía no nos confirma el pago. Si pagaste en OXXO o por SPEI puede tardar días; activaremos tu plan en cuanto llegue la confirmación.
        </p>
        <Links primary="plans" />
      </Panel>
    );
  }

  return (
    <Panel tone="confirming" icon={<LoaderCircle className="h-6 w-6 animate-spin" />} title="Estamos confirmando tu pago" live>
      <p className="mx-auto mt-2 max-w-md text-center text-sm leading-relaxed text-slate-500">
        Esperamos la confirmación de Mercado Pago. Suele tardar unos segundos; no cierres esta ventana.
      </p>
    </Panel>
  );
}

export default function SubscriptionSuccessPage() {
  return (
    <AppLayout hideNavigation>
      <main
        className="flex min-h-screen items-center justify-center px-4 py-5 text-slate-900 sm:px-6 sm:py-6"
        style={{
          backgroundColor: "#F8F9FF",
          backgroundImage:
            "radial-gradient(circle at 50% 0%, rgba(37, 99, 235, 0.06) 0%, transparent 55%), radial-gradient(#cbd5e1 1px, transparent 1px)",
          backgroundSize: "100% 100%, 24px 24px",
        }}
      >
        <div className="w-full max-w-[540px]">
          <SubscriptionSuccessContent />
        </div>
      </main>
    </AppLayout>
  );
}
