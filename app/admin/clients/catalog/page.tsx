"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import { useRouter } from "next/navigation";
import { useOpenAdminSidebar } from "@/app/admin/AdminSidebarContext";
import Navbar from "@/app/components/layout/Navbar";
import {
  AlertTriangle,
  Archive,
  Ban,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  Download,
  FileCheck2,
  Filter,
  Gavel,
  Lock,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  ShieldCheck,
  UserX,
  Users,
  X,
} from "lucide-react";

type DemoClientStatus = "Activo" | "Suspendido" | "Inactivo";

type DemoClient = {
  id: number;
  initials: string;
  name: string;
  rfc: string;
  contact: string;
  email: string;
  phone: string;
  taxRegime: string;
  plan: string;
  status: DemoClientStatus;
  usedFolios: number;
  assignedFolios: number;
  registrationDate: string;
  lastStamped: string;
  certificate: string;
};

const initialDemoClients: DemoClient[] = [
  {
    id: 1,
    initials: "CC",
    name: "Comercial del Centro, S.A. de C.V.",
    rfc: "CCC010101AAA",
    contact: "Mariana López García",
    email: "mariana.lopez@example.test",
    phone: "+52 55 5555 0101",
    taxRegime: "601 · General de Ley",
    plan: "Intermedio",
    status: "Activo",
    usedFolios: 3450,
    assignedFolios: 5000,
    registrationDate: "14 feb 2025",
    lastStamped: "Hace 22 min",
    certificate: "CSD vigente",
  },
  {
    id: 2,
    initials: "LP",
    name: "Logística del Pacífico, S.A. de C.V.",
    rfc: "LPA020202BBB",
    contact: "Carlos Mendoza Ruiz",
    email: "carlos.mendoza@example.test",
    phone: "+52 33 5555 0202",
    taxRegime: "626 · Régimen Simplificado",
    plan: "Básico",
    status: "Activo",
    usedFolios: 940,
    assignedFolios: 1000,
    registrationDate: "03 mar 2025",
    lastStamped: "Hace 3 horas",
    certificate: "CSD por vencer",
  },
  {
    id: 3,
    initials: "IS",
    name: "Inversiones del Sur, S. de R.L. de C.V.",
    rfc: "ISS030303CCC",
    contact: "Roberto Sánchez Pérez",
    email: "roberto.sanchez@example.test",
    phone: "+52 81 5555 0303",
    taxRegime: "601 · General de Ley",
    plan: "Premium",
    status: "Activo",
    usedFolios: 8900,
    assignedFolios: 20000,
    registrationDate: "11 nov 2024",
    lastStamped: "Hace 5 min",
    certificate: "CSD vigente",
  },
  {
    id: 4,
    initials: "TA",
    name: "Tecnología Avanzada del Norte, S.A. de C.V.",
    rfc: "TAN040404DDD",
    contact: "Elena Torres Díaz",
    email: "elena.torres@example.test",
    phone: "+52 55 5555 0404",
    taxRegime: "601 · General de Ley",
    plan: "Básico",
    status: "Suspendido",
    usedFolios: 500,
    assignedFolios: 500,
    registrationDate: "19 ago 2024",
    lastStamped: "Hace 42 días",
    certificate: "CSD vencido",
  },
  {
    id: 5,
    initials: "SN",
    name: "Soluciones del Norte, S.A. de C.V.",
    rfc: "SNO050505EEE",
    contact: "Gabriela Orozco Paz",
    email: "gabriela.orozco@example.test",
    phone: "+52 55 5555 0505",
    taxRegime: "601 · General de Ley",
    plan: "Intermedio",
    status: "Activo",
    usedFolios: 1120,
    assignedFolios: 3000,
    registrationDate: "05 may 2025",
    lastStamped: "Hace 1 hora",
    certificate: "CSD vigente",
  },
];

const extraClientNames = [
  "Grupo Horizonte Empresarial, S.A. de C.V.",
  "Distribuidora del Bajío, S. de R.L. de C.V.",
  "Consultoría Integral Mexicana, S.C.",
  "Manufacturas del Valle, S.A. de C.V.",
  "Comercializadora Nueva Era, S.A. de C.V.",
  "Servicios Industriales del Norte, S.A. de C.V.",
  "Alimentos Selectos de México, S.A. de C.V.",
  "Transportes Metropolitanos, S. de R.L. de C.V.",
  "Inmobiliaria Los Pinos, S.A. de C.V.",
  "Clínica Especializada del Centro, S.C.",
  "Papelería y Tecnología Aplicada, S.A. de C.V.",
  "Energía Renovable del Pacífico, S.A. de C.V.",
  "Proyectos y Construcciones del Sur, S.A. de C.V.",
  "Laboratorios Innovación Médica, S.A. de C.V.",
  "Comercial del Sureste, S. de R.L. de C.V.",
];

