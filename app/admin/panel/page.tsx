"use client";

import { useMemo, useState } from "react";
import { useOpenAdminSidebar } from "@/app/admin/AdminSidebarContext";
import Navbar from "@/app/components/layout/Navbar";
import {
  Activity,
  AlertTriangle,
  ArrowDownRight,
  ArrowRight,
  ArrowUpRight,
  BarChart3,
  CheckCircle2,
  CircleDollarSign,
  Clock3,
  Database,
  Download,
  FileCheck2,
  FilePlus2,
  Filter,
  ShieldCheck,
  Users,
  X,
  XCircle,
  Zap,
  UserRoundPlus,
  Receipt,
  type LucideIcon,
} from "lucide-react";

type CfdIStatus = "Timbrado" | "En proceso" | "Cancelado" | "No aceptado";

type CfdIActivity = {
  folio: string;
  company: string;
  rfc: string;
  amount: number;
  time: string;
  status: CfdIStatus;
};

const recentActivity: CfdIActivity[] = [
  {
    folio: "F001-0004921",
    company: "Comercial del Centro, S.A. de C.V.",
    rfc: "AAA010101AAA",
    amount: 14520,
    time: "14:32",
    status: "Timbrado",
  },
  {
    folio: "B003-0012094",
    company: "Logística del Pacífico, S.A. de C.V.",
    rfc: "BBB020202BBB",
    amount: 1340.5,
    time: "14:28",
    status: "Timbrado",
  },
  {
    folio: "F001-0004920",
    company: "Inversiones del Sur, S.A. de C.V.",
    rfc: "CCC030303CCC",
    amount: -2100,
    time: "14:15",
    status: "En proceso",
  },
  {
    folio: "F002-0008819",
    company: "Servicios Globales, S.A. de C.V.",
    rfc: "DDD040404DDD",
    amount: 58900,
    time: "14:02",
    status: "No aceptado",
  },
  {
    folio: "F001-0004919",
    company: "Tecnología Lambda, S.A. de C.V.",
    rfc: "EEE050505EEE",
    amount: 8740,
    time: "13:58",
    status: "Cancelado",
  },
];

const quotaClients = [
  { name: "Comercial del Centro", remaining: 4, plan: "Emprendedor" },
  { name: "Logística del Pacífico", remaining: 7, plan: "Negocio" },
  { name: "Inversiones del Sur", remaining: 9, plan: "Emprendedor" },
];

const quickActions: {
  label: string;
  detail: string;
  icon: LucideIcon;
}[] = [
  { label: "Alta de cliente", detail: "Registrar una empresa", icon: UserRoundPlus },
  { label: "Mis Facturas", detail: "Ver y gestionar mis facturas", icon: Receipt },
  { label: "Gestionar planes", detail: "Planes y suscripciones", icon: CircleDollarSign },
  { label: "Exportar reporte", detail: "Auditoría de actividad", icon: Download },
];

const moneyFormatter = new Intl.NumberFormat("es-MX", {
  style: "currency",
  currency: "MXN",
});

const statusClassNames: Record<CfdIStatus, string> = {
  Timbrado: "bg-emerald-50 text-emerald-700",
  "En proceso": "bg-amber-50 text-amber-700",
  Cancelado: "bg-slate-100 text-slate-600",
  "No aceptado": "bg-rose-50 text-rose-700",
};

