"use client";

import { Suspense, useId, useRef, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  LockKeyhole,
} from "lucide-react";
import AppLayout from "@/app/components/layout/AppLayout";
import {
  formatPlanInvoices,
  formatPlanKind,
  formatPlanValidity,
  formatSubscriptionPrice,
} from "@/src/data/subscriptionPlans";
import { useAuth } from "@/src/hooks/useAuth";
import { useBillingPackages } from "@/src/hooks/useBilling";
import { savePendingCheckout, startCheckout } from "@/src/services/billing.services";
import { navigateTo } from "@/src/services/browserNavigation";

function MercadoPagoBrand({ showWordmark = false }: { showWordmark?: boolean }) {
  return (
    <span className="inline-flex items-center gap-2">
      <span className="flex h-7 w-7 items-center justify-center rounded-full bg-[#009EE3]">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path
            d="M5.5 11.5 9 8.5a2 2 0 0 1 2.6.1l.4.4.4-.4a2 2 0 0 1 2.6-.1l3.5 3.1-3.1 3.3a2 2 0 0 1-2.8.1L12 14.5l-.6.5a2 2 0 0 1-2.8-.1l-3.1-3.4Z"
            stroke="white"
            strokeWidth="1.7"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
          <path d="m8 9.5-2-2-3 3 2.5 2.5M16 9.5l2-2 3 3-2.5 2.5" stroke="white" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" />
        </svg>
      </span>
      {showWordmark && <span className="text-sm font-bold tracking-tight text-[#009EE3]">mercado pago</span>}
    </span>
  );
}

