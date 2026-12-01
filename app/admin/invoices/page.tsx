"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { createPortal } from "react-dom";
import { useOpenAdminSidebar } from "@/app/admin/AdminSidebarContext";
import Navbar from "@/app/components/layout/Navbar";
import {
  AlertTriangle,
  ArrowDownToLine,
  Ban,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  CircleDollarSign,
  Clock,
  Eye,
  FileText,
  Filter,
  Fingerprint,
  Info,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  X,
  XCircle,
} from "lucide-react";

type InvoiceStatus = "Timbrada" | "Pendiente" | "Cancelada";
type InvoiceType = "Ingreso" | "Egreso";

type DemoInvoice = {
  id: number;
  folio: string;
  uuid: string;
  type: InvoiceType;
  clientName: string;
  clientRfc: string;
  taxRegime: string;
  issuedAt: string;
  dueOrPayment: string;
  isOverdue: boolean;
  total: number;
  currency: "MXN" | "USD";
  subtotal: number;
  tax: number;
  exchangeRate?: number;
  status: InvoiceStatus;
  cancellationReason?: string;
  replacementFolio?: string;
};

const demoInvoices: DemoInvoice[] = [
  {
    id: 1,
    folio: "FAC-2024-0892",
    uuid: "a4f89b12-9c44-482a-89a1-f34389e210cd",
    type: "Ingreso",
    clientName: "Servicios Logísticos del Pacífico S.A.C.",
    clientRfc: "SLP180415L3A",
    taxRegime: "601 General",
    issuedAt: "18 Nov 2024, 14:32",
    dueOrPayment: "Vence: 18 Dic 2024",
    isOverdue: false,
    total: 14500,
    currency: "MXN",
    subtotal: 12500,
    tax: 2000,
    status: "Timbrada",
  },
  {
    id: 2,
    folio: "FAC-2024-0891",
    uuid: "b7d91c88-12fe-4509-90bc-cca76231aa49",
    type: "Ingreso",
    clientName: "Constructora e Inmobiliaria del Norte S.A. de C.V.",
    clientRfc: "CIN050920K81",
    taxRegime: "601 General",
    issuedAt: "18 Nov 2024, 11:15",
    dueOrPayment: "Venció: 18 Nov 2024",
    isOverdue: true,
    total: 24350,
    currency: "MXN",
    subtotal: 20991.38,
    tax: 3358.62,
    status: "Pendiente",
  },
  {
    id: 3,
    folio: "FAC-2024-0890",
    uuid: "99e03a11-88f1-46da-b09a-115fec328811",
    type: "Egreso",
    clientName: "Distribuidora Farmacéutica Global S.A.P.I.",
    clientRfc: "DFG120301TT2",
    taxRegime: "626 RESICO",
    issuedAt: "17 Nov 2024, 09:40",
    dueOrPayment: "Contado (PUE)",
    isOverdue: false,
    total: 3820.5,
    currency: "MXN",
    subtotal: 3293.53,
    tax: 526.97,
    status: "Timbrada",
  },
  {
    id: 4,
    folio: "FAC-2024-0889",
    uuid: "5c010df4-aa76-47b2-8411-ee44109fa923",
    type: "Ingreso",
    clientName: "Omega Data Cloud Technologies Corp.",
    clientRfc: "ODC1911049P2",
    taxRegime: "USD Facturación",
    issuedAt: "16 Nov 2024, 18:22",
    dueOrPayment: "Vence: 16 Dic 2024",
    isOverdue: false,
    total: 2450,
    currency: "USD",
    subtotal: 2112.07,
    tax: 337.93,
    exchangeRate: 20.35,
    status: "Timbrada",
  },
  {
    id: 5,
    folio: "FAC-2024-0888",
    uuid: "01e23f99-4411-477c-a490-bb92301fa382",
    type: "Ingreso",
    clientName: "Consultoría Estratégica Vallejo y Asociados S.C.",
    clientRfc: "CEV1507119A4",
    taxRegime: "Motivo 02 (Con Errores)",
    issuedAt: "15 Nov 2024, 16:50",
    dueOrPayment: "Baja SAT: 16 Nov 2024",
    isOverdue: false,
    total: 6120,
    currency: "MXN",
    subtotal: 5275.86,
    tax: 844.14,
    status: "Cancelada",
    cancellationReason: "Motivo 02 (Con Errores)",
    replacementFolio: "FAC-0895",
  },
  {
    id: 6,
    folio: "FAC-2024-0887",
    uuid: "7890adcb-1123-455b-8710-ee9901aa4541",
    type: "Ingreso",
    clientName: "Almacenes Mayoristas San Cristóbal S.A. de C.V.",
    clientRfc: "AMS930812LL8",
    taxRegime: "601 General",
    issuedAt: "15 Nov 2024, 10:11",
    dueOrPayment: "Vence: 15 Dic 2024",
    isOverdue: false,
    total: 58200,
    currency: "MXN",
    subtotal: 50172.41,
    tax: 8027.59,
    status: "Timbrada",
  },
];

