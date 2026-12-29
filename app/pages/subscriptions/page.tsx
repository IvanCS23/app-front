"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowLeft,
  ArrowRight,
  Check,
  CreditCard,
  LockKeyhole,
  RefreshCw,
  ShieldCheck,
} from "lucide-react";
import AppLayout from "@/app/components/layout/AppLayout";
import TrialActivation from "@/app/components/registration/TrialActivation";
import BackLink from "@/app/components/ui/BackLink";
import {
  formatPlanDate,
  formatPlanInvoices,
  formatPlanKind,
  formatPlanValidity,
  formatSubscriptionPrice,
  isFeaturedPlan,
} from "@/src/data/subscriptionPlans";
import { useAuth } from "@/src/hooks/useAuth";
import { useBillingPackages, useBillingSummary, usePendingPayments, type BillingSummary } from "@/src/hooks/useBilling";
import { useTrial } from "@/src/hooks/useTrial";
import { isPaymentInProcess, type BillingPackage } from "@/src/services/billing.services";

function Retry({ onClick }: { onClick: () => void }) {
  return (
    <button
      type="button"
      onClick={onClick}
      className="inline-flex items-center gap-1.5 rounded-lg border border-current px-3 py-1.5 text-xs font-semibold transition-colors hover:bg-white/60 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500"
    >
      <RefreshCw className="h-3.5 w-3.5" aria-hidden="true" />
      Reintentar
    </button>
  );
}

/** Plan contratado (GET /api/billing/me) y saldo de la empresa (GET /api/billing/stamps). */
function CurrentPlan({ summary, onRetry }: { summary: ReturnType<typeof useBillingSummary>; onRetry: () => void }) {
  return (
    <section
      aria-label="Tu plan actual"
      className="mb-8 mt-6 rounded-2xl border border-slate-200/80 bg-white p-6 text-sm text-slate-600 shadow-sm"
    >
      <h2 className="text-lg font-bold text-slate-900">Tu plan actual</h2>
      {summary.status === "loading" && (
        <p role="status" className="mt-2">Cargando tu plan…</p>
      )}
      {summary.status === "error" && (
        <div className="mt-2 flex flex-wrap items-center gap-3 text-amber-800">
          <p>No pudimos leer tu plan y saldo.</p>
          <Retry onClick={onRetry} />
        </div>
      )}
      {summary.status === "ready" && <CurrentPlanDetails summary={summary.data} />}
    </section>
  );
}

function CurrentPlanDetails({ summary: { me, balance } }: { summary: BillingSummary }) {
  const subscription = me.subscription;
  const packages = me.balance.packages;
  const available = balance.unlimited
    ? "Facturas ilimitadas"
    : balance.has_plan && balance.remaining > 0
      ? `Te quedan ${balance.remaining} de ${balance.total} facturas`
      : "Sin facturas disponibles";

  return (
    <div className="mt-3 grid gap-4 sm:grid-cols-2">
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Plan</p>
        {!subscription && packages.length === 0 && <p className="mt-1 font-semibold text-slate-800">Sin plan contratado</p>}
        {subscription && (
          <p className="mt-1">
            <span className="font-semibold text-slate-800">{subscription.package ?? "Suscripción"}</span>
            {subscription.status === "pending"
              ? " · pago pendiente"
              : subscription.end_date
                ? ` · vigente hasta el ${formatPlanDate(subscription.end_date)}`
                : ""}
          </p>
        )}
        {packages.length > 0 && (
          <ul className="mt-1 space-y-1">
            {packages.map((item) => (
              <li key={item.id}>
                <span className="font-semibold text-slate-800">{item.package}</span>: {item.remaining} de {item.total} facturas
                {item.end_date ? `, vence el ${formatPlanDate(item.end_date)}` : ""}
              </li>
            ))}
          </ul>
        )}
      </div>
      <div>
        <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Saldo</p>
        <p className="mt-1 font-semibold text-slate-800">{available}</p>
        {balance.alert_message && <p className="mt-1 text-amber-800">{balance.alert_message}</p>}
      </div>
      {me.orders.some(isPaymentInProcess) && (
        <p className="text-amber-800 sm:col-span-2">
          Tienes un pago en proceso. Si pagaste en OXXO o por SPEI puede tardar; activaremos tu plan cuando Mercado Pago lo confirme.
        </p>
      )}
    </div>
  );
}

