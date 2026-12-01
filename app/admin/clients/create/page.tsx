"use client";

import { useEffect, useRef, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useRouter } from "next/navigation";
import { useOpenAdminSidebar } from "@/app/admin/AdminSidebarContext";
import Navbar from "@/app/components/layout/Navbar";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  CheckCircle2,
  CreditCard,
  FileText,
  Info,
  Landmark,
  Lock,
  Mail,
  MapPin,
  Phone,
  Save,
  ShieldCheck,
  Trash2,
  User,
  UserPlus,
  X,
} from "lucide-react";

type EntityType = "moral" | "fisica";
type PlanType = "Básico" | "Intermedio" | "Premium";

type ClientRegistrationForm = {
  entityType: EntityType;
  rfc: string;
  taxRegime: string;
  legalName: string;
  commercialName: string;
  postalCode: string;
  street: string;
  colony: string;
  city: string;
  state: string;
  contactName: string;
  billingEmail: string;
  contactPhone: string;
  paymentEmail: string;
  plan: PlanType;
  initialQuota: number;
  alertThreshold: number;
  enableStamping: boolean;
  notifyCredentials: boolean;
};

const taxRegimes = [
  "601 - General de Ley Personas Morales",
  "603 - Personas Morales con Fines no Lucrativos",
  "626 - Régimen Simplificado de Confianza (RESICO Moral)",
  "612 - Personas Físicas con Actividades Empresariales y Profesionales",
];

const planOptions: {
  value: PlanType;
  timbres: number;
  description: string;
  recommended?: boolean;
}[] = [
  {
    value: "Básico",
    timbres: 10,
    description: "Ideal para emisión básica y microempresas.",
  },
  {
    value: "Intermedio",
    timbres: 50,
    description: "Complementos fiscales y nómina habilitados.",
    recommended: true,
  },
  {
    value: "Premium",
    timbres: Infinity,
    description: "Multi-usuarios, API y timbrado ilimitado.",
  },
];

const initialForm: ClientRegistrationForm = {
  entityType: "moral",
  rfc: "",
  taxRegime: taxRegimes[0],
  legalName: "",
  commercialName: "",
  postalCode: "",
  street: "",
  colony: "",
  city: "",
  state: "",
  contactName: "",
  billingEmail: "",
  contactPhone: "",
  paymentEmail: "",
  plan: "Intermedio",
  initialQuota: 300,
  alertThreshold: 25,
  enableStamping: true,
  notifyCredentials: true,
};

const CLIENTS_CATALOG_ROUTE = "/admin/clients/catalog";

