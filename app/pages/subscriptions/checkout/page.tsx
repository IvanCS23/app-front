"use client";

import { Suspense, useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter, useSearchParams } from "next/navigation";
import {
  ArrowLeft,
  Check,
  CreditCard,
} from "lucide-react";
import AppLayout from "@/app/components/layout/AppLayout";
import {
  formatSubscriptionPrice,
  subscriptionPlans,
} from "@/src/data/subscriptionPlans";

type PaymentMethodId = "card" | "wallet";

const paymentMethods: {
  id: PaymentMethodId;
  label: string;
  description: string;
  icon: typeof CreditCard;
}[] = [
  {
    id: "card",
    label: "Tarjeta",
    description: "Tarjeta de crédito o débito",
    icon: CreditCard,
  },
  {
    id: "wallet",
    label: "Mercado Pago",
    description: "Pago con Mercado Pago",
    icon: CreditCard,
  },
];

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
  const router = useRouter();
  const planId = searchParams.get("plan");
  const plan = subscriptionPlans.find((item) => item.id === planId) ?? null;
  const [selectedMethod, setSelectedMethod] = useState<PaymentMethodId>("card");
  const [requiresInvoice, setRequiresInvoice] = useState(false);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);

  const activeMethod = paymentMethods.find((method) => method.id === selectedMethod);

  const handlePaymentAttempt = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (processing) return;

    // 1) Validación nativa de los campos required
    if (!event.currentTarget.checkValidity()) {
      event.currentTarget.reportValidity();
      setPaymentNotice("Completa los campos obligatorios antes de continuar.");
      return;
    }

    // 2) Validación adicional para facturación
    if (requiresInvoice) {
      const rfc = (event.currentTarget.elements.namedItem("rfc") as HTMLInputElement | null)?.value.trim();
      const razon = (event.currentTarget.elements.namedItem("razon_social") as HTMLInputElement | null)?.value.trim();

      if (!rfc || !razon) {
        setPaymentNotice("Captura RFC y razón social para emitir la factura.");
        return;
      }
    }

    // 3) Simula el pago y redirige
    setPaymentNotice(null);
    setProcessing(true);

    setTimeout(() => {
      setProcessing(false);
      const planParam = plan ? `?plan=${plan.id}` : "";
      router.push(`/pages/subscriptions/success${planParam}`);
    }, 1200);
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

        {!plan ? (
          <section role="alert" className="rounded-2xl border border-amber-200 bg-amber-50 p-6">
            <h2 className="font-semibold text-amber-900">No se encontró el paquete</h2>
            <p className="mt-1 text-sm text-amber-800">Regresa a la selección de planes para comenzar de nuevo.</p>
            <Link href="/pages/subscriptions" className="mt-4 inline-flex text-sm font-semibold text-blue-700 hover:text-blue-800">
              Ver planes disponibles
            </Link>
          </section>
        ) : (
          <form noValidate onSubmit={handlePaymentAttempt}>
            <div className="grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
              <section
                aria-label="Método de pago y datos de facturación"
                className="space-y-6 lg:col-span-7"
              >
                <section className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-sm sm:p-8">
                  <div className="mb-5 flex flex-col gap-3 border-b border-slate-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                    <div>
                      <h2 className="text-lg font-semibold text-slate-900">Selecciona tu método de pago</h2>
                      <p className="mt-0.5 text-xs text-slate-500">Captura datos de prueba; no se procesarán cargos.</p>
                    </div>
                  </div>

                  <div aria-label="Métodos de pago" className="grid grid-cols-2 gap-3" role="tablist">
                    {paymentMethods.map((method) => {
                      const Icon = method.icon;
                      const isSelected = selectedMethod === method.id;

                      return (
                        <button
                          key={method.id}
                          id={`payment-tab-${method.id}`}
                          type="button"
                          role="tab"
                          aria-selected={isSelected}
                          aria-controls="payment-method-panel"
                          disabled={processing}
                          onClick={() => {
                            setSelectedMethod(method.id);
                            setPaymentNotice(null);
                          }}
                          className={`flex min-h-16 items-center gap-3 rounded-xl border-2 px-3 py-3 text-left transition-all duration-200 focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-500 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-60 ${
                            isSelected
                              ? "border-blue-600 bg-blue-50/60 text-blue-800"
                              : "border-slate-200 bg-white text-slate-600 hover:border-blue-300 hover:bg-slate-50"
                          }`}
                        >
                          {method.id === "wallet" ? (
                            <MercadoPagoBrand />
                          ) : (
                            <Icon className="h-5 w-5 shrink-0" aria-hidden="true" />
                          )}
                          <span className="min-w-0">
                            <span className="block text-sm font-semibold">{method.label}</span>
                            <span className="mt-0.5 block text-[11px] font-normal text-slate-500">{method.description}</span>
                          </span>
                        </button>
                      );
                    })}
                  </div>

                  <div
                    id="payment-method-panel"
                    role="tabpanel"
                    aria-labelledby={`payment-tab-${selectedMethod}`}
                    className="mt-5 rounded-xl border border-blue-100 bg-blue-50/60 p-5"
                  >
                    {selectedMethod === "card" ? (
                      <div className="space-y-5">
                        <div className="flex flex-col gap-3 border-b border-blue-100 pb-4 sm:flex-row sm:items-center sm:justify-between">
                          <div>
                            <h3 className="text-sm font-semibold text-slate-900">Tarjetas aceptadas</h3>
                            <p className="mt-0.5 text-xs text-slate-600">Crédito y débito</p>
                          </div>
                          <div className="flex items-center gap-2">
                            <span className="inline-flex h-8 items-center rounded-md border border-slate-200 bg-white px-2.5 text-xs font-black italic tracking-wide text-[#1434CB]">VISA</span>
                            <span aria-label="Mastercard" className="inline-flex h-8 items-center gap-1.5 rounded-md border border-slate-200 bg-white px-2">
                              <span className="flex items-center" aria-hidden="true">
                                <span className="h-4 w-4 rounded-full bg-[#EB001B]" />
                                <span className="-ml-1.5 h-4 w-4 rounded-full bg-[#F79E1B]/90" />
                              </span>
                              <span className="text-[9px] font-bold tracking-tight text-slate-700">Mastercard</span>
                            </span>
                          </div>
                        </div>

                        <div>
                          <label htmlFor="card-number" className="mb-1.5 block text-sm font-medium text-slate-700">Número de tarjeta</label>
                          <input
                            id="card-number"
                            name="card_number"
                            type="text"
                            inputMode="numeric"
                            autoComplete="off"
                            maxLength={19}
                            required
                            disabled={processing}
                            placeholder="0000 0000 0000 0000"
                            className="box box-input"
                            onChange={() => setPaymentNotice(null)}
                          />
                        </div>
                        <div>
                          <label htmlFor="card-holder" className="mb-1.5 block text-sm font-medium text-slate-700">Nombre del titular</label>
                          <input
                            id="card-holder"
                            name="card_holder"
                            type="text"
                            autoComplete="off"
                            required
                            disabled={processing}
                            placeholder="Como aparece en la tarjeta"
                            className="box box-input"
                            onChange={() => setPaymentNotice(null)}
                          />
                        </div>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label htmlFor="card-expiry" className="mb-1.5 block text-sm font-medium text-slate-700">Fecha de expiración</label>
                            <input
                              id="card-expiry"
                              name="card_expiry"
                              type="text"
                              inputMode="numeric"
                              autoComplete="off"
                              maxLength={5}
                              required
                              disabled={processing}
                              placeholder="MM/AA"
                              className="box box-input"
                              onChange={() => setPaymentNotice(null)}
                            />
                          </div>
                          <div>
                            <label htmlFor="card-cvv" className="mb-1.5 block text-sm font-medium text-slate-700">CVV</label>
                            <input
                              id="card-cvv"
                              name="card_cvv"
                              type="password"
                              inputMode="numeric"
                              autoComplete="off"
                              maxLength={4}
                              required
                              disabled={processing}
                              placeholder="123"
                              className="box box-input"
                              onChange={() => setPaymentNotice(null)}
                            />
                          </div>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-start gap-3">
                        <MercadoPagoBrand showWordmark />
                        <div>
                          <h3 className="text-sm font-semibold text-slate-900">{activeMethod?.description}</h3>
                          <p className="mt-1 text-sm leading-6 text-slate-600">
                            Esta opción está en modo de prueba. No se realizará ningún cargo desde esta vista.
                          </p>
                        </div>
                      </div>
                    )}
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
                        <h3 className="text-base font-bold text-slate-900">{plan.type} {plan.name}</h3>
                        <p className="mt-0.5 text-sm font-medium text-blue-700">{plan.invoices}</p>
                      </div>
                      <span className="inline-flex shrink-0 items-center gap-1 rounded-full bg-blue-100 px-2.5 py-0.5 text-xs font-semibold text-blue-800">
                        <Check className="h-3 w-3" aria-hidden="true" />
                        Anual
                      </span>
                    </div>
                    <p className="mt-3 border-t border-blue-100/80 pt-3 text-xs text-slate-500">
                      Plan: {plan.type} · Vigencia: Anual
                    </p>
                  </div>

                  <dl className="mb-5 space-y-3 border-b border-slate-200 pb-5 text-sm">
                    <div className="flex items-center justify-between text-slate-600">
                      <dt>Paquete</dt>
                      <dd className="font-medium text-slate-900">{plan.name}</dd>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <dt>Facturas</dt>
                      <dd className="font-medium text-slate-900">{plan.invoices}</dd>
                    </div>
                    <div className="flex items-center justify-between text-slate-600">
                      <dt>Vigencia</dt>
                      <dd className="font-medium text-slate-900">Anual</dd>
                    </div>
                  </dl>

                  <div className="mb-6 flex items-center justify-between">
                    <span className="text-base font-semibold text-slate-900">Total</span>
                    <span className="text-2xl font-bold text-slate-900">${formatSubscriptionPrice(plan.price)} MXN</span>
                  </div>

                  {paymentNotice && (
                    <p role="alert" className="mb-4 rounded-xl border border-amber-200 bg-amber-50 p-3 text-sm leading-5 text-amber-900">
                      {paymentNotice}
                    </p>
                  )}
                  <button
                    type="submit"
                    disabled={processing}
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
                        Procesando pago...
                      </>
                    ) : (
                      <>
                        {selectedMethod === "wallet" ? "Pagar con Mercado Pago" : "Pagar en línea"}
                        <span aria-hidden="true">· ${formatSubscriptionPrice(plan.price)} MXN</span>
                      </>
                    )}
                  </button>
                  <p role="note" className="mt-4 text-center text-xs leading-5 text-slate-500">
                    Modo de prueba: no se enviarán datos ni se realizará ningún cargo.
                  </p>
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