function MetricCard({
  title,
  value,
  detail,
  badge,
  icon: Icon,
  tone,
}: {
  title: string;
  value: string;
  detail: string;
  badge: string;
  icon: LucideIcon;
  tone: "blue" | "green" | "amber" | "red";
}) {
  const toneStyles = {
    blue: {
      icon: "bg-blue-50 text-blue-700",
      badge: "bg-blue-50 text-blue-700",
      bar: "bg-blue-600",
      value: "text-slate-900",
      width: "w-[78%]",
    },
    green: {
      icon: "bg-emerald-50 text-emerald-700",
      badge: "bg-emerald-50 text-emerald-700",
      bar: "bg-emerald-500",
      value: "text-slate-900",
      width: "w-[88%]",
    },
    amber: {
      icon: "bg-amber-50 text-amber-700",
      badge: "bg-amber-50 text-amber-700",
      bar: "bg-amber-500",
      value: "text-slate-900",
      width: "w-[65%]",
    },
    red: {
      icon: "bg-rose-50 text-rose-700",
      badge: "bg-rose-50 text-rose-700",
      bar: "bg-rose-500",
      value: "text-rose-700",
      width: "w-[24%]",
    },
  }[tone];

  return (
    <article className="flex min-h-52 min-w-0 flex-col justify-between rounded-2xl border border-slate-200 bg-white p-5 shadow-sm transition-shadow hover:shadow-md">
      <div className="flex items-start justify-between gap-3">
        <div className={`flex h-11 w-11 items-center justify-center rounded-xl ${toneStyles.icon}`}>
          <Icon className="h-5 w-5" aria-hidden="true" />
        </div>
        <span className={`inline-flex items-center gap-1 rounded-full px-2.5 py-1 text-xs font-semibold ${toneStyles.badge}`}>
          {tone === "red" ? (
            <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
          ) : (
            <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
          )}
          {badge}
        </span>
      </div>
      <div className="mt-5">
        <p className="text-sm font-medium text-slate-500">{title}</p>
        <p className={`mt-1 text-2xl font-bold tracking-tight ${toneStyles.value}`}>
          {value}
        </p>
        <p className="mt-1 text-xs text-slate-500">{detail}</p>
      </div>
      <div className="mt-4 h-1.5 overflow-hidden rounded-full bg-slate-100">
        <div className={`h-full rounded-full ${toneStyles.bar} ${toneStyles.width}`} />
      </div>
    </article>
  );
}

