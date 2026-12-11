"use client";

import { Suspense } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { ArrowRight, Check, FileText } from "lucide-react";
import AppLayout from "@/app/components/layout/AppLayout";
import {
  formatSubscriptionPrice,
  subscriptionPlans,
} from "@/src/data/subscriptionPlans";

function SubscriptionSuccessContent() {
  const searchParams = useSearchParams();
  const planId = searchParams.get("plan");
  const plan = subscriptionPlans.find((item) => item.id === planId);

  if (!plan) {
    return (
      <section
        role="alert"
        className="rounded-2xl border border-amber-200 bg-white p-8 shadow-sm"
      >
        <h1 className="text-xl font-bold text-slate-900">
          No se encontró el paquete
        </h1>
        <p className="mt-2 text-sm leading-6 text-slate-600">
          No pudimos recuperar los detalles de esta compra de prueba. Vuelve a
          los paquetes para comenzar de nuevo.
        </p>
        <Link
          href="/pages/subscriptions"
          className="mt-5 inline-flex items-center gap-2 text-sm font-semibold text-blue-700 hover:text-blue-800"
        >
          Ver paquetes disponibles
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
      </section>
    );
  }

  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-[0_12px_40px_-12px_rgba(15,23,42,0.08)] sm:p-7">
      <header className="mb-2 text-center">
        <div
          aria-hidden="true"
          className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-full border border-emerald-100 bg-emerald-50 text-emerald-600"
        >
          <Check className="h-6 w-6" strokeWidth={2.5} />
        </div>
        <span className="mb-2 inline-flex rounded-full bg-blue-50 px-3 py-1 text-[10px] font-semibold uppercase tracking-wider text-blue-700">
          Confirmación de prueba
        </span>
        <h1 className="text-2xl font-bold tracking-tight text-slate-900">
          ¡Flujo de compra completado!
        </h1>
        <p className="mx-auto mt-1.5 max-w-md text-sm leading-relaxed text-slate-500">
          Este checkout está en modo de prueba. El paquete no se activó y no se
          realizó ningún cargo.
        </p>
      </header>

      <div className="mb-3 flex items-center justify-between gap-3 rounded-xl border border-blue-100 bg-blue-50/70 px-3.5 py-2.5">
        <div className="flex min-w-0 items-center gap-3">
          <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-blue-100 text-blue-700">
            <FileText className="h-4 w-4" aria-hidden="true" />
          </span>
          <span className="text-sm font-medium text-slate-700">
            Paquete seleccionado:
          </span>
        </div>
        <span className="shrink-0 rounded-full border border-blue-100 bg-white px-3 py-1 text-xs font-bold text-blue-700 shadow-sm">
          {plan.invoices}
        </span>
      </div>

      <div className="mb-5 rounded-xl border border-slate-100 bg-slate-50/80 p-4">
        <h2 className="mb-3 text-[11px] font-semibold uppercase tracking-wider text-slate-400">
          Resumen de la selección
        </h2>
        <dl className="space-y-2 text-sm">
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Paquete</dt>
            <dd className="text-right font-semibold text-slate-900">
              {plan.name}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Facturas incluidas</dt>
            <dd className="text-right font-medium text-slate-800">
              {plan.invoices}
            </dd>
          </div>
          <div className="flex items-center justify-between gap-4">
            <dt className="text-slate-500">Vigencia</dt>
            <dd className="text-right font-medium text-slate-800">Anual</dd>
          </div>
          <div className="mt-2 flex items-center justify-between gap-4 border-t border-slate-200/80 pt-2">
            <dt className="font-semibold text-slate-700">Monto de prueba</dt>
            <dd className="text-base font-bold text-slate-900">
              ${formatSubscriptionPrice(plan.price)} MXN
            </dd>
          </div>
        </dl>
      </div>

      <div className="space-y-2">
        <Link
          href="/pages/dashboard"
          className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-600 focus-visible:ring-offset-2"
        >
          Ir al panel principal
          <ArrowRight className="h-4 w-4" aria-hidden="true" />
        </Link>
        <Link
          href="/pages/subscriptions"
          className="flex w-full items-center justify-center rounded-xl border border-slate-200 bg-white px-5 py-2.5 text-sm font-semibold text-slate-700 transition-colors hover:bg-slate-50 hover:text-slate-900 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-slate-300 focus-visible:ring-offset-2"
        >
          Volver a los paquetes
        </Link>
      </div>
    </section>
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
          <Suspense
            fallback={
              <p role="status" className="text-center text-sm text-slate-600">
                Cargando confirmación...
              </p>
            }
          >
            <SubscriptionSuccessContent />
          </Suspense>
        </div>
      </main>
    </AppLayout>
  );
}