const demoPlans = ["Básico", "Intermedio", "Premium"];
const demoStatuses: DemoClientStatus[] = [
  "Activo",
  "Activo",
  "Suspendido",
  "Inactivo",
  "Activo",
];
const demoUsagePercentages = [23, 48, 72, 91, 100, 34, 64, 87, 15, 56, 95, 42, 78, 28, 83];

const extraDemoClients: DemoClient[] = extraClientNames.map((name, index) => {
  const id = index + initialDemoClients.length + 1;
  const assignedFolios = index % 2 === 0 ? 3000 : 1000;
  const usedFolios = Math.round(
    (assignedFolios * demoUsagePercentages[index]) / 100,
  );
  const initials = name
    .split(/[\s,]+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toLocaleUpperCase("es-MX") ?? "")
    .join("");

  return {
    id,
    initials,
    name,
    rfc: `AAA010101A${String.fromCharCode(65 + index)}${String.fromCharCode(75 + index)}`,
    contact: `Contacto de prueba ${id}`,
    email: `contacto${id}@example.test`,
    phone: `+52 55 5555 ${String(id).padStart(4, "0")}`,
    taxRegime: index % 2 === 0 ? "601 · General de Ley" : "626 · Régimen Simplificado",
    plan: demoPlans[index % demoPlans.length],
    status: demoStatuses[index % demoStatuses.length],
    usedFolios,
    assignedFolios,
    registrationDate: `${String((id * 3) % 28 + 1).padStart(2, "0")} jun 2025`,
    lastStamped: index % 4 === 0 ? "Hace 12 min" : "Hace 2 horas",
    certificate: index % 6 === 0 ? "CSD por vencer" : "CSD vigente",
  };
});

const demoClients = [...initialDemoClients, ...extraDemoClients];

const tableHeaders = [
  "#",
  "Cliente / Razón social",
  "Contacto principal",
  "Régimen fiscal y plan",
  "Estado",
  "Folios / Cupo asignado",
  "Registro / Último timbrado",
  "Acciones",
] as const;

/**
 * Genera la lista de páginas a mostrar con elipsis.
 * Ej: 1 ... 4 5 [6] 7 8 ... 20
 */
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