export default function SubscriptionsPage() {
  const router = useRouter();
  const trial = useTrial();
  const packages = useBillingPackages();
  const { user } = useAuth();
  // El plan es de la empresa: lo ve cualquier rol que pertenezca a una.
  const hasCompany = user?.company != null;
  const summary = useBillingSummary(hasCompany);
  const activated = usePendingPayments(summary.status === "ready" ? summary.data.me.orders : null);
  const [selectedPlan, setSelectedPlan] = useState<BillingPackage | null>(null);

  const choosePlan = (plan: BillingPackage) => {
    setSelectedPlan(plan);
  };

  return (
    <AppLayout>
      <div
        className="-m-6 min-h-[calc(100vh-70px)] px-5 py-10 text-slate-900 sm:px-8 sm:py-6"
        style={{
          backgroundColor: "#F8F9FF",
          backgroundImage:
            "radial-gradient(circle at 50% 0%, rgba(37, 99, 235, 0.06) 0%, transparent 55%), radial-gradient(#cbd5e1 1px, transparent 1px)",
          backgroundSize: "100% 100%, 24px 24px",
        }}
      >
        <div className="mx-auto max-w-6xl">
          <header className="relative mx-auto mb-10 max-w-2xl text-center sm:mb-2">
            <div className="mb-4 sm:absolute sm:left-0 sm:top-0 sm:mb-0">
              <BackLink label="Volver" onClick={() => router.back()} />
            </div>
            <div className="mx-auto max-w-xl">
              <span className="mb-4 inline-block rounded-full bg-blue-100/80 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700">
                {selectedPlan ? "Resumen de compra" : "Planes y paquetes"}
              </span>
              <h1 className="mb-3 text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
                {selectedPlan ? "Revisa tu paquete" : "Elige el paquete ideal para tu negocio"}
              </h1>
              <p className="text-sm leading-relaxed text-slate-600 sm:text-base">
                {selectedPlan
                  ? "Confirma los detalles de tu selección antes de continuar al pago."
                  : "Selecciona el plan de facturación que mejor se adapte a las necesidades de tu negocio."}
              </p>
            </div>
          </header>

          {!selectedPlan ? (
            <>
              {trial?.status === "available" && (
                <section
                  aria-label="Prueba gratis"
                  className="mb-8 mt-6 flex flex-col gap-4 rounded-2xl border border-blue-200 bg-white p-6 text-slate-600 shadow-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">Prueba antes de comprar</h2>
                    <p className="mt-1 text-sm">Emite {trial.total} facturas de prueba, sin costo y sin validez fiscal.</p>
                  </div>
                  <TrialActivation trial={trial} />
                </section>
              )}
              {activated.length > 0 && (
                <p role="status" className="mt-6 rounded-2xl border border-emerald-200 bg-emerald-50 p-4 text-sm text-emerald-900">
                  <strong className="font-semibold">Pago confirmado:</strong> activamos {activated.map((order) => order.package ?? "tu paquete").join(", ")}.
                </p>
              )}
              {hasCompany && <CurrentPlan summary={summary} onRetry={summary.retry} />}
              {packages.status === "loading" && (
                <p role="status" className="py-10 text-center text-sm text-slate-600">Cargando paquetes…</p>
              )}
              {packages.status === "error" && (
                <div role="alert" className="mx-auto flex max-w-xl flex-wrap items-center justify-center gap-3 rounded-2xl border border-amber-200 bg-amber-50 p-6 text-sm text-amber-900">
                  <p>No pudimos cargar los paquetes.</p>
                  <Retry onClick={packages.retry} />
                </div>
              )}
              {packages.status === "ready" && packages.data.length === 0 && (
                <p className="rounded-2xl border border-slate-200/80 bg-white p-6 text-center text-sm text-slate-600 shadow-sm">
                  Por ahora no hay paquetes disponibles.
                </p>
              )}
              {packages.status === "ready" && packages.data.length > 0 && (
              <section
                aria-label="Comparativa de planes y paquetes"
                className="grid items-stretch gap-6 md:grid-cols-3 md:gap-7"
              >
                {packages.data.map((plan) => {
                  const featured = isFeaturedPlan(plan);
                  const invoices = formatPlanInvoices(plan);
                  return (
                  <article
                    key={plan.code}
                    className={`group relative flex flex-col justify-between rounded-2xl bg-white p-7 transition-all duration-200 hover:-translate-y-1 hover:shadow-xl sm:p-8 ${
                      featured
                        ? "border-2 border-[#2563EB] shadow-lg shadow-blue-900/5 hover:shadow-blue-900/10"
                        : "border border-slate-200/80 shadow-sm hover:border-blue-200"
                    }`}
                  >
                    {featured && (
                      <span className="absolute -top-3.5 left-1/2 -translate-x-1/2 rounded-full bg-[#2563EB] px-3.5 py-1 text-xs font-semibold text-white shadow-sm">
                        Plan destacado
                      </span>
                    )}

                    <div>
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <h2 className="text-xl font-bold text-slate-900">{plan.name}</h2>
                          <p className="text-sm font-medium text-blue-600">{invoices}</p>
                        </div>
                        <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-blue-50 text-blue-600 transition-colors duration-200 group-hover:bg-blue-600 group-hover:text-white">
                          {plan.auto_renew ? (
                            <ShieldCheck className="h-5 w-5" aria-hidden="true" />
                          ) : (
                            <CreditCard className="h-5 w-5" aria-hidden="true" />
                          )}
                        </span>
                      </div>

                      <div className="pb-6">
                        <div className="flex items-baseline gap-1.5">
                          <span className="text-4xl font-extrabold tracking-tight text-slate-900">
                            ${formatSubscriptionPrice(plan.price)}
                          </span>
                          <span className="text-sm font-semibold text-slate-500">{plan.currency}</span>
                        </div>
                        <div className="mt-3 flex flex-wrap gap-2 text-xs text-slate-500">
                          <span className={`rounded-md px-2.5 py-1 font-medium ${featured ? "bg-blue-50 text-blue-700" : "bg-slate-100"}`}>
                            Plan: {formatPlanKind(plan)}
                          </span>
                          <span className={`rounded-md px-2.5 py-1 font-medium ${featured ? "bg-blue-50 text-blue-700" : "bg-slate-100"}`}>
                            Válido: {formatPlanValidity(plan)}
                          </span>
                        </div>
                      </div>

                      <ul className="mb-4 space-y-3.5 text-sm text-slate-600">
                        <li className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
                          <span>{invoices}</span>
                        </li>
                        <li className="flex items-start gap-2.5">
                          <Check className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
                          <span>Vigencia de {formatPlanValidity(plan)}</span>
                        </li>
                      </ul>
                    </div>

                    <button
                      type="button"
                      onClick={() => choosePlan(plan)}
                      aria-label={`Elegir plan ${plan.name}`}
                      className={`w-full rounded-xl px-4 py-3 text-sm font-semibold transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 ${
                        featured
                          ? "bg-[#2563EB] text-white shadow-sm hover:bg-blue-700 hover:shadow-md"
                          : "border border-slate-300 bg-white text-slate-800 hover:border-blue-500 hover:bg-blue-50 hover:text-blue-700"
                      }`}
                    >
                      Elegir {plan.name}
                    </button>
                  </article>
                  );
                })}
              </section>
              )}
            </>
          ) : (
            <section
              aria-label="Resumen del paquete"
              className="mx-auto grid max-w-4xl items-start gap-6 md:grid-cols-[1.2fr_0.8fr]"
            >
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedPlan(null);
                  }}
                  className="mb-6 inline-flex items-center gap-2 text-sm font-semibold text-slate-600 transition-colors hover:text-blue-700"
                >
                  <ArrowLeft className="h-4 w-4" aria-hidden="true" />
                  Cambiar paquete
                </button>
                <h2 className="text-xl font-bold text-slate-900">Continúa al pago</h2>
                <p className="mt-2 text-sm leading-6 text-slate-600">
                  Revisa el resumen de tu paquete. En el siguiente paso pagas en Mercado Pago.
                </p>

                <div className="mt-6 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                  <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
                  <div>
                    <p className="text-sm font-semibold text-blue-800">Pago protegido</p>
                    <p className="mt-1 text-xs leading-5 text-slate-600">
                      Los datos de tu tarjeta se capturan en Mercado Pago; FacturaPro no los recibe. Tu plan se activa cuando Mercado Pago confirma el pago.
                    </p>
                  </div>
                </div>

              </div>

              <aside className="h-fit rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-7">
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">Tu paquete</p>
                <h2 className="mt-2 text-2xl font-bold text-slate-900">{selectedPlan.name}</h2>
                <p className="mt-1 text-sm text-slate-600">{formatPlanKind(selectedPlan)} · vigencia de {formatPlanValidity(selectedPlan)}</p>

                <div className="my-6 border-t border-slate-100" />
                <dl className="space-y-3 text-sm">
                  <div className="flex justify-between gap-4 text-slate-600">
                    <dt>Facturas</dt>
                    <dd className="font-semibold text-slate-800">{formatPlanInvoices(selectedPlan)}</dd>
                  </div>
                  <div className="flex justify-between gap-4 text-slate-600">
                    <dt>Vigencia</dt>
                    <dd className="font-semibold text-slate-800">{formatPlanValidity(selectedPlan)}</dd>
                  </div>
                </dl>

                <div className="my-6 border-t border-slate-100" />
                <div className="flex items-end justify-between gap-4">
                  <span className="text-sm font-medium text-slate-600">Total</span>
                  <span className="text-2xl font-bold text-slate-900">
                    ${formatSubscriptionPrice(selectedPlan.price)} <span className="text-xs font-semibold text-slate-500">{selectedPlan.currency}</span>
                  </span>
                </div>
                <button
                  type="button"
                  onClick={() => router.push(`/pages/subscriptions/checkout?plan=${encodeURIComponent(selectedPlan.code)}`)}
                  className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#2563EB] px-5 py-3 text-sm font-semibold text-white transition-all duration-200 hover:bg-blue-700 hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2"
                >
                  Continuar al pago
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </button>
              </aside>
            </section>
          )}
        </div>
      </div>
    </AppLayout>
  );
}