export default function AdminPanelPage() {
  const [isQuotaAlertVisible, setIsQuotaAlertVisible] = useState(true);
  const [search, setSearch] = useState("");
  const openAdminSidebar = useOpenAdminSidebar();

  const filteredActivity = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("es-MX");
    if (!query) return recentActivity;

    return recentActivity.filter((item) =>
      [item.folio, item.company, item.rfc, item.status]
        .join(" ")
        .toLocaleLowerCase("es-MX")
        .includes(query),
    );
  }, [search]);

  const goToQuotaClients = () => {
    document.getElementById("quota-clients")?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  };

  return (
    <div className="min-w-0">
      <Navbar
        onOpenSidebar={openAdminSidebar}
        isCollapsed={false}
        isAdminLayout
        searchValue={search}
        onSearchChange={setSearch}
      />

        <main className="min-w-0 space-y-6 px-4 py-6 sm:px-6 lg:px-8">
          <div className="flex flex-wrap items-center gap-2 rounded-lg border border-amber-200 bg-amber-50 px-4 py-3 text-sm text-amber-900">
            <AlertTriangle className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span className="font-semibold">Vista previa con datos de ejemplo.</span>
            <span className="text-amber-800">
              Las métricas se conectarán a la API administrativa cuando esté disponible.
            </span>
          </div>

          {isQuotaAlertVisible && (
            <section
              aria-label="Alerta de consumo de planes"
              className="flex flex-col gap-4 rounded-xl border border-blue-100 bg-blue-50/80 p-4 shadow-sm sm:flex-row sm:items-center sm:justify-between"
            >
              <div className="flex items-start gap-3">
                <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm">
                  <AlertTriangle className="h-5 w-5" />
                </div>
                <div>
                  <div className="flex flex-wrap items-center gap-2">
                    <h2 className="text-sm font-semibold text-slate-900">
                      Alerta de consumo de planes
                    </h2>
                    <span className="rounded-full bg-rose-100 px-2 py-0.5 text-[11px] font-bold uppercase tracking-wide text-rose-700">
                      Atención
                    </span>
                  </div>
                  <p className="mt-1 text-sm text-slate-600">
                    3 clientes de ejemplo tienen menos de 10 CFDI disponibles en su plan.
                  </p>
                </div>
              </div>
              <div className="flex items-center gap-2 self-end sm:self-auto">
                <button
                  type="button"
                  onClick={goToQuotaClients}
                  className="rounded-lg bg-white px-3 py-2 text-sm font-semibold text-blue-700 shadow-sm transition hover:bg-blue-100"
                >
                  Ver cuentas afectadas
                </button>
                <button
                  type="button"
                  aria-label="Cerrar alerta de consumo"
                  onClick={() => setIsQuotaAlertVisible(false)}
                  className="flex h-9 w-9 items-center justify-center rounded-lg text-slate-500 transition hover:bg-blue-100 hover:text-slate-800"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </section>
          )}

          <section className="flex min-w-0 flex-col justify-between gap-4 md:flex-row md:items-end">
            <div className="min-w-0">
              <div className="flex flex-wrap items-center gap-2">
                <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
                  Panel principal
                </h1>
                <span className="hidden text-xl text-slate-300 sm:inline">/</span>
                <p className="text-sm text-slate-500">
                  Resumen administrativo de la plataforma
                </p>
              </div>
              <p className="mt-2 text-xs font-semibold uppercase tracking-wider text-slate-400">
                Facturación electrónica · CFDI · SAT · PAC
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <span className="flex items-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm font-medium text-slate-600 shadow-sm">
                <Filter className="h-4 w-4 text-slate-400" />
                Últimos 30 días
              </span>
              <button
                type="button"
                disabled
                title="Disponible cuando se conecte la API administrativa"
                className="inline-flex cursor-not-allowed items-center gap-2 rounded-lg bg-blue-700 px-3 py-2 text-sm font-semibold text-white opacity-60 shadow-sm"
              >
                <FilePlus2 className="h-4 w-4" />
                <span className="hidden sm:inline">Nueva emisión</span>
              </button>
            </div>
          </section>

          <section
            aria-label="Acciones rápidas"
            className="grid grid-cols-4 gap-3 md:hidden"
          >
            {quickActions.map(({ label, icon: Icon }) => (
              <button
                key={label}
                type="button"
                disabled
                title={`${label}: próximamente`}
                aria-label={`${label}: próximamente`}
                className="flex aspect-square cursor-not-allowed items-center justify-center rounded-xl border border-slate-200 bg-white shadow-sm opacity-70"
              >
                <span className="flex h-11 w-11 items-center justify-center rounded-xl bg-blue-50 text-blue-700">
                  <Icon className="h-5 w-5" aria-hidden="true" />
                </span>
              </button>
            ))}
          </section>

          <section
            aria-label="Indicadores administrativos"
            className="grid min-w-0 grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4"
          >
            <MetricCard
              title="Ingresos facturados"
              value={moneyFormatter.format(482950)}
              detail="Comparativo de ejemplo: mes anterior"
              badge="+18.4%"
              icon={CircleDollarSign}
              tone="blue"
            />
            <MetricCard
              title="Clientes activos"
              value="142"
              detail="Empresas con actividad en el periodo"
              badge="+8 nuevos"
              icon={Users}
              tone="green"
            />
            <MetricCard
              title="CFDI emitidos"
              value="3,840"
              detail="22 no completaron el timbrado"
              badge="99.4% timbrados"
              icon={FileCheck2}
              tone="green"
            />
            <MetricCard
              title="Clientes con cupo crítico"
              value="12 cuentas"
              detail="Menos del 15% de CFDI disponibles"
              badge="Revisar"
              icon={Clock3}
              tone="red"
            />
          </section>

          <div className="grid min-w-0 grid-cols-1 gap-6 xl:grid-cols-12">
            <div className="flex min-w-0 flex-col gap-6 xl:col-span-8">
              <section className="min-w-0 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-start">
                  <div>
                    <h2 className="text-lg font-bold text-slate-900">
                      Tendencia de facturación
                    </h2>
                    <p className="mt-1 text-sm text-slate-500">
                      Volumen diario consolidado · datos de demostración
                    </p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3 text-xs font-medium text-slate-500">
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-blue-700" />
                      Facturado
                    </span>
                    <span className="flex items-center gap-1.5">
                      <span className="h-2.5 w-2.5 rounded-full bg-blue-100" />
                      Proyección
                    </span>
                    <span className="rounded-md bg-slate-100 px-2 py-1">Diario</span>
                  </div>
                </div>

                <div className="mt-6 h-52 w-full">
                  <svg
                    className="h-full w-full"
                    role="img"
                    aria-label="Gráfica de ejemplo de tendencia de facturación"
                    viewBox="0 0 700 180"
                    preserveAspectRatio="none"
                  >
                    <defs>
                      <linearGradient id="billing-area-gradient" x1="0" x2="0" y1="0" y2="1">
                        <stop offset="0%" stopColor="#2563eb" stopOpacity="0.2" />
                        <stop offset="100%" stopColor="#2563eb" stopOpacity="0" />
                      </linearGradient>
                    </defs>
                    {[20, 70, 120, 170].map((y) => (
                      <line
                        key={y}
                        x1="0"
                        x2="700"
                        y1={y}
                        y2={y}
                        stroke="#e2e8f0"
                        strokeDasharray={y === 170 ? undefined : "4"}
                      />
                    ))}
                    <path
                      d="M0,130 C80,120 140,110 220,95 C300,80 380,105 460,70 C540,40 620,60 700,45 L700,170 L0,170 Z"
                      fill="#eff6ff"
                    />
                    <path
                      d="M0,150 C90,140 130,80 210,95 C280,110 330,40 420,55 C500,70 580,25 700,30 L700,170 L0,170 Z"
                      fill="url(#billing-area-gradient)"
                    />
                    <path
                      d="M0,150 C90,140 130,80 210,95 C280,110 330,40 420,55 C500,70 580,25 700,30"
                      fill="none"
                      stroke="#1d4ed8"
                      strokeLinecap="round"
                      strokeWidth="3"
                    />
                    <circle cx="420" cy="55" r="5" fill="#1d4ed8" stroke="white" strokeWidth="2" />
                    <circle cx="700" cy="30" r="5" fill="#1d4ed8" stroke="white" strokeWidth="2" />
                  </svg>
                </div>
                <div className="mt-2 flex justify-between text-[11px] font-medium text-slate-400">
                  <span>Día 1</span>
                  <span>Día 5</span>
                  <span>Día 10</span>
                  <span>Día 15</span>
                  <span>Día 20</span>
                  <span>Día 25</span>
                  <span>Hoy</span>
                </div>
              </section>

              <section className="min-w-0 overflow-hidden rounded-2xl border border-slate-200 bg-white shadow-sm">
                <div className="flex flex-col justify-between gap-3 p-5 sm:flex-row sm:items-center sm:px-6">
                  <div className="flex items-center gap-2">
                    <span className="relative flex h-2.5 w-2.5">
                      <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-emerald-400 opacity-50" />
                      <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-emerald-500" />
                    </span>
                    <div>
                      <h2 className="font-bold text-slate-900">
                        Actividad reciente de CFDI
                      </h2>
                      <p className="text-xs text-slate-500">
                        Registros de muestra; no son datos en tiempo real
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    disabled
                    title="El historial estará disponible al implementar esta sección"
                    className="inline-flex cursor-not-allowed items-center gap-1 self-start text-sm font-semibold text-blue-700 opacity-60 sm:self-auto"
                  >
                    Ver historial completo
                    <ArrowRight className="h-4 w-4" />
                  </button>
                </div>
                <div className="overflow-x-auto">
                  <table className="w-full min-w-[760px] text-left">
                    <thead>
                      <tr className="bg-slate-50 text-[11px] font-semibold uppercase tracking-wider text-slate-500">
                        <th className="px-5 py-3 sm:px-6">Serie / folio</th>
                        <th className="px-5 py-3">Empresa emisora</th>
                        <th className="px-5 py-3">RFC</th>
                        <th className="px-5 py-3">Monto</th>
                        <th className="px-5 py-3">Hora</th>
                        <th className="px-5 py-3 sm:pr-6">Estado</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {filteredActivity.map((item) => (
                        <tr key={item.folio} className="transition-colors hover:bg-slate-50/80">
                          <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold text-slate-800 sm:px-6">
                            {item.folio}
                          </td>
                          <td className="max-w-56 px-5 py-3.5">
                            <span className="block truncate text-sm font-semibold text-slate-800">
                              {item.company}
                            </span>
                            <span className="text-xs text-slate-500">CFDI de ejemplo</span>
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-500">
                            {item.rfc}
                          </td>
                          <td className={`whitespace-nowrap px-5 py-3.5 font-mono text-xs font-semibold ${item.amount < 0 ? "text-rose-700" : "text-slate-800"}`}>
                            {moneyFormatter.format(item.amount)}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 font-mono text-xs text-slate-500">
                            {item.time}
                          </td>
                          <td className="whitespace-nowrap px-5 py-3.5 sm:pr-6">
                            <span className={`inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-semibold ${statusClassNames[item.status]}`}>
                              {item.status === "Timbrado" ? (
                                <CheckCircle2 className="h-3.5 w-3.5" />
                              ) : item.status === "No aceptado" ? (
                                <XCircle className="h-3.5 w-3.5" />
                              ) : item.status === "En proceso" ? (
                                <Clock3 className="h-3.5 w-3.5" />
                              ) : (
                                <ArrowDownRight className="h-3.5 w-3.5" />
                              )}
                              {item.status}
                            </span>
                          </td>
                        </tr>
                      ))}
                      {filteredActivity.length === 0 && (
                        <tr>
                          <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                            No se encontraron CFDI con esa búsqueda.
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </section>
            </div>

            <aside className="flex min-w-0 flex-col gap-6 xl:col-span-4">
              <section className="hidden rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6 md:block">
                <div className="flex items-center justify-between">
                  <h2 className="font-bold text-slate-900">Acciones rápidas</h2>
                  <Zap className="h-5 w-5 text-slate-400" />
                </div>
                <p className="mt-1 text-xs text-slate-500">
                  Se habilitarán al conectar las funciones administrativas.
                </p>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  {quickActions.map(({ label, detail, icon: Icon }) => (
                    <button
                      key={label}
                      type="button"
                      disabled
                      title="Próximamente"
                      className="flex min-h-28 cursor-not-allowed flex-col items-center justify-center gap-2 rounded-xl border border-slate-100 bg-slate-50 p-3 text-center opacity-70"
                    >
                      <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-white text-blue-700 shadow-sm">
                        <Icon className="h-5 w-5" />
                      </span>
                      <span className="text-xs font-semibold text-slate-800">{label}</span>
                      <span className="text-[10px] text-slate-500">{detail}</span>
                    </button>
                  ))}
                </div>
              </section>

              <section
                id="quota-clients"
                className="scroll-mt-24 rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6"
              >
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-slate-900">Cupos por agotarse</h2>
                    <p className="mt-1 text-xs text-slate-500">
                      Clientes de ejemplo con menos de 10 CFDI
                    </p>
                  </div>
                  <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" />
                </div>
                <ul className="mt-4 divide-y divide-slate-100">
                  {quotaClients.map((client) => (
                    <li key={client.name} className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0">
                      <div className="min-w-0">
                        <p className="truncate text-sm font-semibold text-slate-800">{client.name}</p>
                        <p className="mt-0.5 text-xs text-slate-500">Plan {client.plan}</p>
                      </div>
                      <span className="shrink-0 rounded-full bg-amber-50 px-2.5 py-1 text-xs font-semibold text-amber-800">
                        {client.remaining} CFDI
                      </span>
                    </li>
                  ))}
                </ul>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between">
                  <div>
                    <h2 className="font-bold text-slate-900">Integraciones</h2>
                    <p className="mt-1 text-xs text-slate-500">Estado de ejemplo</p>
                  </div>
                  <ShieldCheck className="h-5 w-5 text-emerald-600" />
                </div>
                <div className="mt-4 space-y-3">
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                        <FileCheck2 className="h-4 w-4 text-blue-700" />
                        Servicio de timbrado PAC
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        Operativo
                      </span>
                    </div>
                    <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                      <span>Latencia promedio</span>
                      <span className="font-mono font-semibold text-emerald-700">142 ms</span>
                    </div>
                  </div>
                  <div className="rounded-xl bg-slate-50 p-3">
                    <div className="flex items-center justify-between gap-2">
                      <span className="flex items-center gap-2 text-sm font-semibold text-slate-800">
                        <ShieldCheck className="h-4 w-4 text-blue-700" />
                        Servicio SAT
                      </span>
                      <span className="rounded-full bg-emerald-50 px-2 py-0.5 text-[10px] font-bold text-emerald-700">
                        Sincronizado
                      </span>
                    </div>
                    <p className="mt-2 text-xs text-slate-500">
                      No se muestran certificados ni claves privadas en este panel.
                    </p>
                  </div>
                </div>
              </section>

              <section className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm sm:p-6">
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h2 className="font-bold text-slate-900">Almacenamiento fiscal</h2>
                    <p className="mt-1 text-xs text-slate-500">Uso de ejemplo · XML y PDF</p>
                  </div>
                  <Database className="h-5 w-5 text-blue-700" />
                </div>
                <div className="mt-4 flex items-center justify-between text-sm">
                  <span className="text-slate-500">Espacio utilizado</span>
                  <span className="font-mono font-semibold text-slate-800">148.6 / 500 GB</span>
                </div>
                <div className="mt-3 h-2 overflow-hidden rounded-full bg-slate-100">
                  <div className="h-full w-[29.7%] rounded-full bg-blue-700" />
                </div>
                <div className="mt-3 flex items-center justify-between text-xs text-slate-500">
                  <span className="flex items-center gap-1.5">
                    <Activity className="h-3.5 w-3.5" />
                    1.2M comprobantes (demo)
                  </span>
                  <button
                    type="button"
                    disabled
                    title="Próximamente"
                    className="cursor-not-allowed font-semibold text-blue-700 opacity-60"
                  >
                    Gestionar respaldos
                  </button>
                </div>
              </section>

              <div className="flex items-start gap-2 rounded-xl border border-slate-200 bg-white p-4 text-xs leading-relaxed text-slate-500">
                <BarChart3 className="mt-0.5 h-4 w-4 shrink-0 text-slate-400" />
                Los gráficos, conteos y estados de esta vista son ilustrativos hasta conectar los servicios administrativos.
              </div>
            </aside>
          </div>
        </main>
    </div>
  );
}