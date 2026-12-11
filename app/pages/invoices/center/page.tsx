"use client";

import { useMemo, useState } from "react";
import {
  AlertTriangle,
  Calendar,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Eye,
  FileCode2,
  FileText,
  Lock,
  Plus,
  Search,
  Sparkles,
} from "lucide-react";
import AppLayout from "@/app/components/layout/AppLayout";

type InvoiceStatus = "Timbrada" | "Pendiente" | "Cancelada";

type Invoice = {
  id: string;
  folio: string;
  issuedAt: string;
  clientName: string;
  clientRfc: string;
  total: number;
  status: InvoiceStatus;
};

const invoices: Invoice[] = [
  { id: "1", folio: "FAC-001248", issuedAt: "19 Nov 2026", clientName: "Comercializadora del Norte S.A. de C.V.", clientRfc: "CNO180412AB3", total: 14850, status: "Timbrada" },
  { id: "2", folio: "FAC-001247", issuedAt: "18 Nov 2026", clientName: "Grupo Logístico Azteca S.A.P.I.", clientRfc: "GLA200915KL9", total: 32400, status: "Timbrada" },
  { id: "3", folio: "FAC-001246", issuedAt: "17 Nov 2026", clientName: "Servicios Industriales Bajío S.C.", clientRfc: "SIB150722MN4", total: 8920.5, status: "Pendiente" },
  { id: "4", folio: "FAC-001245", issuedAt: "15 Nov 2026", clientName: "María Fernanda López García", clientRfc: "LOGM890310HT2", total: 5220, status: "Timbrada" },
  { id: "5", folio: "FAC-001244", issuedAt: "14 Nov 2026", clientName: "Soluciones Tecnológicas del Valle S.A.", clientRfc: "STV190105PQ8", total: 19140, status: "Cancelada" },
  { id: "6", folio: "FAC-001243", issuedAt: "12 Nov 2026", clientName: "Constructora e Inmobiliaria Reforma S.A.", clientRfc: "CIR120820RT1", total: 46750, status: "Timbrada" },
  { id: "7", folio: "FAC-001242", issuedAt: "11 Nov 2026", clientName: "Distribuidora Farmacéutica del Centro S.A.", clientRfc: "DFC170228LM6", total: 27310.8, status: "Timbrada" },
  { id: "8", folio: "FAC-001241", issuedAt: "10 Nov 2026", clientName: "Consultoría Estratégica Vallejo y Asociados S.C.", clientRfc: "CEV1507119A4", total: 12750, status: "Pendiente" },
  { id: "9", folio: "FAC-001240", issuedAt: "09 Nov 2026", clientName: "Almacenes Mayoristas San Cristóbal S.A. de C.V.", clientRfc: "AMS930812LL8", total: 58200, status: "Timbrada" },
  { id: "10", folio: "FAC-001239", issuedAt: "08 Nov 2026", clientName: "Omega Data Cloud Technologies Corp.", clientRfc: "ODC1911049P2", total: 2450, status: "Cancelada" },
  { id: "11", folio: "FAC-001238", issuedAt: "07 Nov 2026", clientName: "Transportes Metropolitanos del Norte S.A.", clientRfc: "TMN160524KD3", total: 18620, status: "Timbrada" },
  { id: "12", folio: "FAC-001237", issuedAt: "06 Nov 2026", clientName: "Papelería y Tecnología Aplicada S.A. de C.V.", clientRfc: "PTA180907GH1", total: 3980.4, status: "Pendiente" },
  { id: "13", folio: "FAC-001236", issuedAt: "05 Nov 2026", clientName: "Inmobiliaria Los Pinos del Sur S.A.", clientRfc: "IPS140310NV5", total: 73450, status: "Timbrada" },
  { id: "14", folio: "FAC-001235", issuedAt: "04 Nov 2026", clientName: "Clínica Especializada del Centro S.C.", clientRfc: "CEC170823RT2", total: 11230, status: "Timbrada" },
  { id: "15", folio: "FAC-001234", issuedAt: "03 Nov 2026", clientName: "Energía Renovable del Pacífico S.A. de C.V.", clientRfc: "ERP190421MK8", total: 92340.75, status: "Pendiente" },
  { id: "16", folio: "FAC-001233", issuedAt: "02 Nov 2026", clientName: "Laboratorios Innovación Médica S.A.", clientRfc: "LIM180612PQ4", total: 33180, status: "Timbrada" },
  { id: "17", folio: "FAC-001232", issuedAt: "01 Nov 2026", clientName: "Comercial del Sureste S. de R.L. de C.V.", clientRfc: "CSS150930LM7", total: 15670.2, status: "Cancelada" },
  { id: "18", folio: "FAC-001231", issuedAt: "31 Oct 2026", clientName: "Proyectos y Construcciones del Sur S.A.", clientRfc: "PCS170218BN9", total: 61200, status: "Timbrada" },
  { id: "19", folio: "FAC-001230", issuedAt: "30 Oct 2026", clientName: "Alimentos Selectos de México S.A. de C.V.", clientRfc: "ASM160805KT6", total: 8420.9, status: "Pendiente" },
  { id: "20", folio: "FAC-001229", issuedAt: "29 Oct 2026", clientName: "Grupo Horizonte Empresarial S.A. de C.V.", clientRfc: "GHE200114VD3", total: 41890, status: "Timbrada" },
];