export default function AdminClientCreatePage() {
  const openAdminSidebar = useOpenAdminSidebar();
  const router = useRouter();
  const [form, setForm] = useState<ClientRegistrationForm>(initialForm);
  const [submitting, setSubmitting] = useState(false);
  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [toast, setToast] = useState<{
    visible: boolean;
    message: string;
    type: "success" | "error";
  } | null>(null);

  const update = <K extends keyof ClientRegistrationForm>(
    key: K,
    value: ClientRegistrationForm[K],
  ) => setForm((current) => ({ ...current, [key]: value }));

  // Limpiar el temporizador si el componente se desmonta.
  useEffect(() => {
    return () => {
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);
    };
  }, []);

  // Cerrar el toast y redirigir únicamente si fue un registro exitoso.
  const closeToast = () => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
      toastTimerRef.current = null;
    }

    const shouldRedirect = toast?.type === "success";
    setToast(null);

    if (shouldRedirect) {
      router.push(CLIENTS_CATALOG_ROUTE);
    }
  };

  const handleSubmit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (submitting) return;

    if (!event.currentTarget.checkValidity()) {
      event.currentTarget.reportValidity();
      setToast({
        visible: true,
        type: "error",
        message:
          "Completa los campos obligatorios y revisa el formato de los correos.",
      });
      return;
    }

    setSubmitting(true);
    // Aquí iría la llamada real a la API. Por ahora simulamos el guardado.
    setTimeout(() => {
      setSubmitting(false);

      // Limpiar cualquier temporizador anterior antes de mostrar el toast.
      if (toastTimerRef.current) clearTimeout(toastTimerRef.current);

      setToast({
        visible: true,
        type: "success",
        message: `${form.legalName || "Cliente"} se registró y activó correctamente.`,
      });

      // El toast permanece visible 7 segundos y después redirige.
      toastTimerRef.current = setTimeout(() => {
        setToast(null);
        toastTimerRef.current = null;
        router.push(CLIENTS_CATALOG_ROUTE);
      }, 7000);
    }, 600);
  };

  const handleDiscard = () => {
    setForm(initialForm);
    router.push(CLIENTS_CATALOG_ROUTE);
  };

  return (
    <div className="min-w-0">
      <Navbar
        onOpenSidebar={openAdminSidebar}
        isCollapsed={false}
        isAdminLayout
      />

      <main className="min-w-0 space-y-3 px-4 py-2 sm:px-6 lg:px-8">
        {/* Breadcrumb + Volver */}
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <nav
            aria-label="Ruta de navegación"
            className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500"
          >
            <a
              href={CLIENTS_CATALOG_ROUTE}
              className="inline-flex items-center gap-1.5 transition hover:text-blue-700"
            >
              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
              Catálogo de clientes
            </a>
            <span aria-hidden="true" className="text-slate-300">/</span>
            <span className="text-blue-700">Registrar nuevo cliente</span>
          </nav>

          <a
            href={CLIENTS_CATALOG_ROUTE}
            className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50"
          >
            <ArrowLeft className="h-4 w-4" aria-hidden="true" />
            Volver a la lista
          </a>
        </div>

        {/* Encabezado */}
        <header className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Alta de cliente emisor
            </h1>
            <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
              CFDI 4.0 / Anexo 20
            </span>
          </div>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
            Completa los datos fiscales y asigna el cupo inicial de timbrado
            para habilitar el emisor en el sistema.
          </p>
        </header>

        {/* Aviso demo */}
        <section
          aria-label="Datos de demostración"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-semibold">Formulario de demostración</h2>
            <p className="mt-1 leading-5 text-amber-800">
              Este formulario no envía datos a la API todavía. Los campos y la
              validación visual sirven para revisar el diseño del alta de
              clientes.
            </p>
          </div>
        </section>

        <form
          onSubmit={handleSubmit}
          noValidate
          className="space-y-6 pb-16"
        >
          {/* Bloque 1: Identificación fiscal */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                <Building2 className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-blue-700">
                  Módulo 01
                </span>
                <h2 className="text-sm font-semibold text-slate-900">
                  Identificación y datos fiscales obligatorios
                </h2>
              </div>
            </div>

            <div className="space-y-4 p-5">
              {/* Tipo de persona */}
              <div>
                <label className="mb-2 block text-xs font-semibold text-slate-700">
                  Naturaleza fiscal de la entidad
                </label>
                <div className="grid max-w-xl grid-cols-1 gap-2 rounded-xl bg-slate-100 p-1 sm:grid-cols-2">
                  <label
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
                      form.entityType === "moral"
                        ? "bg-white text-blue-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <input
                      type="radio"
                      name="entity_type"
                      value="moral"
                      checked={form.entityType === "moral"}
                      onChange={() => update("entityType", "moral")}
                      className="hidden"
                    />
                    <Building2 className="h-4 w-4" aria-hidden="true" />
                    Persona Moral / Jurídica
                  </label>
                  <label
                    className={`flex cursor-pointer items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold transition ${
                      form.entityType === "fisica"
                        ? "bg-white text-blue-700 shadow-sm"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    <input
                      type="radio"
                      name="entity_type"
                      value="fisica"
                      checked={form.entityType === "fisica"}
                      onChange={() => update("entityType", "fisica")}
                      className="hidden"
                    />
                    <User className="h-4 w-4" aria-hidden="true" />
                    Persona Física / Natural
                  </label>
                </div>
              </div>

              {/* RFC + Régimen */}
              <div className="grid gap-4 lg:grid-cols-12">
                <div className="lg:col-span-5">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label htmlFor="rfc" className="text-xs font-semibold text-slate-700">
                      RFC / Identificación fiscal <span className="text-rose-600">*</span>
                    </label>
                    <span className="text-[10px] text-slate-500">12/13 caracteres</span>
                  </div>
                  <div className="flex items-center gap-2">
                    <div className="relative flex-1">
                      <BadgeCheck
                        className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                        aria-hidden="true"
                      />
                      <input
                        id="rfc"
                        required
                        value={form.rfc}
                        onChange={(event) => update("rfc", event.target.value.toUpperCase())}
                        placeholder="ej. DNI980415L3A"
                        className="h-10 w-full rounded-lg border-2 border-slate-200 bg-white pl-9 pr-3 font-mono text-xs uppercase text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                      />
                    </div>
                    <button
                      type="button"
                      className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-slate-100 px-3 text-xs font-semibold text-blue-700 transition hover:bg-slate-200 "
                    >
                      <ShieldCheck className="h-4 w-4" aria-hidden="true" />
                      Validar SAT
                    </button>
                  </div>
                </div>

                <div className="lg:col-span-7">
                  <div className="mb-1.5 flex items-center justify-between gap-2">
                    <label htmlFor="taxRegime" className="text-xs font-semibold text-slate-700">
                      Régimen fiscal <span className="text-rose-600">*</span>
                    </label>
                    <span className="text-[10px] text-slate-500">Catálogo oficial v4.0</span>
                  </div>
                  <div className="relative">
                    <Landmark
                      className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                      aria-hidden="true"
                    />
                    <select
                      id="taxRegime"
                      value={form.taxRegime}
                      onChange={(event) => update("taxRegime", event.target.value)}
                      className="h-10 w-full appearance-none rounded-lg border-2 border-slate-200 bg-white pl-9 pr-9 text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                    >
                      {taxRegimes.map((regime) => (
                        <option key={regime} value={regime}>{regime}</option>
                      ))}
                    </select>
                    <ChevronDownIcon />
                  </div>
                  <p className="mt-1.5 text-[10px] text-slate-500">
                    Determina los gravámenes, retenciones y complementos aplicables.
                  </p>
                </div>
              </div>

              {/* Razón social + Nombre comercial */}
              <div className="grid gap-4 lg:grid-cols-2">
                <div>
                  <label htmlFor="legalName" className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Razón social oficial <span className="text-rose-600">*</span>
                  </label>
                  <input
                    id="legalName"
                    required
                    value={form.legalName}
                    onChange={(event) => update("legalName", event.target.value)}
                    placeholder="Distribuidora Nacional de Insumos Médicos S.A. de C.V."
                    className="h-10 w-full rounded-lg border-2 border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                  />
                  <span className="mt-1 block text-[10px] text-slate-500">
                    Debe coincidir exactamente con la Constancia de Situación Fiscal.
                  </span>
                </div>
                <div>
                  <label htmlFor="commercialName" className="mb-1.5 block text-xs font-semibold text-slate-700">
                    Nombre comercial <span className="font-normal text-slate-500">(Opcional)</span>
                  </label>
                  <input
                    id="commercialName"
                    value={form.commercialName}
                    onChange={(event) => update("commercialName", event.target.value)}
                    placeholder="ej. Medix Supply Co."
                    className="h-10 w-full rounded-lg border-2 border-slate-200 bg-white px-3 text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                  />
                  <span className="mt-1 block text-[10px] text-slate-500">
                    Identificador para interfaz y plantillas PDF.
                  </span>
                </div>
              </div>

              {/* Domicilio fiscal */}
              <div className="pt-2">
                <h3 className="mb-2 flex items-center gap-1.5 text-xs font-semibold text-slate-700">
                  <MapPin className="h-4 w-4 text-blue-700" aria-hidden="true" />
                  Domicilio fiscal registrado
                </h3>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-6">
                  <div className="lg:col-span-1">
                    <label htmlFor="postalCode" className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                      C.P. Fiscal *
                    </label>
                    <input
                      id="postalCode"
                      required
                      value={form.postalCode}
                      onChange={(event) => update("postalCode", event.target.value)}
                      className="h-9 w-full rounded-lg border-2 border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                    />
                  </div>
                  <div className="sm:col-span-2 lg:col-span-3">
                    <label htmlFor="street" className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                      Calle y número *
                    </label>
                    <input
                      id="street"
                      required
                      value={form.street}
                      onChange={(event) => update("street", event.target.value)}
                      className="h-9 w-full rounded-lg border-2 border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                    />
                  </div>
                  <div className="lg:col-span-2">
                    <label htmlFor="colony" className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                      Colonia / Distrito *
                    </label>
                    <input
                      id="colony"
                      required
                      value={form.colony}
                      onChange={(event) => update("colony", event.target.value)}
                      className="h-9 w-full rounded-lg border-2 border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                    />
                  </div>
                  <div className="lg:col-span-3">
                    <label htmlFor="city" className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                      Alcaldía / Municipio *
                    </label>
                    <input
                      id="city"
                      required
                      value={form.city}
                      onChange={(event) => update("city", event.target.value)}
                      className="h-9 w-full rounded-lg border-2 border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                    />
                  </div>
                  <div className="lg:col-span-3">
                    <label htmlFor="state" className="mb-1 block text-[10px] font-semibold uppercase text-slate-500">
                      Estado / Entidad federativa *
                    </label>
                    <input
                      id="state"
                      required
                      value={form.state}
                      onChange={(event) => update("state", event.target.value)}
                      className="h-9 w-full rounded-lg border-2 border-slate-200 bg-white px-2.5 text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                    />
                  </div>
                </div>
              </div>
            </div>
          </section>

          {/* Bloque 2: Contacto */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700">
                <User className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-indigo-700">
                  Módulo 02
                </span>
                <h2 className="text-sm font-semibold text-slate-900">
                  Contacto administrativo y facturación
                </h2>
              </div>
            </div>

            <div className="grid gap-4 p-5 md:grid-cols-2">
              <div>
                <label htmlFor="contactName" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Representante o contacto principal <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <User
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="contactName"
                    required
                    value={form.contactName}
                    onChange={(event) => update("contactName", event.target.value)}
                    placeholder="Nombre y apellidos"
                    className="h-10 w-full rounded-lg border-2 border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                  />
                </div>
                <span className="mt-1 block text-[10px] text-slate-500">
                  Titular apoderado para recepción de timbres y firmas.
                </span>
              </div>

              <div>
                <label htmlFor="billingEmail" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Correo de facturación y XML <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Mail
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="billingEmail"
                    required
                    type="email"
                    value={form.billingEmail}
                    onChange={(event) => update("billingEmail", event.target.value)}
                    placeholder="cfdi@empresa.com"
                    className="h-10 w-full rounded-lg border-2 border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                  />
                </div>
                <div className="mt-1 flex items-center gap-1.5 text-[10px] text-blue-700">
                  <Info className="h-3 w-3" aria-hidden="true" />
                  Se enviarán copias de todos los comprobantes XML / PDF timbrados.
                </div>
              </div>

              <div>
                <label htmlFor="contactPhone" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Teléfono celular / WhatsApp empresarial <span className="text-rose-600">*</span>
                </label>
                <div className="relative">
                  <Phone
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="contactPhone"
                    required
                    type="tel"
                    value={form.contactPhone}
                    onChange={(event) => update("contactPhone", event.target.value)}
                    placeholder="+52 (55) 0000 0000"
                    className="h-10 w-full rounded-lg border-2 border-slate-200 bg-white pl-9 pr-3 font-mono text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                  />
                </div>
                <span className="mt-1 block text-[10px] text-slate-500">
                  Alertas críticas de cupo bajo y renovaciones CSD vía WhatsApp.
                </span>
              </div>

              <div>
                <label htmlFor="paymentEmail" className="mb-1.5 block text-xs font-semibold text-slate-700">
                  Correo de pagos / cobranza{" "}
                  <span className="font-normal text-slate-500">(Opcional)</span>
                </label>
                <div className="relative">
                  <CreditCard
                    className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                  <input
                    id="paymentEmail"
                    type="email"
                    value={form.paymentEmail}
                    onChange={(event) => update("paymentEmail", event.target.value)}
                    placeholder="pagos@empresa.mx"
                    className="h-10 w-full rounded-lg border-2 border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50"
                  />
                </div>
                <span className="mt-1 block text-[10px] text-slate-500">
                  Para envío de complementos de pago y estados de cuenta.
                </span>
              </div>
            </div>
          </section>

          {/* Bloque 3: Plan y cupo */}
          <section className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm">
            <div className="flex items-center gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700">
                <FileText className="h-5 w-5" aria-hidden="true" />
              </span>
              <div className="min-w-0">
                <span className="block text-[10px] font-bold uppercase tracking-wider text-emerald-700">
                  Módulo 03
                </span>
                <h2 className="text-sm font-semibold text-slate-900">
                  Asignación de plan, cantidad de timbres y configuración
                </h2>
              </div>
            </div>

            <div className="space-y-5 p-5">
              {/* Selector de plan */}
              <div>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-700">
                    Seleccione el paquete de emisión fiscal
                  </label>
                  <span className="text-[10px] text-slate-500">
                    Facturación recurrente o bolsa prepago
                  </span>
                </div>
                <div className="grid grid-cols-1 gap-3 sm:grid-cols-3">
                  {planOptions.map((plan) => {
                    const selected = form.plan === plan.value;
                    return (
                      <label
                        key={plan.value}
                        className={`relative flex cursor-pointer flex-col justify-between rounded-xl border-2 p-4 shadow-sm transition ${
                          selected
                            ? "border-blue-600 bg-blue-50/40"
                            : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="radio"
                          name="plan_type"
                          value={plan.value}
                          checked={selected}
                          onChange={() => update("plan", plan.value)}
                          className="hidden"
                        />
                        {plan.recommended && (
                          <span className="absolute -top-2.5 right-3 rounded-full bg-blue-700 px-2 py-0.5 text-[9px] font-bold uppercase tracking-wide text-white shadow-sm">
                            Recomendado
                          </span>
                        )}
                        <div className="flex items-center justify-between">
                          <span
                            className={`text-[11px] font-bold uppercase tracking-wider ${
                              selected ? "text-blue-700" : "text-slate-500"
                            }`}
                          >
                            {plan.value}
                          </span>
                          <FileText
                            className={`h-4 w-4 ${selected ? "text-blue-700" : "text-slate-400"}`}
                            aria-hidden="true"
                          />
                        </div>
                        <div className="mt-3">
                          <div
                            className={`text-2xl font-bold tracking-tight ${
                              selected ? "text-blue-700" : "text-slate-900"
                            }`}
                          >
                            {plan.timbres === Infinity ? (
                              <span className="inline-flex items-baseline gap-2">
                                <span className="text-5xl leading-none" aria-label="Infinito">∞</span>
                              </span>
                            ) : (
                              plan.timbres.toLocaleString("es-MX")
                            )}
                          </div>
                          <span className="text-[10px] text-slate-500">
                            {plan.timbres === Infinity ? "timbres ilimitados / mes" : "timbres incluidos"}
                          </span>
                        </div>
                        <div
                          className={`mt-3 rounded-md p-2 text-[10px] font-medium ${
                            selected
                              ? "bg-white text-slate-700"
                              : "bg-slate-50 text-slate-500"
                          }`}
                        >
                          {plan.description}
                        </div>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Switches */}
              <div className="space-y-2">
                <label className="flex cursor-pointer items-start gap-3 rounded-lg p-3 transition hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={form.enableStamping}
                    onChange={(event) => update("enableStamping", event.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-blue-700"
                  />
                  <span>
                    <span className="block text-xs font-semibold text-slate-900">
                      Habilitar timbrado inmediato en producción
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      Si está activo, el emisor podrá generar timbres válidos al
                      adjuntar su CSD (.CER y .KEY).
                    </span>
                  </span>
                </label>

                <label className="flex cursor-pointer items-start gap-3 rounded-lg p-3 transition hover:bg-slate-50">
                  <input
                    type="checkbox"
                    checked={form.notifyCredentials}
                    onChange={(event) => update("notifyCredentials", event.target.checked)}
                    className="mt-0.5 h-4 w-4 shrink-0 rounded accent-blue-700"
                  />
                  <span>
                    <span className="block text-xs font-semibold text-slate-900">
                      Notificar credenciales al cliente por correo
                    </span>
                    <span className="block text-[11px] text-slate-500">
                      Se enviará un correo de bienvenida a{" "}
                      <strong>{form.billingEmail || "correo de facturación"}</strong>{" "}
                      con enlace de configuración de contraseña.
                    </span>
                  </span>
                </label>
              </div>
            </div>
          </section>

          {/* Resumen de validación */}
          <section className="flex flex-col items-start justify-between gap-4 rounded-xl border border-slate-200 bg-white p-4 shadow-sm md:flex-row md:items-center">
            <div className="flex items-center gap-3">
              <span className="flex h-12 w-12 items-center justify-center rounded-full bg-emerald-50 text-emerald-700">
                <CheckCircle2 className="h-6 w-6" aria-hidden="true" />
              </span>
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  Validación de esquema completada
                </h4>
                <p className="text-xs text-slate-500">
                  Todos los campos requeridos por la autoridad tributaria cumplen
                  con la norma técnica.
                </p>
              </div>
            </div>
            <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-3 py-1 text-xs font-bold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
              Sello CSD listo para carga
            </span>
          </section>

          {/* Barra de acciones */}
          <div className="sticky bottom-4 z-40 flex flex-col-reverse items-center justify-between gap-3 rounded-2xl border border-slate-200 bg-white/95 p-3 shadow-xl backdrop-blur-md sm:flex-row">
            <button
              type="button"
              onClick={handleDiscard}
              className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-red-500 px-4 py-2.5 text-xs font-semibold text-white transition hover:bg-red-400 sm:w-auto"
            >
              <Trash2 className="h-4 w-4" aria-hidden="true" />
              Cancelar y descartar
            </button>
            <div className="flex w-full items-center justify-end gap-2 sm:w-auto">
              <button
                type="button"
                onClick={handleDiscard}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border-2 border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:flex-none"
              >
                <Save className="h-4 w-4" aria-hidden="true" />
                Guardar borrador
              </button>
              <button
                type="submit"
                disabled={submitting || toast?.type === "success"}
                className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none"
              >
                <UserPlus className="h-4 w-4" aria-hidden="true" />
                {submitting ? "Guardando..." : "Registrar y activar cliente"}
              </button>
            </div>
          </div>
        </form>

        <p className="flex items-start gap-2 text-xs leading-5 text-slate-500">
          <Lock className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
          La información fiscal se transmite cifrada (TLS 1.3) y debe validarse
          en el servidor antes de habilitar el timbrado del emisor.
        </p>
      </main>

      {toast?.visible && typeof document !== "undefined" && createPortal(
        <div
          role={toast.type === "error" ? "alert" : "status"}
          aria-live={toast.type === "error" ? "assertive" : "polite"}
          style={{ position: "fixed", right: 24, bottom: 24, zIndex: 2147483647 }}
          className="w-[calc(100%-3rem)] max-w-sm"
        >
          <div
            className={`flex items-start gap-3 rounded-xl border bg-white p-4 shadow-2xl ${
              toast.type === "success"
                ? "border-emerald-200"
                : "border-amber-200"
            }`}
          >
            <span
              className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                toast.type === "success"
                  ? "bg-emerald-50 text-emerald-700"
                  : "bg-amber-50 text-amber-700"
              }`}
            >
              {toast.type === "success" ? (
                <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
              ) : (
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              )}
            </span>
            <div className="min-w-0 flex-1">
              <h3 className="text-sm font-semibold text-slate-900">
                {toast.type === "success"
                  ? "Cliente registrado"
                  : "Revisa los campos obligatorios"}
              </h3>
              <p className="mt-0.5 text-xs leading-5 text-slate-600">
                {toast.message}
              </p>
              {toast.type === "success" && (
                <p className="mt-1 text-[10px] text-slate-400">
                  Redirigiendo al catálogo en 7 segundos...
                </p>
              )}
            </div>
            <button
              type="button"
              aria-label="Cerrar notificación"
              onClick={closeToast}
              className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-3.5 w-3.5" aria-hidden="true" />
            </button>
          </div>
        </div>,
        document.body
      )}
    </div>
  );
}

/** Chevron para los selects (evita importar más iconos) */
function ChevronDownIcon() {
  return (
    <svg
      className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      aria-hidden="true"
    >
      <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}