export default function AdminClientsCatalogPage() {
  const router = useRouter();
  const openAdminSidebar = useOpenAdminSidebar();
  const [clients, setClients] = useState(demoClients);
  const [search, setSearch] = useState("");
  const [planFilter, setPlanFilter] = useState("");
  const [statusFilter, setStatusFilter] = useState("");
  const [activeFilter, setActiveFilter] = useState<
    "all" | "active" | "inactive" | "critical"
  >("all");
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [pageSize, setPageSize] = useState(10);
  const [dialog, setDialog] = useState<
    { type: "deactivate"; client: DemoClient } | null
  >(null);
  const [deactivateReason, setDeactivateReason] = useState("");
  const [deactivateNotes, setDeactivateNotes] = useState("");
  const [deactivateConfirmed, setDeactivateConfirmed] = useState(false);

  // Bloquea el scroll del body mientras el modal esté abierto
  useEffect(() => {
    if (!dialog) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = original;
    };
  }, [dialog]);

  const filteredClients = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("es-MX");

    return clients.filter((client) => {
      const matchesSearch =
        query === "" ||
        [
          client.name,
          client.rfc,
          client.contact,
          client.email,
          String(client.id),
        ]
          .join(" ")
          .toLocaleLowerCase("es-MX")
          .includes(query);
      const matchesPlan = planFilter === "" || client.plan === planFilter;
      const matchesStatus = statusFilter === "" || client.status === statusFilter;
      const usage = client.usedFolios / client.assignedFolios;
      const matchesTab =
        activeFilter === "all" ||
        (activeFilter === "active" && client.status === "Activo") ||
        (activeFilter === "inactive" && client.status !== "Activo") ||
        (activeFilter === "critical" && usage >= 0.85);

      return matchesSearch && matchesPlan && matchesStatus && matchesTab;
    });
  }, [activeFilter, clients, planFilter, search, statusFilter]);

  const pageCount = Math.max(1, Math.ceil(filteredClients.length / pageSize));
  const visibleClients = filteredClients.slice(
    (currentPage - 1) * pageSize,
    currentPage * pageSize,
  );
  const visibleIds = visibleClients.map((client) => client.id);
  const allVisibleSelected =
    visibleIds.length > 0 && visibleIds.every((id) => selectedIds.includes(id));
  const filterTabs = [
    { label: "Todos", value: "all" as const, count: clients.length },
    {
      label: "Activos",
      value: "active" as const,
      count: clients.filter((client) => client.status === "Activo").length,
    },
    {
      label: "Inactivos / suspendidos",
      value: "inactive" as const,
      count: clients.filter((client) => client.status !== "Activo").length,
    },
    {
      label: "Cupo crítico",
      value: "critical" as const,
      count: clients.filter(
        (client) => client.usedFolios / client.assignedFolios >= 0.85,
      ).length,
    },
  ];

  const metrics = [
    {
      label: "Total de clientes",
      value: clients.length.toLocaleString("es-MX"),
      icon: Users,
      detail: "Clientes de muestra",
      tone: "text-blue-700",
      iconBackground: "bg-blue-50",
    },
    {
      label: "CFDI emitidos",
      value: clients
        .reduce((total, client) => total + client.usedFolios, 0)
        .toLocaleString("es-MX"),
      icon: FileCheck2,
      detail: "Folios de muestra",
      tone: "text-emerald-700",
      iconBackground: "bg-emerald-50",
    },
    {
      label: "Cupos críticos",
      value: clients
        .filter((client) => client.usedFolios / client.assignedFolios >= 0.85)
        .length.toLocaleString("es-MX"),
      icon: AlertTriangle,
      detail: "Consumo de muestra igual o superior al 85%",
      tone: "text-rose-700",
      iconBackground: "bg-rose-50",
    },
  ];

  const resetFilters = () => {
    setSearch("");
    setPlanFilter("");
    setStatusFilter("");
    setActiveFilter("all");
    setCurrentPage(1);
  };

  const toggleSelection = (id: number) => {
    setSelectedIds((selected) =>
      selected.includes(id)
        ? selected.filter((selectedId) => selectedId !== id)
        : [...selected, id],
    );
  };

  const toggleVisibleSelection = () => {
    setSelectedIds((selected) =>
      allVisibleSelected
        ? selected.filter((id) => !visibleIds.includes(id))
        : Array.from(new Set([...selected, ...visibleIds])),
    );
  };

  const exportClients = () => {
    const rows = [
      ["Cliente", "RFC", "Contacto", "Correo", "Plan", "Estado", "Folios usados", "Cupo asignado"],
      ...filteredClients.map((client) => [
        client.name,
        client.rfc,
        client.contact,
        client.email,
        client.plan,
        client.status,
        String(client.usedFolios),
        String(client.assignedFolios),
      ]),
    ];
    const csv = rows
      .map((row) => row.map((field) => `"${field.replaceAll('"', '""')}"`).join(","))
      .join("\r\n");
    const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "clientes-demo.csv";
    link.click();
    URL.revokeObjectURL(url);
  };

  const openDeactivateDialog = (client: DemoClient) => {
    setDeactivateReason("");
    setDeactivateNotes("");
    setDeactivateConfirmed(false);
    setDialog({ type: "deactivate", client });
  };

  const deactivateClient = (event?: FormEvent<HTMLFormElement>) => {
    event?.preventDefault();
    if (dialog?.type !== "deactivate") return;
    const { id } = dialog.client;

    setClients((current) =>
      current.map((client) =>
        client.id === id
          ? { ...client, status: "Inactivo" as DemoClientStatus }
          : client,
      ),
    );

    setSelectedIds((selected) => selected.filter((selectedId) => selectedId !== id));
    setDialog(null);
  };

  const pageNumbers = getPageNumbers(currentPage, pageCount);

  return (
    <div className="min-w-0">
      <Navbar
        onOpenSidebar={openAdminSidebar}
        isCollapsed={false}
        isAdminLayout
      />

      <main className="min-w-0 space-y-6 px-4 py-4 sm:px-6 lg:px-8">
        <header className="flex flex-col gap-5 lg:flex-row lg:items-end lg:justify-between">
          <div className="min-w-0">
            <nav
              aria-label="Ruta de navegación"
              className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500"
            ></nav>
            <div className="flex flex-wrap items-center gap-3">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                Catálogo de clientes
              </h1>
              <span className="rounded-full bg-blue-50 px-3 py-1 text-xs font-semibold text-blue-700">
                Vista administrativa
              </span>
            </div>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-slate-600">
              Consulta y administra las empresas emisoras, sus planes y el
              consumo de folios fiscales.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row">
            <button
              type="button"
              onClick={exportClients}
              className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-slate-200 bg-white px-4 py-2.5 text-sm font-semibold text-slate-700 transition hover:bg-slate-50"
            >
              <Download className="h-4 w-4" aria-hidden="true" />
              Exportar a Excel/CSV
            </button>
            <button
              type="button"
              onClick={() => router.push("/admin/clients/create")}
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-blue-700 px-4 py-2.5 text-sm font-semibold text-white transition hover:bg-blue-800"
            >
              <Plus className="h-4 w-4" aria-hidden="true" />
              Registrar cliente
            </button>
          </div>
        </header>

        <section
          aria-label="Datos de demostración"
          className="flex items-start gap-3 rounded-xl border border-amber-200 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <AlertTriangle className="mt-0.5 h-5 w-5 shrink-0" aria-hidden="true" />
          <div>
            <h2 className="font-semibold">Vista previa con datos de prueba</h2>
            <p className="mt-1 leading-5 text-amber-800">
              Los clientes y cifras son ficticios y solo sirven para revisar el
              diseño. Los cambios hechos en esta vista son locales, no se envían
              a la API y se pierden al recargar la página.
            </p>
          </div>
        </section>

        <section
          aria-label="Indicadores de clientes"
          className="grid gap-4 md:grid-cols-3"
        >
          {metrics.map(({ label, value, icon: Icon, detail, tone, iconBackground }) => (
            <article
              key={label}
              className="flex items-center justify-between gap-4 rounded-xl border border-slate-200 bg-white p-5 shadow-sm"
            >
              <div>
                <h2 className="text-xs font-semibold uppercase tracking-wider text-slate-500">
                  {label}
                </h2>
                <p className="mt-2 text-3xl font-bold tracking-tight text-slate-900">
                  {value}
                </p>
                <p className="mt-1 text-xs text-slate-500">{detail}</p>
              </div>
              <span className={`flex h-11 w-11 shrink-0 items-center justify-center rounded-xl ${iconBackground} ${tone}`}>
                <Icon className="h-5 w-5" aria-hidden="true" />
              </span>
            </article>
          ))}
        </section>

        <section
          aria-label="Filtros de clientes"
          className="space-y-3 rounded-xl border border-slate-100 bg-white p-3 shadow-sm sm:p-4"
        >
          {/* Búsqueda + Plan + Estado en un mismo renglón */}
          <div className="flex flex-col gap-2 sm:flex-row sm:items-center">
            <label className="relative block flex-1 min-w-0">
              <span className="sr-only">Buscar clientes</span>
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
                placeholder="Buscar por razón social, RFC, correo o ID..."
                className="h-10 w-full rounded-lg bg-[#eff4ff] pl-10 pr-4 border-2 border-slate-200 text-sm text-slate-700 outline-none transition focus:bg-white focus:border-blue-500 placeholder:text-slate-500 hover:bg-slate-50"
              />
            </label>

            <label className="relative w-40 sm:w-44 shrink-0">
              <span className="sr-only">Filtrar por plan</span>
              <select
                value={planFilter}
                onChange={(event) => {
                  setPlanFilter(event.target.value);
                  setCurrentPage(1);
                }}
                className="h-10 w-full appearance-none rounded-lg bg-[#eff4ff] px-3 pr-9 text-xs text-slate-700 transition focus:bg-white focus:border-blue-500 border-2 border-slate-200 outline-none hover:bg-slate-50"
              >
                <option value="">Plan: todos</option>
                {demoPlans.map((plan) => (
                  <option key={plan} value={plan}>{plan}</option>
                ))}
              </select>
              <ChevronDown
                className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                aria-hidden="true"
              />
            </label>

            <label className="relative w-40 sm:w-44 shrink-0">
              <span className="sr-only">Filtrar por estado</span>
              <select
                value={statusFilter}
                onChange={(event) => {
                  setStatusFilter(event.target.value);
                  setCurrentPage(1);
                }}
                className="h-10 w-full appearance-none rounded-lg bg-[#eff4ff] px-3 pr-9 text-xs text-slate-700 transition focus:bg-white focus:border-blue-500 border-2 border-slate-200 outline-none hover:bg-slate-50"
              >
                <option value="">Estado: todos</option>
                <option value="Activo">Activo</option>
                <option value="Suspendido">Suspendido</option>
                <option value="Inactivo">Inactivo</option>
              </select>
              <Filter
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
            {filterTabs.map(({ label, value, count }) => {
              const isSelected = activeFilter === value;
              const isCritical = value === "critical";

              return (
                <button
                  key={value}
                  type="button"
                  aria-pressed={isSelected}
                  onClick={() => {
                    setActiveFilter(value);
                    setCurrentPage(1);
                  }}
                  className={
                    isCritical
                      ? isSelected
                        ? "inline-flex items-center gap-1.5 rounded-lg border border-rose-700 bg-rose-500 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:border-rose-700 hover:bg-red-500"
                        : "inline-flex items-center gap-1.5 rounded-lg border border-rose-300 bg-rose-50 px-3 py-1.5 text-xs font-semibold text-rose-700 transition hover:border-rose-500 hover:bg-red-100"
                      : isSelected
                        ? "inline-flex items-center gap-1.5 rounded-lg border border-blue-800 bg-blue-700 px-3 py-1.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800"
                        : "inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-100 px-3 py-1.5 text-xs font-semibold text-slate-600 transition hover:border-slate-300 hover:bg-slate-50"
                  }
                >
                  {isCritical && (
                    <AlertTriangle
                      className={`h-3.5 w-3.5 ${
                        isSelected ? "text-white" : "text-rose-500"
                      }`}
                      aria-hidden="true"
                    />
                  )}
                  <span>{label}</span>
                  <span
                    className={
                      isCritical
                        ? isSelected
                          ? "rounded-full bg-rose-700 px-1.5 py-0.5 text-[10px] font-bold text-white"
                          : "rounded-full bg-rose-100 px-1.5 py-0.5 text-[10px] font-bold text-rose-700"
                        : isSelected
                          ? "rounded-full bg-blue-900 px-1.5 py-0.5 text-[10px] font-bold text-white"
                          : "rounded-full bg-slate-100 px-1.5 py-0.5 text-[10px] font-bold text-slate-600"
                    }
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </div>
          {selectedIds.length > 0 && (
            <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg bg-blue-50 px-3 py-2 text-sm text-blue-900">
              <span>{selectedIds.length} cliente(s) seleccionado(s)</span>
              <button
                type="button"
                onClick={() => setSelectedIds([])}
                className="font-semibold text-blue-700 hover:underline"
              >
                Limpiar selección
              </button>
            </div>
          )}
        </section>

        <section
          aria-label="Listado de clientes"
          className="overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm"
        >
          <div className="overflow-x-auto">
            <table className="w-full min-w-[1050px] border-collapse text-left">
              <thead>
                <tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                  {tableHeaders.map((header, index) => (
                    <th
                      key={header}
                      scope="col"
                      className={`whitespace-nowrap px-4 py-3.5 ${
                        index === 0 ? "bg-blue-50 text-center text-blue-700" : ""
                      }`}
                    >
                      {header}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {visibleClients.map((client, index) => {
                  const usage = Math.round(
                    (client.usedFolios / client.assignedFolios) * 100,
                  );
                  const isCritical = usage >= 85;
                  const isSuspended = client.status === "Suspendido";
                  const isInactive = client.status === "Inactivo";
                  const rowNumber = (currentPage - 1) * pageSize + index + 1;

                  return (
                    <tr key={client.id} className="transition-colors hover:bg-slate-50/70">
                      <td className="bg-blue-50/70 px-4 py-4 text-center text-blue-800">
                        <span className="inline-flex min-w-7 justify-center rounded-md bg-blue-100 px-2 py-1 text-xs font-semibold tabular-nums">
                          {rowNumber}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex min-w-64 items-center gap-3">
                          <div className="min-w-0">
                            <p className="truncate font-semibold text-slate-900 text-sm">
                              {client.name}
                            </p>
                            <p className="mt-1 text-xs text-slate-500">
                              RFC: {client.rfc}
                              <span className="px-1.5 text-slate-300">·</span>
                              <span
                                className={
                                  client.certificate === "CSD vigente"
                                    ? "text-emerald-700"
                                    : "text-amber-700"
                                }
                              >
                                {client.certificate}
                              </span>
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-4 py-4">
                        <p className="whitespace-nowrap font-medium text-slate-800">
                          {client.contact}
                        </p>
                        <p className="mt-1 text-xs text-slate-500">{client.email}</p>
                        <p className="mt-1 text-xs text-slate-500">{client.phone}</p>
                      </td>
                      <td className="px-4 py-4">
                        <p className="whitespace-nowrap rounded bg-slate-100 px-2 py-1 text-xs text-slate-700">
                          {client.taxRegime}
                        </p>
                        <span className="mt-1.5 inline-flex rounded-full bg-blue-50 px-2.5 py-1 text-xs font-semibold text-blue-800">
                          {client.plan}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <span
                          className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full px-2.5 py-1 text-xs font-semibold ${
                            isSuspended
                              ? "bg-amber-50 text-amber-800"
                              : isInactive
                                ? "bg-slate-100 text-slate-700"
                                : "bg-emerald-50 text-emerald-800"
                          }`}
                        >
                          <span
                            className={`h-1.5 w-1.5 rounded-full ${
                              isSuspended
                                ? "bg-amber-500"
                                : isInactive
                                  ? "bg-slate-500"
                                  : "bg-emerald-500"
                            }`}
                          />
                          {client.status}
                        </span>
                      </td>
                      <td className="px-4 py-4">
                        <div className="w-40">
                          <div className="mb-1 flex items-center justify-between gap-2 text-xs">
                            <span
                              className={`font-semibold ${
                                isCritical ? "text-rose-700" : "text-slate-800"
                              }`}
                            >
                              {client.usedFolios.toLocaleString("es-MX")} /{" "}
                              {client.assignedFolios.toLocaleString("es-MX")}
                            </span>
                            <span
                              className={
                                isCritical ? "font-semibold text-rose-700" : "text-slate-500"
                              }
                            >
                              {usage}%
                            </span>
                          </div>
                          <div
                            className="h-2 overflow-hidden rounded-full bg-slate-100"
                            role="progressbar"
                            aria-label={`Consumo de folios de ${client.name}`}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-valuenow={usage}
                          >
                            <div
                              className={`h-full rounded-full ${
                                isCritical ? "bg-rose-500" : "bg-blue-600"
                              }`}
                              style={{ width: `${usage}%` }}
                            />
                          </div>
                          <p
                            className={`mt-1 whitespace-nowrap text-[11px] ${
                              isCritical ? "font-semibold text-rose-700" : "text-slate-500"
                            }`}
                          >
                            {(client.assignedFolios - client.usedFolios).toLocaleString("es-MX")}{" "}
                            folios disponibles
                          </p>
                        </div>
                      </td>
                      <td className="px-4 py-4 text-center">
                        <p className="whitespace-nowrap text-slate-700">
                          {client.registrationDate}
                        </p>
                        <p className="mt-1 whitespace-nowrap text-xs text-slate-500">
                          {client.lastStamped}
                        </p>
                      </td>
                      <td className="px-4 py-4">
                        <div className="flex items-center justify-end gap-2">
                          <button
                            type="button"
                            aria-label={`Editar ${client.name}`}
                            title={`Editar ${client.name}`}
                            onClick={() => router.push("/admin/clients/edit")}
                            className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700 transition hover:bg-blue-700 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-blue-700 focus-visible:ring-offset-2"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            aria-label={`Desactivar ${client.name}`}
                            title={
                              client.status === "Inactivo"
                                ? `${client.name} ya está inactivo`
                                : `Desactivar ${client.name}`
                            }
                            onClick={() => openDeactivateDialog(client)}
                            disabled={client.status === "Inactivo"}
                            className="flex h-9 w-9 items-center justify-center rounded-lg bg-amber-50 text-amber-700 transition hover:bg-amber-600 hover:text-white focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-amber-600 focus-visible:ring-offset-2 disabled:cursor-not-allowed disabled:opacity-40"
                          >
                            <UserX className="h-4 w-4" aria-hidden="true" />
                          </button>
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
                  {filteredClients.length === 0 ? 0 : (currentPage - 1) * pageSize + 1}–
                  {Math.min(currentPage * pageSize, filteredClients.length)}
                </span>{" "}
                de{" "}
                <span className="font-semibold text-slate-700">
                  {filteredClients.length}
                </span>{" "}
                clientes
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
                  className="rounded-lg border-2 border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-700 focus:outline-none focus:border-blue-500 hover:bg-slate-50"
                >
                  <option value={10}>10</option>
                  <option value={25}>25</option>
                  <option value={50}>50</option>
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

        <p className="flex items-start gap-2 text-xs leading-5 text-slate-500">
          <ShieldCheck className="mt-0.5 h-4 w-4 shrink-0 text-blue-700" aria-hidden="true" />
          La vista global de clientes debe respetar permisos administrativos y
          aislamiento de datos en el servidor.
        </p>
      </main>

      {dialog && (
        <div className="fixed inset-0 z-[100] overflow-y-auto overscroll-contain bg-slate-950/60 backdrop-blur-sm">
          <div className="flex min-h-full items-start justify-center p-3 sm:items-center sm:p-6">
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="client-dialog-title"
              className="w-full max-w-lg overflow-hidden rounded-xl bg-white shadow-xl"
            >
              {dialog.type === "deactivate" && (
                <>
                  {/* Banner de cumplimiento */}
                  <div className="flex items-center justify-between gap-2 bg-rose-50 px-4 py-2 text-rose-800">
                    <div className="flex items-center gap-1.5">
                      <Gavel className="h-3.5 w-3.5 text-rose-700" aria-hidden="true" />
                      <span className="text-[10px] font-bold uppercase tracking-wider text-rose-700">
                        Retención fiscal · Art. 67 LGS / SAT
                      </span>
                    </div>
                    <span className="hidden font-mono text-[9px] uppercase text-rose-700/80 sm:inline">
                      ID: DEL-2024-0982
                    </span>
                  </div>

                  <div className="p-4 sm:p-5">
                    {/* Encabezado */}
                    <div className="mb-4 flex items-start justify-between gap-3">
                      <div className="flex items-start gap-2.5">
                        <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-rose-100 text-rose-700">
                          <Archive className="h-5 w-5" aria-hidden="true" />
                        </span>
                        <div>
                          <h2 id="client-dialog-title" className="text-base font-bold tracking-tight text-slate-900">
                            ¿Dar de baja a este cliente?
                          </h2>
                          <div className="mt-0.5 flex flex-wrap items-center gap-1.5">
                            <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[9px] font-semibold uppercase text-slate-600">
                              Baja lógica
                            </span>
                            <span className="text-[10px] text-slate-500">• No destructivo</span>
                          </div>
                        </div>
                      </div>
                      <button
                        type="button"
                        aria-label="Cerrar ventana"
                        onClick={() => setDialog(null)}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                      >
                        <X className="h-4 w-4" aria-hidden="true" />
                      </button>
                    </div>

                    <p className="mb-3 text-xs leading-5 text-slate-600">
                      La empresa será <strong>desactivada del sistema</strong> pero sus
                      comprobantes fiscales históricos y registros contables
                      permanecerán intactos por exigencia tributaria (SAT).
                    </p>

                    {/* Tarjeta del cliente */}
                    <div className="mb-3 rounded-lg bg-slate-50 p-3">
                      <div className="mb-2 flex items-start justify-between gap-2">
                        <div className="min-w-0">
                          <span className="block text-[9px] font-semibold uppercase tracking-wider text-slate-500">
                            Contribuyente seleccionado
                          </span>
                          <h3 className="truncate text-xs font-semibold text-slate-900">
                            {dialog.client.name}
                          </h3>
                        </div>
                        <span className="shrink-0 rounded bg-white px-1.5 py-0.5 font-mono text-[10px] font-semibold text-slate-600 shadow-sm">
                          {dialog.client.rfc}
                        </span>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div className="flex items-center gap-2 rounded-md bg-white p-2 shadow-sm">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-slate-100 text-slate-600">
                            <FileCheck2 className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-[9px] font-semibold uppercase text-slate-500">
                              Cupo disponible
                            </div>
                            <div
                              className={`truncate text-xs font-semibold ${
                                dialog.client.assignedFolios - dialog.client.usedFolios <=
                                dialog.client.assignedFolios * 0.15
                                  ? "text-rose-700"
                                  : "text-slate-900"
                              }`}
                            >
                              {(dialog.client.assignedFolios - dialog.client.usedFolios).toLocaleString("es-MX")}{" "}
                              folios
                            </div>
                          </div>
                        </div>
                        <div className="flex items-center gap-2 rounded-md bg-white p-2 shadow-sm">
                          <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-emerald-50 text-emerald-700">
                            <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                          </span>
                          <div className="min-w-0">
                            <div className="text-[9px] font-semibold uppercase text-slate-500">
                              Comprobantes
                            </div>
                            <div className="truncate text-xs font-semibold text-slate-900">
                              {dialog.client.usedFolios.toLocaleString("es-MX")}
                            </div>
                          </div>
                        </div>
                      </div>
                    </div>

                    {/* Efectos de la operación */}
                    <div className="mb-3">
                      <div className="mb-1.5 text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                        Efectos de la operación
                      </div>
                      <ul className="space-y-1.5">
                        <li className="flex items-start gap-2 rounded-md bg-slate-50 p-2">
                          <Ban className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" aria-hidden="true" />
                          <p className="text-[11px] leading-4 text-slate-700">
                            <strong className="font-semibold text-slate-900">Bloqueo de emisión:</strong>{" "}
                            no podrá timbrar nuevas facturas ni notas de crédito.
                          </p>
                        </li>
                        <li className="flex items-start gap-2 rounded-md bg-slate-50 p-2">
                          <UserX className="mt-0.5 h-3.5 w-3.5 shrink-0 text-rose-600" aria-hidden="true" />
                          <p className="text-[11px] leading-4 text-slate-700">
                            <strong className="font-semibold text-slate-900">Suspensión de accesos:</strong>{" "}
                            usuarios y credenciales API pierden acceso.
                          </p>
                        </li>
                        <li className="flex items-start gap-2 rounded-md bg-slate-50 p-2">
                          <Lock className="mt-0.5 h-3.5 w-3.5 shrink-0 text-emerald-600" aria-hidden="true" />
                          <p className="text-[11px] leading-4 text-slate-700">
                            <strong className="font-semibold text-slate-900">Custodia inalterable:</strong>{" "}
                            los {dialog.client.usedFolios.toLocaleString("es-MX")} comprobantes se
                            conservan.
                          </p>
                        </li>
                      </ul>
                    </div>

                    {/* Formulario de motivo */}
                    <form onSubmit={deactivateClient} className="space-y-3">
                      <div>
                        <label
                          htmlFor="deactivate-reason"
                          className="mb-2 ml-2 block text-[11px] font-semibold text-slate-700"
                        >
                          Motivo de la desactivación <span className="text-rose-600">*</span>
                        </label>
                        <div className="relative">
                          <select
                            id="deactivate-reason"
                            required
                            value={deactivateReason}
                            onChange={(event) => setDeactivateReason(event.target.value)}
                            className="h-9 w-full appearance-none rounded-lg border-2 border-slate-200 bg-white px-2.5 pr-10 text-xs text-slate-700 shadow-sm outline-none focus:border-blue-500 hover:bg-slate-50"
                          >
                            <option value="" disabled>
                              Seleccione la causa...
                            </option>
                            <option value="contrato">Término de contrato comercial</option>
                            <option value="mora">Falta de pago / Mora prolongada</option>
                            <option value="expresa">Solicitud expresa del contribuyente</option>
                            <option value="liquidacion">Fusión o liquidación de la empresa</option>
                            <option value="otro">Otro motivo justificado</option>
                          </select>
                          <ChevronDown
                            className="pointer-events-none absolute right-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400"
                            aria-hidden="true"
                          />
                        </div>
                      </div>

                      <div>
                        <label
                          htmlFor="deactivate-notes"
                          className="mb-2 ml-2 block text-[11px] font-semibold text-slate-700"
                        >
                          Notas <span className="text-rose-600">*</span>
                        </label>
                        <textarea
                          id="deactivate-notes"
                          required
                          rows={2}
                          value={deactivateNotes}
                          onChange={(event) => setDeactivateNotes(event.target.value)}
                          placeholder="Motivo específico para el registro de auditoría..."
                          className="w-full rounded-lg border-2 border-slate-200 bg-white px-2.5 py-2 text-xs text-slate-700 shadow-sm outline-none placeholder:text-slate-400 focus:border-blue-500 hover:bg-slate-50"
                        />
                      </div>

                      <label className="flex cursor-pointer items-start gap-2 rounded-lg bg-slate-50 p-2.5 transition hover:bg-slate-100">
                        <input
                          type="checkbox"
                          required
                          checked={deactivateConfirmed}
                          onChange={(event) => setDeactivateConfirmed(event.target.checked)}
                          className="mt-0.5 h-3.5 w-3.5 shrink-0 rounded accent-rose-600"
                        />
                        <span className="text-[11px] leading-4 text-slate-700">
                          Entiendo que es una <strong>desactivación lógica</strong> reversible y
                          que el historial de folios y comprobantes se conserva.
                        </span>
                      </label>

                      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
                        <button
                          type="button"
                          onClick={() => setDialog(null)}
                          className="w-full rounded-lg border-2 border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-100 sm:w-auto"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={!deactivateReason || !deactivateNotes.trim() || !deactivateConfirmed}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-blue-700 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-600 active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-50 sm:w-auto"
                        >
                          <UserX className="h-3.5 w-3.5" aria-hidden="true" />
                          Confirmar baja lógica
                        </button>
                      </div>
                    </form>
                  </div>
                </>
              )}
            </section>
          </div>
        </div>
      )}
    </div>
  );
}