const statusStyles: Record<
  InvoiceStatus,
  { label: string; className: string; dot: string }
> = {
  Timbrada: {
    label: "Timbrada",
    className: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
    dot: "bg-emerald-500",
  },
  Pendiente: {
    label: "Pendiente",
    className: "bg-amber-50 text-amber-700 border-amber-200/60",
    dot: "bg-amber-500",
  },
  Cancelada: {
    label: "Cancelada",
    className: "bg-rose-50 text-rose-700 border-rose-200/60",
    dot: "bg-rose-500",
  },
};

const formatMoney = (value: number) =>
  new Intl.NumberFormat("es-MX", {
    style: "currency",
    currency: "MXN",
    minimumFractionDigits: 2,
  }).format(value);

const FILTERS: ("Todas" | InvoiceStatus)[] = [
  "Todas",
  "Timbrada",
  "Pendiente",
  "Cancelada",
];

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

export default function InvoicesPage() {
  const [search, setSearch] = useState("");
  const [activeFilter, setActiveFilter] = useState<"Todas" | InvoiceStatus>("Todas");
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);

  // Toggle de demo: alterna entre paquete activo y agotado
  const [isPackageExhausted, setIsPackageExhausted] = useState(true);

  const totalFolios = 50;
  const availableFolios = isPackageExhausted ? 0 : 38;
  const usedFolios = totalFolios - availableFolios;
  const usagePercent = Math.round((usedFolios / totalFolios) * 100);

  const filteredInvoices = useMemo(() => {
    const query = search.trim().toLowerCase();
    return invoices.filter((invoice) => {
      const matchesStatus =
        activeFilter === "Todas" || invoice.status === activeFilter;
      const matchesQuery =
        query === "" ||
        [invoice.folio, invoice.clientName, invoice.clientRfc]
          .join(" ")
          .toLowerCase()
          .includes(query);
      return matchesStatus && matchesQuery;
    });
  }, [search, activeFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredInvoices.length / pageSize));
  const safeCurrentPage = Math.min(currentPage, pageCount);
  const visibleInvoices = filteredInvoices.slice(
    (safeCurrentPage - 1) * pageSize,
    safeCurrentPage * pageSize,
  );
  const pageNumbers = getPageNumbers(safeCurrentPage, pageCount);

  const handleSearch = (value: string) => {
    setSearch(value);
    setCurrentPage(1);
  };

  const handleFilter = (filter: "Todas" | InvoiceStatus) => {
    setActiveFilter(filter);
    setCurrentPage(1);
  };

  const handlePageSize = (size: number) => {
    setPageSize(size);
    setCurrentPage(1);
  };

  return (
    <AppLayout>
      <main className="mx-auto min-h-screen max-w-7xl space-y-6 p-1">
        {/* Banner superior: solo cuando el paquete está agotado */}
        {isPackageExhausted && (
          <section
            aria-live="polite"
            className="flex flex-col gap-4 rounded-2xl border border-red-200 bg-gradient-to-r from-red-50 via-amber-50 to-red-50 p-4 shadow-sm sm:p-5 lg:flex-row lg:items-center lg:justify-between"
          >
            <div className="flex items-start gap-3.5 sm:items-center">
              <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-red-200 bg-red-100 text-red-600">
                <AlertTriangle className="h-5 w-5" aria-hidden="true" />
              </span>
              <p className="text-sm font-semibold text-red-950 sm:text-base">
                Límite de facturas alcanzado (50/50) o paquete expirado — ya no
                puedes emitir nuevos comprobantes hasta renovar o contratar un
                nuevo paquete.
              </p>
            </div>
            <div className="shrink-0">
              <button
                type="button"
                onClick={() => {
                  window.location.href = "/pages/subscriptions";
                }}
                className="inline-flex w-full items-center justify-center rounded-xl bg-red-600 px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-red-700 active:bg-red-800 lg:w-auto"
              >
                Contratar nuevo paquete →
              </button>
            </div>
          </section>
        )}

        {/* Header */}
        <header className="flex flex-col gap-4 pt-1 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex flex-wrap items-center gap-2.5">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Dashboard de facturas
              </h1>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              Consulta y descarga tus comprobantes fiscales emitidos.
              {isPackageExhausted
                ? " Emisión bloqueada por falta de cupo activo."
                : " Emite nuevos comprobantes cuando lo necesites."}
            </p>
          </div>

          <div className="shrink-0">
            {isPackageExhausted ? (
              <div className="group relative inline-block">
                <button
                  type="button"
                  disabled
                  aria-disabled="true"
                  aria-describedby="tooltip-cupo-activo"
                  className="inline-flex cursor-not-allowed select-none items-center justify-center gap-2 rounded-xl border border-slate-300 bg-slate-200 px-5 py-2.5 text-sm font-semibold text-slate-500 shadow-sm"
                >
                  <Lock className="h-4 w-4 text-slate-400" aria-hidden="true" />
                  Nueva factura
                </button>
                <div
                  id="tooltip-cupo-activo"
                  role="tooltip"
                  className="pointer-events-none invisible absolute right-0 top-full z-20 mt-2 translate-y-1 whitespace-nowrap rounded-lg bg-slate-900 px-3 py-1.5 text-xs font-medium text-white opacity-0 shadow-lg transition-all duration-150 group-hover:visible group-hover:translate-y-0 group-hover:opacity-100 group-focus-within:visible group-focus-within:translate-y-0 group-focus-within:opacity-100"
                >
                  Requiere cupo activo
                  <span className="absolute -top-1 right-6 h-2 w-2 rotate-45 bg-slate-900" />
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => {
                  window.location.href = "/pages/sales/new";
                }}
                className="inline-flex items-center justify-center gap-2 rounded-xl bg-[#2563eb] px-5 py-2.5 text-sm font-semibold text-white shadow-sm transition-colors hover:bg-blue-700 active:bg-blue-800 focus:outline-none focus:ring-2 focus:ring-[#2563eb] focus:ring-offset-2"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Nueva factura
              </button>
            )}
          </div>
        </header>

        {/* Estado del paquete */}
        <section
          aria-label="Estado del paquete contratado"
          className={`rounded-2xl border bg-white p-6 shadow-sm ${
            isPackageExhausted ? "border-red-200/90" : "border-slate-200/80"
          }`}
        >
          <div className="flex flex-col gap-6 md:flex-row md:items-center md:justify-between">
            <div className="flex-1 space-y-2">
              <div className="flex flex-wrap items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
                    isPackageExhausted
                      ? "border-red-200 bg-red-50 text-red-700"
                      : "border-emerald-200/60 bg-emerald-50 text-emerald-700"
                  }`}
                >
                  <span
                    className={`h-2 w-2 rounded-full ${
                      isPackageExhausted ? "bg-red-500" : "bg-emerald-500"
                    }`}
                  />
                  {isPackageExhausted
                    ? "Paquete Emprendedor 50"
                    : "Paquete Empresario · Activo"}
                </span>
                <span className="inline-flex items-center gap-1.5 rounded-lg border border-amber-200 bg-amber-50 px-2.5 py-1 text-xs font-medium text-amber-700">
                  <Calendar className="h-3.5 w-3.5" aria-hidden="true" />
                  Vencimiento: 19 nov 2026
                </span>
              </div>

              <h2
                className={`text-lg font-bold sm:text-xl ${
                  isPackageExhausted ? "text-red-700" : "text-slate-900"
                }`}
              >
                {isPackageExhausted
                  ? `${availableFolios} de ${totalFolios} facturas disponibles · Estado: Agotado / Expirado`
                  : `${availableFolios} de ${totalFolios} facturas disponibles`}
              </h2>
              <p className="text-sm text-slate-600">
                {isPackageExhausted
                  ? "Has utilizado el 100% de tus timbres incluidos o la vigencia de tu paquete ha concluido. Tus facturas anteriores siguen disponibles para consulta y descarga."
                  : "Tu paquete está activo. Puedes emitir nuevos comprobantes y consultar tu historial."}
              </p>
            </div>

            <div
              className={`w-full shrink-0 rounded-xl border p-4 md:w-72 ${
                isPackageExhausted
                  ? "border-red-100 bg-red-50/60"
                  : "border-slate-200/60 bg-slate-50/60"
              }`}
            >
              <div className="mb-2 flex items-center justify-between text-xs font-semibold">
                <span className="text-slate-700">Consumo del paquete</span>
                <span
                  className={isPackageExhausted ? "text-red-700" : "text-[#2563eb]"}
                >
                  {usedFolios} / {totalFolios} ({usagePercent}%)
                </span>
              </div>
              <div
                role="progressbar"
                aria-valuemin={0}
                aria-valuemax={totalFolios}
                aria-valuenow={usedFolios}
                className={`h-2.5 w-full overflow-hidden rounded-full ${
                  isPackageExhausted ? "bg-red-100" : "bg-slate-100"
                }`}
              >
                <div
                  className={`h-full rounded-full transition-all duration-500 ${
                    isPackageExhausted
                      ? "bg-gradient-to-r from-amber-500 to-red-600"
                      : "bg-[#2563eb]"
                  }`}
                  style={{ width: `${usagePercent}%` }}
                />
              </div>
              <div className="mt-2.5 flex items-center justify-between text-xs text-slate-500">
                <span>
                  Disponibles:{" "}
                  <strong
                    className={
                      isPackageExhausted ? "text-red-700" : "text-slate-700"
                    }
                  >
                    {availableFolios}
                  </strong>
                </span>
                <span>
                  Modo:{" "}
                  <strong
                    className={
                      isPackageExhausted ? "text-amber-700" : "text-slate-700"
                    }
                  >
                    {isPackageExhausted ? "Solo consulta" : "Emisión activa"}
                  </strong>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Búsqueda y filtros */}
        <section
          aria-label="Búsqueda y filtros de facturas"
          className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between"
        >
          <div className="relative w-full max-w-md flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
              aria-hidden="true"
            />
            <input
              id="invoice-search"
              type="search"
              value={search}
              onChange={(event) => handleSearch(event.target.value)}
              placeholder="Buscar por folio, RFC o cliente..."
              className="box box-input-icon"
            />
          </div>

          <div
            role="group"
            aria-label="Filtrar por estado"
            className="flex flex-wrap items-center gap-1.5 rounded-xl border border-slate-200/80 bg-white p-1.5 shadow-sm"
          >
            {FILTERS.map((filter) => {
              const isSelected = activeFilter === filter;
              return (
                <button
                  key={filter}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => handleFilter(filter)}
                  className={`rounded-lg px-3.5 py-1.5 text-xs transition-colors ${
                    isSelected
                      ? "bg-[#2563eb] font-semibold text-white shadow-sm"
                      : "font-medium text-slate-600 hover:bg-slate-100"
                  }`}
                >
                  {filter}
                </button>
              );
            })}
          </div>
        </section>

        {/* Tabla */}
        <section
          aria-label="Listado de facturas realizadas"
          className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm"
        >
          {/* Toolbar de la tabla */}
          <div className="flex flex-col gap-3 border-b border-slate-200/80 px-6 py-4 sm:flex-row sm:items-center sm:justify-between">
            <div className="flex items-center gap-3">
              <h3 className="text-base font-bold text-slate-900">
                Facturas realizadas
              </h3>
              {isPackageExhausted && (
                <span className="inline-flex items-center rounded-full border border-slate-200 bg-slate-100 px-2.5 py-0.5 text-xs font-medium text-slate-600">
                  Solo consulta
                </span>
              )}
            </div>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200/80 bg-slate-50/70 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="px-6 py-3.5 text-center">Folio</th>
                  <th scope="col" className="px-6 py-3.5 text-center">Fecha de emisión</th>
                  <th scope="col" className="px-6 py-3.5">Receptor / RFC</th>
                  <th scope="col" className="px-6 py-3.5 text-center">Total (MXN)</th>
                  <th scope="col" className="px-6 py-3.5 text-center">Estado</th>
                  <th scope="col" className="px-6 py-3.5 text-center">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {visibleInvoices.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                      No se encontraron facturas con los filtros actuales.
                    </td>
                  </tr>
                ) : (
                  visibleInvoices.map((invoice) => {
                    const isCancelled = invoice.status === "Cancelada";
                    const styles = statusStyles[invoice.status];

                    return (
                      <tr
                        key={invoice.id}
                        className="transition-colors hover:bg-slate-50/80"
                      >
                        <td
                          className={`whitespace-nowrap px-6 py-4 text-center font-semibold ${
                            isCancelled ? "text-slate-400 line-through" : "text-[#2563eb]"
                          }`}
                        >
                          <button
                            type="button"
                            onClick={() => {
                              window.location.href = `/pages/invoices/detail/${invoice.id}`;
                            }}
                            title="Ver detalle"
                            aria-label={`Ver detalle de ${invoice.folio}`}
                            className="rounded transition-colors hover:text-blue-700 hover:underline focus:outline-none focus:ring-2 focus:ring-[#2563eb] focus:ring-offset-2"
                          >
                            {invoice.folio}
                          </button>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-center text-slate-600">
                          {invoice.issuedAt}
                        </td>
                        <td className="px-6 py-4">
                          <div
                            className={`font-medium ${
                              isCancelled ? "text-slate-500" : "text-slate-900"
                            }`}
                          >
                            {invoice.clientName}
                          </div>
                          <div className="font-mono text-xs text-slate-500">
                            {invoice.clientRfc}
                          </div>
                        </td>
                        <td
                          className={`whitespace-nowrap px-6 py-4 text-center font-semibold ${
                            isCancelled ? "text-slate-400" : "text-slate-900"
                          }`}
                        >
                          {formatMoney(invoice.total)}
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-center">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-semibold ${styles.className}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
                            {styles.label}
                          </span>
                        </td>
                        <td className="whitespace-nowrap px-6 py-4 text-center">
                          <div className="inline-flex items-center justify-end gap-1.5">
                            <button
                              type="button"
                              title="Descargar PDF"
                              aria-label={`Descargar PDF de ${invoice.folio}`}
                              onClick={() => {}}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/70"
                            >
                              <FileText className="h-3.5 w-3.5 text-rose-600" aria-hidden="true" />
                              PDF
                            </button>
                            <button
                              type="button"
                              title="Descargar XML"
                              aria-label={`Descargar XML de ${invoice.folio}`}
                              onClick={() => {}}
                              className="inline-flex items-center gap-1 rounded-lg bg-slate-100 px-2.5 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-200/70"
                            >
                              <FileCode2 className="h-3.5 w-3.5 text-[#2563eb]" aria-hidden="true" />
                              XML
                            </button>
                            <button
                              type="button"
                              title="Ver detalle"
                              aria-label={`Ver detalle de ${invoice.folio}`}
                              onClick={() => {}}
                              className="inline-flex items-center gap-1 rounded-lg bg-blue-50 px-2.5 py-1.5 text-xs font-medium text-[#2563eb] transition-colors hover:bg-blue-100"
                            >
                              <Eye className="h-3.5 w-3.5" aria-hidden="true" />
                              Ver detalle
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>

          {/* Footer con paginado completo */}
          <div className="flex flex-col gap-4 border-t border-slate-200/80 bg-slate-50/50 px-6 py-4 text-xs text-slate-500 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex flex-wrap items-center gap-4">
              <p>
                {isPackageExhausted ? "Solo consulta · " : ""}
                Mostrando{" "}
                <span className="font-semibold text-slate-700">
                  {filteredInvoices.length === 0
                    ? 0
                    : (safeCurrentPage - 1) * pageSize + 1}
                  –{Math.min(safeCurrentPage * pageSize, filteredInvoices.length)}
                </span>{" "}
                de{" "}
                <span className="font-semibold text-slate-700">
                  {filteredInvoices.length}
                </span>{" "}
                {filteredInvoices.length === 1 ? "factura" : "facturas"}
              </p>

              <label className="flex items-center gap-2">
                <span>Filas por página:</span>
                <div className="relative">
                  <select
                    aria-label="Registros por página"
                    value={pageSize}
                    onChange={(event) => handlePageSize(Number(event.target.value))}
                    className="appearance-none rounded-lg border border-slate-200 bg-white px-2.5 py-1.5 pr-8 text-xs text-slate-700 outline-none focus:border-[#2563eb] focus:ring-2 focus:ring-[#2563eb]/20"
                  >
                    <option value={5}>5</option>
                    <option value={10}>10</option>
                    <option value={15}>15</option>
                    <option value={20}>20</option>
                    <option value={25}>25</option>
                  </select>
                  <ChevronDown
                    className="pointer-events-none absolute right-2 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                    aria-hidden="true"
                  />
                </div>
              </label>
            </div>

            <nav
              aria-label="Paginación"
              className="flex items-center gap-1 self-end lg:self-auto"
            >
              <button
                type="button"
                aria-label="Primera página"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage(1)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronsLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Página anterior"
                disabled={safeCurrentPage <= 1}
                onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronLeft className="h-3.5 w-3.5" aria-hidden="true" />
              </button>

              <div className="flex items-center gap-1">
                {pageNumbers.map((page, index) =>
                  page === "ellipsis" ? (
                    <span
                      key={`ellipsis-${index}`}
                      className="flex h-8 w-8 items-center justify-center text-xs text-slate-400"
                    >
                      …
                    </span>
                  ) : (
                    <button
                      key={page}
                      type="button"
                      aria-label={`Ir a la página ${page}`}
                      aria-current={page === safeCurrentPage ? "page" : undefined}
                      onClick={() => setCurrentPage(page)}
                      className={`flex h-8 w-8 items-center justify-center rounded-lg text-xs font-semibold transition ${
                        page === safeCurrentPage
                          ? "bg-[#2563eb] text-white shadow-sm"
                          : "border border-slate-200 bg-white text-slate-600 hover:bg-slate-50"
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
                disabled={safeCurrentPage >= pageCount}
                onClick={() => setCurrentPage((p) => Math.min(pageCount, p + 1))}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
              <button
                type="button"
                aria-label="Última página"
                disabled={safeCurrentPage >= pageCount}
                onClick={() => setCurrentPage(pageCount)}
                className="flex h-8 w-8 items-center justify-center rounded-lg border border-slate-200 bg-white text-slate-600 transition hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                <ChevronsRight className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </nav>
          </div>
        </section>

        {/* Toggle de demo para presentar ambos estados */}
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-1 rounded-full border border-slate-200 bg-white/95 p-1 shadow-lg backdrop-blur">
          <span className="px-2 text-[10px] font-semibold uppercase tracking-wider text-slate-400">
            Demo
          </span>
          <button
            type="button"
            onClick={() => setIsPackageExhausted(false)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              !isPackageExhausted
                ? "bg-emerald-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Paquete activo
          </button>
          <button
            type="button"
            onClick={() => setIsPackageExhausted(true)}
            className={`rounded-full px-3 py-1.5 text-xs font-semibold transition ${
              isPackageExhausted
                ? "bg-red-600 text-white shadow-sm"
                : "text-slate-600 hover:bg-slate-100"
            }`}
          >
            Paquete agotado
          </button>
        </div>
      </main>
    </AppLayout>
  );
}