function SubscriptionCheckoutContent() {
  const searchParams = useSearchParams();
  const { user } = useAuth();
  // Sólo un client contrata (el backend lo exige igual: 403 ROLE_NOT_ALLOWED).
  const canPurchase = user?.role === "client" && user.company != null;
  const roleNoteId = useId();
  const planId = searchParams.get("plan");
  const packages = useBillingPackages();
  const plan = packages.status === "ready" ? (packages.data.find((item) => item.code === planId) ?? null) : null;
  const [requiresInvoice, setRequiresInvoice] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  // Un doble clic no debe crear dos órdenes.
  const submitting = useRef(false);

  const handlePayment = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!plan || !canPurchase || submitting.current) return;

    if (requiresInvoice) {
      const rfc = (event.currentTarget.elements.namedItem("rfc") as HTMLInputElement | null)?.value.trim();
      const razon = (event.currentTarget.elements.namedItem("razon_social") as HTMLInputElement | null)?.value.trim();

      if (!rfc || !razon) {
        setPaymentNotice("Captura RFC y razón social para emitir la factura.");
        return;
      }
    }

    submitting.current = true;
    setPaymentNotice(null);
    setProcessing(true);

    try {
      // El backend crea la orden y la liga de pago; aquí no hay llaves de Mercado Pago.
      const checkout = await startCheckout(plan.code);
      savePendingCheckout({ order_id: checkout.order_id, package: plan.code });
      navigateTo(checkout.checkout_url);
    } catch (error: unknown) {
      setPaymentNotice(error instanceof Error ? error.message : "No pudimos iniciar el pago. Inténtalo de nuevo.");
      setProcessing(false);
      submitting.current = false;
    }
  };

  return (
    <div
      className="-m-6 min-h-[calc(100vh-70px)] px-5 py-8 text-slate-900 sm:px-8 sm:py-6"
      style={{
        backgroundColor: "#F8F9FF",
        backgroundImage:
          "radial-gradient(#cbd5e1 1px, transparent 1px)",
        backgroundSize: "24px 24px",
      }}
    >
      <div className="mx-auto max-w-5xl">
        <header className="mb-4">
          <Link
            href="/pages/subscriptions"
            className="mb-4 inline-flex items-center gap-1.5 text-sm font-medium text-slate-500 transition-colors hover:text-blue-600"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver a planes
          </Link>
          <h1 className="text-3xl font-bold tracking-tight text-slate-900">
            Finalizar compra
          </h1>
        </header>

        {packages.status === "loading" ? (
          <p role="status" className="text-sm text-slate-600">Cargando paquete…</p>
        ) : packages.status === "error" ? (
          <section role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="font-semibold text-amber-900">No pudimos cargar el paquete</h2>
            <p className="mt-1 text-sm text-amber-800">Revisa tu conexión e inténtalo de nuevo.</p>
            <button type="button" onClick={packages.retry} className="mt-4 inline-flex text-sm font-semibold text-blue-700 hover:text-blue-800">
              Reintentar
            </button>
          </section>
        ) : !plan ? (
          <section role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="font-semibold text-amber-900">No se encontró el paquete</h2>
            <p className="mt-1 text-sm text-amber-800">Regresa a la selección de planes para comenzar de nuevo.</p>
            <Link href="/pages/subscriptions" className="mt-4 inline-flex text-sm font-semibold text-blue-700 hover:text-blue-800">
              Ver planes disponibles
            </Link>
          </section>
        ) : (
          <form noValidate onSubmit={(event) => void handlePayment(event)}>
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <section
                aria-label="Pago y datos de facturación"
                className="space-y-6 lg:col-span-7"
              >
                <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
                  <div className="flex items-start gap-3">
                    <MercadoPagoBrand showWordmark />
                  </div>
                  <h2 className="mt-4 text-lg font-semibold text-slate-900">Pagas en Mercado Pago</h2>
                  <p className="mt-2 text-sm leading-6 text-slate-600">
                    Al continuar te llevamos a Mercado Pago. Ahí capturas tu tarjeta u otro medio de pago en Mercado Pago; FacturaPro no recibe ni guarda esos datos.
                  </p>
                  {plan.auto_renew ? (
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      La suscripción se paga con tarjeta y se renueva sola cada {formatPlanValidity(plan)}. Puedes desactivar la renovación hasta 7 días antes del vencimiento.
                    </p>
                  ) : (
                    <p className="mt-3 text-sm leading-6 text-slate-600">
                      Si pagas en OXXO o por transferencia SPEI, el paquete se activa cuando Mercado Pago confirme el pago; puede tardar.
                    </p>
                  )}
                  <div className="mt-5 flex items-start gap-3 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                    <LockKeyhole className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
                    <p className="text-xs leading-5 text-slate-600">
                      Tu plan se activa sólo cuando Mercado Pago nos confirma el pago, no al regresar a FacturaPro.
                    </p>
                  </div>
                </section>

                <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
                  <h2 className="mb-4 text-lg font-semibold text-slate-900">Datos para tu factura <span className="text-sm font-normal text-slate-500">(opcional)</span></h2>
                  <label htmlFor="require-invoice" className="mb-5 inline-flex cursor-pointer select-none items-center gap-2.5">
                    <input
                      id="require-invoice"
                      type="checkbox"
                      checked={requiresInvoice}
                      disabled={processing}
                      onChange={(event) => {
                        setRequiresInvoice(event.target.checked);
                        setPaymentNotice(null);
                      }}
                      className="h-4 w-4 rounded border-slate-300 text-blue-600 focus:ring-blue-600"
                    />
                    <span className="text-sm font-medium text-slate-700">Requiero factura de esta compra</span>
                  </label>

                  {requiresInvoice && (
                    <>
                      <div className="grid grid-cols-1 gap-4 border-t border-slate-100 pt-5 sm:grid-cols-2">
                        <div>
                          <label htmlFor="rfc" className="mb-1.5 block text-sm font-medium text-slate-700">RFC</label>
                          <input id="rfc" name="rfc" required disabled={processing} placeholder="XAXX010101000" className="box box-input uppercase placeholder:normal-case" onChange={() => setPaymentNotice(null)} />
                        </div>
                        <div>
                          <label htmlFor="razon-social" className="mb-1.5 block text-sm font-medium text-slate-700">Razón social</label>
                          <input id="razon-social" name="razon_social" required disabled={processing} placeholder="Nombre o razón social" className="box box-input" onChange={() => setPaymentNotice(null)} />
                        </div>
                      </div>
                      <p className="mt-4 text-xs leading-5 text-slate-500">
                        Esta vista todavía no envía ni guarda los datos de facturación.
                      </p>
                    </>
                  )}
                </section>
              </section>

              <aside aria-label="Resumen del pedido" className="lg:col-span-5">
                <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm lg:sticky lg:top-8 sm:p-8">
                  <h2 className="mb-5 text-lg font-semibold text-slate-900">Resumen del pedido</h2>

                  <div className="mb-6 rounded-xl border border-blue-100 bg-blue-50/70 p-4">
                    <div className="flex items-start justify-between gap-3">
                      <div>
                        <h3 className="text-base font-bold text-slate-900">{formatPlanKind(plan)} {plan.name}</h3>
                        <p className="mt-0.5 text-sm font-medium text-blue-700">{formatPlanInvoices(plan)}</p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        {formatPlanValidity(plan)}
                      </span>
                    </div>
                    <p className="mt-3 border-t border-blue-100/80 pt-3 text-xs text-slate-500">
                      Plan: {formatPlanKind(plan)} · Vigencia: {formatPlanValidity(plan)}
                    </p>
                  </div>

                  <dl className="mb-5 space-y-3 border-b border-slate-200 pb-5 text-sm">
                    <div className="flex items-center justify-between text-slate-600">
                      <dt>Paquete</dt>
                      <dd className="font-medium text-slate-900">{plan.name}</dd>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <dt>Facturas</dt>
                      <dd className="font-medium text-slate-900">{formatPlanInvoices(plan)}</dd>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <dt>Vigencia</dt>
                      <dd className="font-medium text-slate-900">{formatPlanValidity(plan)}</dd>
                    </div>
                  </dl>

                  <div className="mb-6 flex items-center justify-between">
                    <span className="text-base font-semibold text-slate-900">Total</span>
                    <span className="text-2xl font-bold text-slate-900">${formatSubscriptionPrice(plan.price)} {plan.currency}</span>
                  </div>

                  {paymentNotice && (
                    <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-900">
                      {paymentNotice}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={processing || !canPurchase}
                    aria-describedby={canPurchase ? undefined : roleNoteId}
                    className="inline-flex w-full items-center justify-center gap-2 rounded-xl bg-[#009EE3] px-6 py-3.5 text-base font-semibold text-white shadow-sm shadow-sky-500/25 transition-all hover:bg-[#0089C7] hover:shadow-md focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[#009EE3] focus-visible:ring-offset-2 active:bg-[#0077AE] disabled:cursor-not-allowed disabled:opacity-70"
                  >
                    {processing ? (
                      <>
                        <svg
                          className="h-4 w-4 animate-spin"
                          viewBox="0 0 24 24"
                          fill="none"
                          aria-hidden="true"
                        >
                          <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" />
                          <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
                        </svg>
                        Conectando con Mercado Pago...
                      </>
                    ) : (
                      <>
                        Pagar con Mercado Pago
                        <span aria-hidden="true">· ${formatSubscriptionPrice(plan.price)} {plan.currency}</span>
                      </>
                    )}
                  </button>
                  {canPurchase ? (
                    <p role="note" className="mt-4 text-center text-xs leading-5 text-slate-500">
                      Te llevaremos a Mercado Pago para completar el pago.
                    </p>
                  ) : (
                    <p id={roleNoteId} className="mt-4 text-center text-xs leading-5 text-slate-500">
                      Sólo un usuario cliente de tu empresa puede contratar paquetes.
                    </p>
                  )}
                </div>
              </aside>
            </div>
          </form>
        )}
      </div>
    </div>
  );
}

export default function SubscriptionCheckoutPage() {
  return (
    <AppLayout>
      <Suspense fallback={<p role="status" className="p-6 text-sm text-slate-600">Cargando checkout...</p>}>
        <SubscriptionCheckoutContent />
      </Suspense>
    </AppLayout>
  );
}