const INVOICES_ROUTE = "/admin/invoices";

const statusLabels: Record<InvoiceStatus, string> = {
  Timbrada: "Timbrada / Vigente",
  Pendiente: "Pendiente de cobro",
  Cancelada: "Cancelada / En baja",
};

const tableHeaders = [
  "Folio / UUID",
  "Receptor / Razón social",
  "Emisión / Vencimiento",
  "Monto total",
  "Estado fiscal SAT",
  "Acciones",
] as const;

function getPageNumbers(current: number, total: number): (number | "ellipsis")[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i + 1);
  }
  const pages: (number | "ellipsis")[] = [1];
  const left = Math.max(2, current - 1);
  const right = Math.min(total - 1, current + 1);
  if (left > 2) pages.push("ellipsis");
  for (let p = left; p <= right; p++) pages.push(p);
  if (right < total - 1) pages.push("ellipsis");
  pages.push(total);
  return pages;
}

const formatMoney = (value: number, currency: "MXN" | "USD") =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency,
    minimumFractionDigits: 2,
  }).format(value);

export default function AdminInvoicesPage() {
  const openAdminSidebar = useOpenAdminSidebar();
  const [invoices, setInvoices] = useState<DemoInvoice[]>(demoInvoices);
  const [search, setSearch] = useState("");
  const [dateFilter, setDateFilter] = useState("30d");
  const [paymentFilter, setPaymentFilter] = useState("");
  const [currencyFilter, setCurrencyFilter] = useState("");
  const [activeTab, setActiveTab] = useState<
    "all" | "stamped" | "pending" | "cancelled"
  >("all");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(25);

  // Modal de cancelación
  const [cancelDialog, setCancelDialog] = useState<DemoInvoice | null>(null);
  const [cancelReason, setCancelReason] = useState<"01" | "02" | "03" | "04" | "">("");
  const [replacementFolio, setReplacementFolio] = useState("");
  const [cancelNotes, setCancelNotes] = useState("");
  const [cancelConfirmed, setCancelConfirmed] = useState(false);
  const [cancelling, setCancelling] = useState(false);

  // Toast
  const [toast, setToast] = useState<{
    visible: boolean;
    type: "processing" | "success";
    message: string;
  } | null>(null);

  // Bloquea scroll del body mientras el modal esté abierto
  useEffect(() => {
    if (!cancelDialog) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [cancelDialog]);

  // Auto-cierre del toast
  useEffect(() => {
    if (!toast?.visible) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const filteredInvoices = useMemo(() => {
    const query = search.trim().toLowerCase();

    return invoices.filter((invoice) => {
      const matchesSearch =
        query === "" ||
        [invoice.folio, invoice.uuid, invoice.clientName, invoice.clientRfc]
          .join(" ")
          .toLowerCase()
          .includes(query);
      const matchesPayment =
        paymentFilter === "" ||
        (paymentFilter === "pue" && invoice.dueOrPayment.includes("PUE")) ||
        (paymentFilter === "ppd" && !invoice.dueOrPayment.includes("PUE"));
      const matchesCurrency =
        currencyFilter === "" || invoice.currency === currencyFilter;
      const matchesTab =
        activeTab === "all" ||
        (activeTab === "stamped" && invoice.status === "Timbrada") ||
        (activeTab === "pending" && invoice.status === "Pendiente") ||
        (activeTab === "cancelled" && invoice.status === "Cancelada");

      return matchesSearch && matchesPayment && matchesCurrency && matchesTab;
    });
  }, [invoices, search, paymentFilter, currencyFilter, activeTab]);

  const pageCount = Math.max(1, Math.ceil(filteredInvoices.length / pageSize));
  const visibleInvoices = filteredInvoices.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const pageNumbers = getPageNumbers(currentPage, pageCount);

  const totalBilled = invoices
    .filter((invoice) => invoice.status !== "Cancelada")
    .reduce(
      (acc, invoice) =>
        acc +
        (invoice.currency === "USD" ? invoice.total * (invoice.exchangeRate ?? 1) : invoice.total),
      0,
    );
  const stampedCount = invoices.filter((invoice) => invoice.status === "Timbrada").length;
  const pendingCount = invoices.filter((invoice) => invoice.status === "Pendiente").length;
  const pendingAmount = invoices
    .filter((invoice) => invoice.status === "Pendiente")
    .reduce((acc, invoice) => acc + invoice.total, 0);
  const cancelledCount = invoices.filter((invoice) => invoice.status === "Cancelada").length;
  const cancelledAmount = invoices
    .filter((invoice) => invoice.status === "Cancelada")
    .reduce((acc, invoice) => acc + invoice.total, 0);

  const metrics = [
    {
      label: "Total facturado (mes)",
      value: formatMoney(totalBilled, "MXN"),
      detail: "Comparado con $161,890.00 del mes anterior",
      trend: "+14.2%",
      icon: CircleDollarSign,
      tone: "text-blue-700",
      iconBackground: "bg-blue-50",
    },
    {
      label: "Facturas timbradas",
      value: stampedCount.toLocaleString("es-MX"),
      detail: "98.6% tasa SAT · sello y timbre activos",
      icon: CheckCircle2,
      tone: "text-emerald-700",
      iconBackground: "bg-emerald-50",
    },
    {
      label: "Pendientes de pago",
      value: pendingCount.toLocaleString("es-MX"),
      detail: `${formatMoney(pendingAmount, "MXN")} saldo acumulado`,
      icon: Clock,
      tone: "text-amber-700",
      iconBackground: "bg-amber-50",
    },
    {
      label: "Canceladas / en proceso",
      value: cancelledCount.toLocaleString("es-MX"),
      detail: `${formatMoney(cancelledAmount, "MXN")} importe cancelado`,
      icon: XCircle,
      tone: "text-rose-700",
      iconBackground: "bg-rose-50",
    },
  ];

  const tabs = [
    { label: "Todas", value: "all" as const, count: invoices.length },
    {
      label: "Timbradas",
      value: "stamped" as const,
      count: invoices.filter((invoice) => invoice.status === "Timbrada").length,
    },
    {
      label: "Pendientes de pago",
      value: "pending" as const,
      count: invoices.filter((invoice) => invoice.status === "Pendiente").length,
    },
    {
      label: "Canceladas / baja",
      value: "cancelled" as const,
      count: invoices.filter((invoice) => invoice.status === "Cancelada").length,
    },
  ];

  const resetFilters = () => {
    setSearch("");
    setDateFilter("30d");
    setPaymentFilter("");
    setCurrencyFilter("");
    setActiveTab("all");
    setCurrentPage(1);
  };

  const exportReport = () => {
    const rows = [
      ["Folio", "UUID", "Tipo", "Cliente", "RFC", "Emisión", "Vencimiento", "Total", "Moneda", "Estado"],
      ...filteredInvoices.map((invoice) => [
        invoice.folio,
        invoice.uuid,
        invoice.type,
        invoice.clientName,
        invoice.clientRfc,
        invoice.issuedAt,
        invoice.dueOrPayment,
        String(invoice.total),
        invoice.currency,
        statusLabels[invoice.status],
      ]),
    ];
    const csv = rows
      .map((row) => row.map((field) => `"${field.replaceAll('"', '""')}"`).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "facturas-demo.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const openCancelDialog = (invoice: DemoInvoice) => {
    setCancelReason("");
    setReplacementFolio("");
    setCancelNotes("");
    setCancelConfirmed(false);
    setCancelDialog(invoice);
  };

  const closeCancelDialog = () => {
    if (cancelling) return;
    setCancelDialog(null);
  };

  const confirmCancellation = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (!cancelDialog) return;

    setCancelling(true);
    setToast({
      visible: true,
      type: "processing",
      message: `Procesando cancelación de la factura ${cancelDialog.folio}...`,
    });

    // Aquí iría la llamada real a la API de cancelación SAT.
    setTimeout(() => {
      setInvoices((current) =>
        current.map((invoice) =>
          invoice.id === cancelDialog.id
            ? {
                ...invoice,
                status: "Cancelada" as InvoiceStatus,
                cancellationReason: `Motivo ${cancelReason}`,
                replacementFolio:
                  cancelReason === "01" ? replacementFolio : invoice.replacementFolio,
              }
            : invoice,
        ),
      );

      const cancelledFolio = cancelDialog.folio;
      const chosenReason = cancelReason;
      setCancelling(false);
      setCancelDialog(null);
      setToast({
        visible: true,
        type: "success",
        message: `La factura ${cancelledFolio} se canceló correctamente (motivo ${chosenReason}).`,
      });
    }, 900);
  };

  return (
    <div className="min-w-0">
      <Navbar
        onOpenSidebar={openAdminSidebar}
        isCollapsed={false}
        isAdminLayout
      />

      <main className="min-w-0 space-y-6 px-4 py-4 sm:px-6 lg:px-8">
        {/* Header */}
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Facturación y comprobantes emitidos
            </h1>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Supervisión, estado de timbrado fiscal y gestión de facturas
              generadas en el sistema.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={exportReport}
              className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <ArrowDownToLine className="h-4 w-4" aria-hidden="true" />
              Exportar reporte (CSV/Excel)
            </button>
            <button
              type="button"
              onClick={() => {
                // TODO: navegar a la ruta de nueva factura
                // router.push(`${INVOICES_ROUTE}/new`);
              }}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Nueva factura
            </button>
          </div>
        </header>

        {/* Aviso demo */}
        <section
          aria-label="Datos de demostración"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-semibold">Vista previa con datos de prueba</h2>
            <p className="mt-1 leading-5 text-amber-800">
              Las facturas y cifras son ficticias y solo sirven para revisar el
              diseño. Los cambios hechos en esta vista son locales y se pierden
              al recargar la página.
            </p>
          </div>
        </section>

        {/* KPIs */}
        <section
          aria-label="Indicadores de facturación"
          className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4"
        >
          {metrics.map(({ label, value, detail, trend, icon: Icon, tone, iconBackground }) => (
            <article
              key={label}
              className="flex flex-col justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div className="flex items-start justify-between gap-3">
                <span className={`flex h-10 w-10 items-center justify-center rounded-lg ${iconBackground} ${tone}`}>
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
                {trend && (
                  <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                    {trend}
                  </span>
                )}
              </div>
              <div>
                <h2 className="text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {label}
                </h2>
                <p className="mt-1 text-2xl font-bold tracking-tight text-slate-900">
                  {value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{detail}</p>
              </div>
            </article>
          ))}
        </section>

        {/* Filtros */}
        <section
          aria-label="Filtros de facturas"
          className="space-y-3 rounded-xl border border-slate-100 bg-white p-3 shadow-sm sm:p-4"
        >
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative block min-w-0 flex-1">
              <span className="sr-only">Buscar facturas</span>
              <Search
                className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
              <input
                type="search"
                value={search}
                onChange={(event) => {
                  setSearch(event.target.value);
                  setCurrentPage(1);
                }}
                placeholder="Buscar por folio, UUID, cliente o RFC..."
                className="h-10 w-full rounded-lg border-2 border-slate-200 bg-[#eff4ff] pl-10 pr-4 text-sm text-slate-700 outline-none transition hover:bg-slate-50 focus:border-blue-500 focus:bg-white placeholder:text-slate-500"
              />
            </label>

            <label className="relative w-40 shrink-0 sm:w-44">
              <span className="sr-only">Rango de fechas</span>
              <select
                value={dateFilter}
                onChange={(event) => {
                  setDateFilter(event.target.value);
                  setCurrentPage(1);
                }}
                className="h-10 w-full appearance-none rounded-lg border-2 border-slate-200 bg-[#eff4ff] px-3 pr-9 text-xs text-slate-700 outline-none transition hover:bg-slate-50 focus:border-blue-500 focus:bg-white"
              >
                <option value="30d">Últimos 30 días</option>
                <option value="month">Mes en curso</option>
                <option value="90d">Últimos 90 días</option>
                <option value="2024">Ejercicio fiscal 2024</option>
                <option value="custom">Personalizado...</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </label>

            <label className="relative w-40 shrink-0 sm:w-44">
              <span className="sr-only">Método de pago</span>
              <select
                value={paymentFilter}
                onChange={(event) => {
                  setPaymentFilter(event.target.value);
                  setCurrentPage(1);
                }}
                className="h-10 w-full appearance-none rounded-lg border-2 border-slate-200 bg-[#eff4ff] px-3 pr-9 text-xs text-slate-700 outline-none transition hover:bg-slate-50 focus:border-blue-500 focus:bg-white"
              >
                <option value="">Método: todos</option>
                <option value="pue">PUE · Una sola exhibición</option>
                <option value="ppd">PPD · Pago en parcialidades</option>
              </select>
              <Filter
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </label>

            <label className="relative w-40 shrink-0 sm:w-44">
              <span className="sr-only">Moneda</span>
              <select
                value={currencyFilter}
                onChange={(event) => {
                  setCurrencyFilter(event.target.value);
                  setCurrentPage(1);
                }}
                className="h-10 w-full appearance-none rounded-lg border-2 border-slate-200 bg-[#eff4ff] px-3 pr-9 text-xs text-slate-700 outline-none transition hover:bg-slate-50 focus:border-blue-500 focus:bg-white"
              >
                <option value="">Moneda: todas</option>
                <option value="MXN">MXN · Peso mexicano</option>
                <option value="USD">USD · Dólar americano</option>
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </label>

            <button
              type="button"
              onClick={resetFilters}
              title="Restablecer filtros"
              className="inline-flex h-10 shrink-0 items-center justify-center gap-1.5 rounded-lg border-2 border-slate-200 px-3 text-xs font-medium text-slate-600 transition hover:bg-slate-50 hover:text-slate-900"
            >
              <RotateCcw className="h-4 w-4" aria-hidden="true" />
              <span className="hidden lg:inline">Restablecer</span>
            </button>
          </div>

          <div className="flex flex-wrap gap-2">
            {tabs.map(({ label, value, count }) => {
              const isSelected = activeTab === value;
              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setActiveTab(value);
                    setCurrentPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition ${
                    isSelected
                      ? "border-blue-800 bg-blue-700 text-white shadow-sm hover:bg-blue-800"
                      : "border-slate-200 bg-slate-100 text-slate-600 hover:border-slate-300 hover:bg-slate-50"
                  }`}
                >
                  <span>{label}</span>
                  <span
                    className={`rounded-full px-1.5 py-0.5 text-[10px] font-bold ${
                      isSelected
                        ? "bg-blue-900 text-white"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
        </section>

        {/* Tabla */}
        <section
          aria-label="Listado de facturas"
          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1100px] border-collapse text-left">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {tableHeaders.map((header) => (
                    <th key={header} scope="col" className="whitespace-nowrap px-4 py-3.5">
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {visibleInvoices.map((invoice) => {
                  const isCancelled = invoice.status === "Cancelada";
                  const isPending = invoice.status === "Pendiente";

                  return (
                    <tr
                      key={invoice.id}
                      className={`transition-colors hover:bg-slate-50/70 ${
                        isCancelled ? "bg-rose-50/30" : ""
                      }`}
                    >
                      <td className="px-4 py-4">
                        <div className="flex items-center gap-2">
                          <span
                            className={`font-semibold ${
                              isCancelled
                                ? "text-slate-500 line-through"
                                : "text-slate-900"
                            }`}
                          >
                            {invoice.folio}
                          </span>
                          <span
                            className={`rounded px-1.5 py-0.5 text-[10px] font-semibold ${
                              invoice.type === "Ingreso"
                                ? "bg-blue-50 text-blue-700"
                                : "bg-slate-100 text-slate-600"
                            }`}
                          >
                            {invoice.type}
                          </span>
                        </div>
                        <p
                          className="mt-1 max-w-[180px] truncate font-mono text-[11px] text-slate-500"
                          title={invoice.uuid}
                        >
                          UUID: {invoice.uuid.slice(0, 8)}...{invoice.uuid.slice(-6)}
                        </p>
                      </td>

                      <td className="px-4 py-4">
                        <p
                          className={`font-semibold ${
                            isCancelled ? "text-slate-500" : "text-slate-900"
                          }`}
                        >
                          {invoice.clientName}
                        </p>
                        <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                          <span className="font-mono">RFC: {invoice.clientRfc}</span>
                          <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">
                            {invoice.taxRegime}
                          </span>
                        </div>
                      </td>

                      <td className="px-4 py-4 font-mono text-xs">
                        <p className="text-slate-700">{invoice.issuedAt}</p>
                        <p
                          className={`mt-0.5 ${
                            invoice.isOverdue
                              ? "font-semibold text-rose-600"
                              : "text-slate-500"
                          }`}
                        >
                          {invoice.dueOrPayment}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-right font-mono">
                        <p
                          className={`font-semibold ${
                            isCancelled
                              ? "text-slate-400 line-through"
                              : "text-slate-900"
                          }`}
                        >
                          {formatMoney(invoice.total, invoice.currency)}{" "}
                          <span className="text-[10px] font-normal text-slate-500">
                            {invoice.currency}
                          </span>
                        </p>
                        <p className="mt-0.5 text-[11px] text-slate-500">
                          {invoice.exchangeRate
                            ? `Tipo de cambio: ${invoice.exchangeRate} MXN`
                            : `Sub: ${formatMoney(invoice.subtotal, invoice.currency)} + IVA ${formatMoney(invoice.tax, invoice.currency)}`}
                        </p>
                      </td>

                      <td className="px-4 py-4 text-center">
                        <span
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-[11px] font-semibold ${
                            isCancelled
                              ? "bg-rose-50 text-rose-700"
                              : isPending
                                ? "bg-amber-50 text-amber-800"
                                : "bg-emerald-50 text-emerald-800"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isCancelled
                                ? "bg-rose-500"
                                : isPending
                                  ? "bg-amber-500"
                                  : "bg-emerald-500"
                            }`}
                          />
                          {statusLabels[invoice.status]}
                        </span>
                      </td>

                      <td className="px-4 py-4">
                        <div className="flex items-center justify-end gap-1.5">
                          <button
                            type="button"
                            title="Ver / PDF"
                            aria-label={`Ver factura ${invoice.folio}`}
                            onClick={() => {
                              // TODO: abrir preview o navegar al detalle
                            }}
                            className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-[11px] font-semibold text-blue-700 transition hover:bg-blue-700 hover:text-white"
                          >
                            <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                            Ver
                          </button>
                          {!isCancelled && (
                            <>
                              <button
                                type="button"
                                title="Editar"
                                aria-label={`Editar factura ${invoice.folio}`}
                                onClick={() => {
                                  // TODO: navegar a edición
                                  // router.push(`${INVOICES_ROUTE}/${invoice.id}/edit`);
                                }}
                                className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-200"
                              >
                                <Pencil className="h-3.5 w-3.5" aria-hidden="true" />
                                Editar
                              </button>
                              <button
                                type="button"
                                title="Cancelar CFDI"
                                aria-label={`Cancelar factura ${invoice.folio}`}
                                onClick={() => openCancelDialog(invoice)}
                                className="inline-flex items-center gap-1 rounded-lg bg-rose-50 px-2.5 py-1.5 text-[11px] font-semibold text-rose-700 transition hover:bg-red-500 hover:text-white"
                              >
                                <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                                Baja
                              </button>
                            </>
                          )}
                          {isCancelled && (
                            <button
                              type="button"
                              title="Ver acuse de cancelación SAT"
                              aria-label={`Ver acuse de ${invoice.folio}`}
                              onClick={() => {
                                // TODO: abrir acuse
                              }}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-[11px] font-semibold text-slate-700 transition hover:bg-slate-200"
                            >
                              <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                              Acuse
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>

          {/* Paginado */}
          <footer className="flex flex-col gap-4 border-t border-slate-100 px-5 py-4 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-4">
              <p className="text-xs text-slate-500">
                Mostrando{" "}
                <span className="font-semibold text-slate-700">
                  {filteredInvoices.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
                  {Math.min(currentPage * pageSize, filteredInvoices.length)}
                </span>{" "}
                de{" "}
                <span className="font-semibold text-slate-700">
                  {filteredInvoices.length}
                </span>{" "}
                facturas
              </p>
              <label className="flex items-center gap-2 text-xs text-slate-500">
                <span>Filas por página:</span>
                <select
                  aria-label="Registros por página"
                  value={pageSize}
                  onChange={(event) => {
                    setPageSize(Number(event.target.value));
                    setCurrentPage(1);
                  }}
                  className="rounded-lg border-2 border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 hover:bg-slate-50 focus:border-blue-500 focus:outline-none"
                >
                  <option value={25}>25</option>
                  <option value={50}>50</option>
                  <option value={100}>100</option>
                </select>
              </label>
            </div>

            <nav aria-label="Paginación" className="flex items-center gap-1 self-end lg:self-auto">
              <button
                type="button"
                aria-label="Primera página"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage(1)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Página anterior"
                disabled={currentPage <= 1}
                onClick={() => setCurrentPage((page) => Math.max(1, page - 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-4 w-4" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-1">
                {pageNumbers.map((page, index) =>
                  page === "ellipsis" ? (
                    <span
                      key={`ellipsis-${index}`}
                      className="flex h-9 w-9 items-center justify-center text-xs text-slate-400"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={page}
                      type="button"
                      aria-label={`Ir a la página ${page}`}
                      aria-current={page === currentPage ? "page" : undefined}
                      onClick={() => setCurrentPage(page)}
                      className={`flex h-9 w-9 items-center justify-center rounded-lg text-xs font-semibold transition ${
                        page === currentPage
                          ? "bg-blue-700 text-white shadow-sm"
                          : "border-2 border-slate-200 text-slate-600 hover:bg-slate-50"
                      }`}
                    >
                      {page}
                    </button>
                  ),
                )}
              </div>

              <button
                type="button"
                aria-label="Página siguiente"
                disabled={currentPage >= pageCount}
                onClick={() => setCurrentPage((page) => Math.min(pageCount, page + 1))}
                className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-4 w-4" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Última página"
                disabled={currentPage >= pageCount}
                onClick={() => setCurrentPage(pageCount)}
                className="flex h-9 w-9 items-center justify-center rounded-lg border-2 border-slate-200 text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronsRight className="h-4 w-4" aria-hidden="true" />
              </button>
            </nav>
          </footer>
        </section>

        {/* Footer de cumplimiento */}
        <section className="flex flex-col items-start justify-between gap-3 rounded-xl border border-slate-200 bg-slate-50 p-4 text-xs text-slate-600 sm:flex-row sm:items-center">
          <p className="flex items-start gap-2">
            <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
            Conexión PAC activa con Proveedor Autorizado de Certificación No.
            58210 SAT. Timbrado en tiempo real vía WebService SOAP v4.0.
          </p>
          <span className="inline-flex items-center gap-1.5 font-semibold text-emerald-700">
            <span className="h-2 w-2 rounded-full bg-emerald-500" />
            Sistema operativo al 100%
          </span>
        </section>
      </main>

      {/* Modal de cancelación SAT */}
      {cancelDialog && (
        <div className="fixed inset-0 z-[100] overflow-y-auto overscroll-contain bg-slate-950/60 backdrop-blur-sm">
          <div className="flex min-h-full items-start justify-center p-3 sm:items-center sm:p-6">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="cancel-dialog-title"
              className="w-full max-w-xl overflow-hidden rounded-xl bg-white shadow-xl"
            >
              {/* Franja superior */}
              <div className="h-1.5 w-full bg-rose-600" />

              {/* Banner de auditoría */}
              <div className="flex flex-wrap items-center justify-between gap-2 bg-rose-50 px-4 py-2">
                <div className="flex items-center gap-1.5">
                  <ShieldCheck className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
                  <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                    Protocolo de cancelación · Art. 29-A CFF
                  </span>
                </div>
                <span className="hidden rounded bg-white px-1.5 py-0.5 font-mono text-[9px] uppercase text-rose-700/80 sm:inline">
                  ID auditoría: CANC-2024-0419
                </span>
              </div>

              <div className="p-4 sm:p-5">
                {/* Encabezado */}
                <div className="mb-4 flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                      <Ban className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2 id="cancel-dialog-title" className="text-base font-bold tracking-tight text-slate-900">
                        ¿Cancelar esta factura?
                      </h2>
                      <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                        <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-slate-600">
                          Baja lógica / Soft delete
                        </span>
                        <span className="text-[10px] text-slate-500">• No destructivo</span>
                      </div>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Cerrar ventana"
                    onClick={closeCancelDialog}
                    disabled={cancelling}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900 disabled:cursor-not-allowed disabled:opacity-40"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <p className="mb-3 text-xs leading-5 text-slate-600">
                  El comprobante no se eliminará físicamente de la base de datos para
                  preservar la trazabilidad fiscal. Su estatus pasará a{" "}
                  <strong>“Cancelada / Inactiva”</strong> con su respectivo acuse de
                  auditoría.
                </p>

                {/* Tarjeta del comprobante */}
                <div className="mb-3 rounded-lg bg-slate-50 p-3">
                  <div className="mb-2 flex items-start justify-between gap-2">
                    <div className="min-w-0">
                      <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                        Comprobante sujeto a cancelación
                      </span>
                      <h3 className="truncate text-xs font-semibold text-slate-900">
                        {cancelDialog.clientName}
                      </h3>
                    </div>
                    <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 shadow-sm">
                      {cancelDialog.folio}
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-2">
                    <div className="rounded-md bg-white p-2 shadow-sm">
                      <div className="text-[9px] font-semibold uppercase text-slate-500">
                        Monto total a anular
                      </div>
                      <div className="truncate text-xs font-semibold text-rose-700">
                        {formatMoney(cancelDialog.total, cancelDialog.currency)}{" "}
                        <span className="text-[10px] font-normal text-slate-500">
                          {cancelDialog.currency}
                        </span>
                      </div>
                    </div>
                    <div className="rounded-md bg-white p-2 shadow-sm">
                      <div className="text-[9px] font-semibold uppercase text-slate-500">
                        Receptor fiscal
                      </div>
                      <div className="truncate font-mono text-[10px] font-semibold text-slate-700">
                        RFC: {cancelDialog.clientRfc}
                      </div>
                    </div>
                    <div className="col-span-2 flex items-center justify-between gap-2 rounded-md bg-white px-2 py-1.5 shadow-sm">
                      <div className="flex min-w-0 items-center gap-1.5">
                        <Fingerprint className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                        <span className="truncate font-mono text-[10px] text-slate-600">
                          UUID: {cancelDialog.uuid}
                        </span>
                      </div>
                      <span className="shrink-0 rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-slate-500">
                        CFDI 4.0
                      </span>
                    </div>
                  </div>
                </div>

                <form onSubmit={confirmCancellation} className="space-y-3">
                  {/* Motivo SAT */}
                  <div>
                    <label className="mb-1.5 block text-[11px] font-semibold text-slate-700">
                      Motivo oficial de cancelación fiscal <span className="text-rose-600">*</span>
                    </label>
                    <div className="space-y-1.5">
                      {[
                        {
                          value: "01" as const,
                          title: "01 · Comprobante emitido con errores con relación",
                          description:
                            "Existe una factura sustituta previamente timbrada que reemplazará este folio.",
                        },
                        {
                          value: "02" as const,
                          title: "02 · Comprobante emitido con errores sin relación",
                          description:
                            "Se cancela por inconsistencias o errores de captura y no se emitirá sustituto.",
                        },
                        {
                          value: "03" as const,
                          title: "03 · No se llevó a cabo la operación comercial",
                          description:
                            "La transacción fue rescindida o desestimada por las partes.",
                        },
                        {
                          value: "04" as const,
                          title: "04 · Operación nominativa en factura global",
                          description:
                            "Venta al público general que luego fue requerida con datos nominativos.",
                        },
                      ].map((option) => {
                        const selected = cancelReason === option.value;
                        return (
                          <label
                            key={option.value}
                            className={`flex cursor-pointer items-start gap-2.5 rounded-lg border-2 p-2.5 transition ${
                              selected
                                ? "border-blue-600 bg-blue-50/40"
                                : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50"
                            }`}
                          >
                            <input
                              type="radio"
                              name="cancellation_reason"
                              value={option.value}
                              checked={selected}
                              onChange={() => setCancelReason(option.value)}
                              className="mt-0.5 h-3.5 w-3.5 shrink-0 accent-blue-700"
                            />
                            <div className="min-w-0">
                              <span className="block text-[11px] font-semibold text-slate-900">
                                {option.title}
                              </span>
                              <span className="block text-[10px] leading-4 text-slate-500">
                                {option.description}
                              </span>
                            </div>
                          </label>
                        );
                      })}
                    </div>
                  </div>

                  {/* Folio de sustitución (solo motivo 01) */}
                  {cancelReason === "01" && (
                    <div>
                      <label
                        htmlFor="replacement-folio"
                        className="mb-1 block text-[11px] font-semibold text-slate-700"
                      >
                        Folio fiscal de sustitución <span className="text-rose-600">*</span>
                      </label>
                      <input
                        id="replacement-folio"
                        required
                        value={replacementFolio}
                        onChange={(event) => setReplacementFolio(event.target.value)}
                        placeholder="Ej. FAC-2024-0895"
                        className="h-9 w-full rounded-lg border-2 border-slate-200 bg-white px-2.5 font-mono text-xs text-slate-700 hover:bg-slate-100 outline-none transition focus:border-blue-500"
                      />
                      <span className="mt-1 block text-[10px] text-slate-500">
                        UUID o folio interno del CFDI que reemplaza al comprobante actual.
                      </span>
                    </div>
                  )}

                  {/* Notas de auditoría */}
                  <div>
                    <label
                      htmlFor="cancel-notes"
                      className="mb-1 block text-[11px] font-semibold text-slate-700"
                    >
                      Justificación interna de auditoría{" "}
                      <span className="font-normal text-slate-500">(Opcional)</span>
                    </label>
                    <textarea
                      id="cancel-notes"
                      rows={2}
                      value={cancelNotes}
                      onChange={(event) => setCancelNotes(event.target.value)}
                      placeholder="Ej. Solicitud expresa del departamento de tesorería por corrección de clave de producto..."
                      className="w-full rounded-lg border-2 border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 outline-none transition hover:bg-slate-100 placeholder:text-slate-400 focus:border-blue-500"
                    />
                  </div>

                  {/* Efectos */}
                  <div className="rounded-lg bg-slate-50 p-3">
                    <div className="mb-1.5 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-600">
                      <Info className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                      Efectos inmediatos de la operación
                    </div>
                    <ul className="space-y-1.5">
                      <li className="flex items-start gap-2">
                        <Ban className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" aria-hidden="true" />
                        <p className="text-[11px] leading-4 text-slate-700">
                          <strong className="font-semibold text-slate-900">Anulación del comprobante:</strong>{" "}
                          el folio {cancelDialog.folio} quedará sellado como inactivo y no podrá
                          cobrarse ni contabilizarse.
                        </p>
                      </li>
                      <li className="flex items-start gap-2">
                        <RotateCcw className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                        <p className="text-[11px] leading-4 text-slate-700">
                          <strong className="font-semibold text-slate-900">Liberación de cupo:</strong>{" "}
                          si el comprobante no fue timbrado formalmente, no se descuenta saldo de la
                          bolsa de timbres.
                        </p>
                      </li>
                      <li className="flex items-start gap-2">
                        <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0 text-blue-700" aria-hidden="true" />
                        <p className="text-[11px] leading-4 text-slate-700">
                          <strong className="font-semibold text-slate-900">Blindaje histórico:</strong>{" "}
                          la metadata original, el usuario solicitante y la fecha de baja se conservan
                          para auditorías.
                        </p>
                      </li>
                    </ul>
                  </div>

                  {/* Confirmación */}
                  <label className="flex cursor-pointer items-start gap-2 rounded-lg bg-rose-50/60 p-2.5 transition hover:bg-rose-50">
                    <input
                      type="checkbox"
                      checked={cancelConfirmed}
                      onChange={(event) => setCancelConfirmed(event.target.checked)}
                      className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-rose-600"
                    />
                    <span className="text-[11px] leading-4 text-slate-700">
                      Entiendo que la factura pasará a estado <strong>Cancelada</strong> y
                      que esta acción no se puede revertir desde esta vista.
                    </span>
                  </label>

                  {/* Acciones */}
                  <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
                    <button
                      type="button"
                      onClick={closeCancelDialog}
                      disabled={cancelling}
                      className="w-full rounded-lg border-2 border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      Cancelar y mantener factura
                    </button>
                    <button
                      type="submit"
                      disabled={
                        cancelling ||
                        !cancelReason ||
                        !cancelConfirmed ||
                        (cancelReason === "01" && !replacementFolio.trim())
                      }
                      className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-red-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-red-700 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                    >
                      {cancelling ? (
                        <>
                          <Clock className="h-3.5 w-3.5 animate-spin" aria-hidden="true" />
                          Procesando baja...
                        </>
                      ) : (
                        <>
                          <Ban className="h-3.5 w-3.5" aria-hidden="true" />
                          Confirmar cancelación
                        </>
                      )}
                    </button>
                  </div>
                </form>
              </div>
            </section>
          </div>
        </div>
      )}

      {/* Toast de confirmación */}
      {toast?.visible &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            style={{ position: "fixed", right: 24, bottom: 24, zIndex: 2147483647 }}
            className="w-[calc(100%-3rem)] max-w-sm"
          >
            <div
              className={`flex items-start gap-3 rounded-xl border bg-white p-4 shadow-2xl ${
                toast.type === "success" ? "border-emerald-200" : "border-blue-200"
              }`}
            >
              <span
                className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                  toast.type === "success"
                    ? "bg-emerald-50 text-emerald-700"
                    : "bg-blue-50 text-blue-700"
                }`}
              >
                {toast.type === "success" ? (
                  <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                ) : (
                  <Clock className="h-5 w-5 animate-spin" aria-hidden="true" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <h3 className="text-sm font-semibold text-slate-900">
                  {toast.type === "success"
                    ? "Factura cancelada"
                    : "Procesando cancelación"}
                </h3>
                <p className="mt-0.5 text-xs leading-5 text-slate-600">
                  {toast.message}
                </p>
              </div>
              <button
                type="button"
                aria-label="Cerrar notificación"
                onClick={() => setToast(null)}
                className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
              >
                <X className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </div>
          </div>,
          document.body,
        )}
    </div>
  );
}