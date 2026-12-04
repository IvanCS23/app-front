"use client";

import { useEffect, useRef, useState } from "react";
import type { LucideIcon } from "lucide-react";
import { createPortal } from "react-dom";
import { useOpenAdminSidebar } from "@/app/admin/AdminSidebarContext";
import Navbar from "@/app/components/layout/Navbar";
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  Building2,
  CalendarDays,
  CheckCircle2,
  ChevronDown,
  CircleAlert,
  CreditCard,
  FileText,
  History,
  Landmark,
  Lock,
  Mail,
  MapPin,
  Phone,
  Printer,
  Receipt,
  RefreshCw,
  Save,
  ShieldCheck,
  TrendingUp,
  User,
  UserRoundX,
  X,
} from "lucide-react";

const iconInputClass =
  "h-10 w-full rounded-lg border-2 border-slate-200 bg-white pl-9 pr-3 text-xs text-slate-700 outline-none transition focus:border-blue-500 hover:bg-slate-50";
const labelClass = "mb-1.5 block text-xs font-semibold text-slate-700";
const helperClass = "mt-1 block text-[10px] leading-4 text-slate-500";
const cardClass =
  "overflow-hidden rounded-xl border border-slate-200 bg-white shadow-sm";
const sectionHeaderClass =
  "flex items-center gap-3 border-b border-slate-100 bg-slate-50/60 px-5 py-4";

export default function AdminClientEditPage() {
  const openAdminSidebar = useOpenAdminSidebar();
  const [activeTab, setActiveTab] = useState("fiscal");
  const [active, setActive] = useState(true);
  const [saving, setSaving] = useState(false);
  const [saved, setSaved] = useState(false);
  const [toast, setToast] = useState<string | null>(null);
  const timers = useRef<Array<ReturnType<typeof setTimeout>>>([]);

  useEffect(() => {
    const activeTimers = timers.current;
    return () => activeTimers.forEach((timer) => clearTimeout(timer));
  }, []);

  const handleSave = () => {
    if (saving) return;
    setSaving(true);
    setSaved(false);
    const timer = setTimeout(() => {
      setSaving(false);
      setSaved(true);
      setToast("Los cambios del cliente se guardaron correctamente.");
      timers.current.push(
        setTimeout(() => setSaved(false), 2500),
        setTimeout(() => setToast(null), 5000),
      );
    }, 800);
    timers.current.push(timer);
  };

  type Tab = {
  id: string;
  label: string;
  icon: LucideIcon;
  badge?: string | number;
  alert?: boolean;
};

const tabs: Tab[] = [
  { id: "fiscal", label: "1. Datos Fiscales y Generales", icon: BadgeCheck },
  { id: "auditoria", label: "2. Historial de Auditoria / Logs", icon: History },
];

  return (
    <div className="min-w-0">
      <Navbar onOpenSidebar={openAdminSidebar} isCollapsed={false} isAdminLayout />

      <main className="min-w-0 space-y-5 px-4 py-3 pb-28 sm:px-6 lg:px-8">
        <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
          <div className="min-w-0 space-y-2">
            <nav aria-label="Ruta de navegacion" className="flex flex-wrap items-center gap-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              <a href="/admin/clients/catalog" className="inline-flex items-center gap-1.5 transition hover:text-blue-700">
                <FileText className="h-3.5 w-3.5" aria-hidden="true" />
                Catalogo de Clientes
              </a>
              <span aria-hidden="true" className="text-slate-300">/</span>
              <span>Editar Cliente</span>
              <span aria-hidden="true" className="text-slate-300">/</span>
              <span className="rounded bg-blue-50 px-2 py-0.5 font-mono text-[10px] text-blue-700">CLI-00892</span>
            </nav>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl">
              Editar Informacion del Cliente
            </h1>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <a href="/admin/clients/catalog" className="inline-flex items-center justify-center gap-2 rounded-lg border-2 border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50">
              <ArrowLeft className="h-4 w-4" aria-hidden="true" />
              Volver al catalogo
            </a>
            <button type="button" onClick={() => window.print()} className="inline-flex items-center justify-center gap-2 rounded-lg bg-slate-100 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-200">
              <Printer className="h-4 w-4" aria-hidden="true" />
              Imprimir ficha
            </button>
          </div>
        </div>

        <section className="rounded-xl border border-slate-200 bg-white p-5 shadow-sm">
          <div className="flex flex-col gap-5 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex min-w-0 flex-col gap-4 sm:flex-row sm:items-center">
              <div className="relative flex h-20 w-20 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-700 to-blue-600 text-2xl font-bold text-white shadow-md ring-4 ring-blue-50">
                SL
                <span className="absolute -bottom-1 -right-1 flex h-6 w-6 items-center justify-center rounded-full bg-emerald-600 text-white shadow-sm">
                  <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" />
                </span>
              </div>
              <div className="min-w-0 space-y-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold text-slate-900">Servicios Logisticos del Pacifico S.A.C.</h2>
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-emerald-50 px-2.5 py-1 text-[10px] font-semibold text-emerald-700">
                    <span className="h-2 w-2 rounded-full bg-emerald-600" />
                    Estado: Activo
                  </span>
                  <span className="rounded-full bg-blue-50 px-2.5 py-1 text-[10px] font-semibold text-blue-700">
                    Plan Empresarial Plus
                  </span>
                </div>
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1 text-xs text-slate-500">
                  <span><strong className="text-slate-600">RUC:</strong> <span className="font-mono font-semibold text-slate-800">20549281039</span></span>
                  <span><strong className="text-slate-600">ID Interno:</strong> <span className="font-mono font-semibold text-slate-800">CLI-2024-00892</span></span>
                  <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" aria-hidden="true" /> Registrado: 12 Feb 2023</span>
                  <span className="inline-flex items-center gap-1 text-emerald-700"><Lock className="h-3.5 w-3.5" aria-hidden="true" /> Firma Digital Vigente</span>
                </div>
              </div>
            </div>
            <div className="flex items-center gap-5 self-start rounded-xl bg-slate-50 px-4 py-3 lg:self-auto">
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Cumplimiento fiscal</span>
                <div className="mt-1 flex items-center gap-1"><span className="text-2xl font-bold text-emerald-700">100%</span><CheckCircle2 className="h-5 w-5 text-emerald-700" aria-hidden="true" /></div>
              </div>
              <div className="h-10 w-px bg-slate-200" />
              <div>
                <span className="block text-[10px] font-semibold uppercase tracking-wider text-slate-500">Tipo comprobante</span>
                <span className="mt-1 block text-xs font-semibold text-slate-900">Factura Electronica (01)</span>
              </div>
            </div>
          </div>
        </section>

        <div role="tablist" aria-label="Secciones del cliente" className="flex flex-wrap gap-2 border-b border-slate-200 pb-2">
          {tabs.map(({ id, label, icon: Icon, badge, alert }) => (
            <button key={id} type="button" role="tab" aria-selected={activeTab === id} onClick={() => setActiveTab(id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3 py-2.5 text-xs font-semibold transition ${
                activeTab === id ? "bg-blue-700 text-white shadow-sm" : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
              }`}>
              <Icon className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{label}</span>
              {badge && <span className={`rounded-full px-1.5 py-0.5 text-[10px] ${activeTab === id ? "bg-white/20 text-white" : "bg-slate-200 text-slate-600"}`}>{badge}</span>}
              {alert && <span className={`h-2 w-2 rounded-full ${activeTab === id ? "bg-white" : "bg-red-500"}`} />}
            </button>
          ))}
        </div>

        {activeTab === "fiscal" && (
          <div className="grid grid-cols-1 items-start gap-5 xl:grid-cols-12">
            <div className="flex flex-col gap-5 xl:col-span-8">
              <section className={cardClass}>
                <div className={sectionHeaderClass}>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><Landmark className="h-5 w-5" aria-hidden="true" /></span>
                  <div className="min-w-0">
                    <h3 className="text-sm font-semibold text-slate-900">Datos de Facturacion Fiscal</h3>
                    <p className="text-xs text-slate-500">Parametros tributarios sincronizados con la autoridad fiscal.</p>
                  </div>
                  <span className="ml-auto inline-flex shrink-0 items-center gap-1 rounded bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700"><RefreshCw className="h-3 w-3" aria-hidden="true" /> Sincronizado</span>
                </div>
                <div className="space-y-4 p-5">
                  <div>
                    <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                      <label htmlFor="razon-social" className={labelClass}>Razon Social / Denominacion Legal <span className="text-red-600">*</span></label>
                      <span className="inline-flex items-center gap-1 text-[10px] font-semibold text-blue-700"><FileText className="h-3.5 w-3.5" aria-hidden="true" /> Modificado recientemente</span>
                    </div>
                    <div className="relative">
                      <Building2 className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                      <input id="razon-social" name="razon_social" type="text" defaultValue="Servicios Logisticos del Pacifico S.A.C." className={iconInputClass} />
                    </div>
                    <p className={helperClass}>Debe coincidir con la constancia de situacion tributaria oficial.</p>
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <div className="mb-1.5 flex flex-wrap items-center justify-between gap-2">
                        <label htmlFor="doc-identidad" className={labelClass}>RUC / RFC Identificador <span className="text-red-600">*</span></label>
                        <span className="inline-flex items-center gap-1 text-[10px] text-slate-500"><Lock className="h-3 w-3" aria-hidden="true" /> Bloqueado</span>
                      </div>
                      <div className="relative">
                        <ShieldCheck className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                        <input id="doc-identidad" name="ruc" readOnly defaultValue="20549281039" className={`${iconInputClass} cursor-not-allowed bg-slate-100 font-mono font-semibold`} />
                        <button type="button" onClick={() => setToast("La solicitud de cambio de RFC/RUC requiere validacion de certificados.")} className="absolute right-2 top-1/2 -translate-y-1/2 text-[10px] font-semibold text-blue-700 underline hover:text-blue-800">Solicitar cambio</button>
                      </div>
                      <p className={helperClass}>Para cambiar el identificador se requiere revalidacion de certificados digitales.</p>
                    </div>
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <label htmlFor="regimen-fiscal" className={labelClass}>Regimen Fiscal <span className="text-red-600">*</span></label>
                        <span className="text-[10px] text-emerald-700">Activo 2024</span>
                      </div>
                      <div className="relative">
                        <Landmark className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                        <select id="regimen-fiscal" name="regimen_fiscal" defaultValue="601" className={`${iconInputClass} appearance-none pr-9`}>
                          <option value="601">601 - General de Ley Personas Morales</option>
                          <option value="603">603 - Personas Morales con Fines no Lucrativos</option>
                          <option value="612">612 - Personas Fisicas con Actividades Empresariales</option>
                          <option value="626">626 - Regimen Simplificado de Confianza (RESICO)</option>
                        </select>
                        <ChevronDown className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                      </div>
                      <p className={helperClass}>Determina los impuestos gravados y retenciones en cada comprobante.</p>
                    </div>
                  </div>
                  <div>
                    <label htmlFor="domicilio-fiscal" className={labelClass}>Domicilio Fiscal Completo</label>
                    <div className="relative">
                      <MapPin className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" />
                      <input id="domicilio-fiscal" name="domicilio_fiscal" defaultValue="Av. Elmer Faucett 2840, Callao, Lima - CP 07031" className={iconInputClass} />
                    </div>
                    <p className="mt-1.5 flex items-center gap-1.5 text-[10px] text-emerald-700"><CheckCircle2 className="h-3.5 w-3.5" aria-hidden="true" /> Codigo Postal 07031 verificado y asignado al nodo logistico Callao.</p>
                  </div>
                </div>
              </section>

              <section className={cardClass}>
                <div className={sectionHeaderClass}>
                  <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-indigo-50 text-indigo-700"><User className="h-5 w-5" aria-hidden="true" /></span>
                  <div>
                    <h3 className="text-sm font-semibold text-slate-900">Contacto Directo y Notificaciones</h3>
                    <p className="text-xs text-slate-500">Destinatarios automaticos de XML, PDF y CDR.</p>
                  </div>
                </div>
                <div className="space-y-4 p-5">
                  <div>
                    <label htmlFor="contacto-principal" className={labelClass}>Representante o Contacto Principal</label>
                    <div className="relative"><User className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" /><input id="contacto-principal" name="contacto_principal" defaultValue="Ing. Carlos Mendoza Paredes" className={iconInputClass} /></div>
                  </div>
                  <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                    <div>
                      <label htmlFor="email-facturacion" className={labelClass}>Correo Central de Facturacion</label>
                      <div className="relative"><Mail className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" /><input id="email-facturacion" name="email_facturacion" type="email" defaultValue="facturacion@logisticaspacifico.com" className={iconInputClass} /></div>
                      <p className={helperClass}>Envio automatico en cada emision.</p>
                    </div>
                    <div>
                      <label htmlFor="telefono" className={labelClass}>Telefono Directo de Cobranzas</label>
                      <div className="relative"><Phone className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" aria-hidden="true" /><input id="telefono" name="telefono" type="tel" defaultValue="+51 984 512 390" className={`${iconInputClass} font-mono`} /></div>
                      <p className={helperClass}>Canal para avisos urgentes via WhatsApp API.</p>
                    </div>
                  </div>
                </div>
              </section>
            </div>

            <aside className="flex flex-col gap-5 xl:col-span-4">
              <section className={`${cardClass} p-5`}>
                <div className="mb-3 flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2"><span className="flex h-8 w-8 items-center justify-center rounded-lg bg-red-50 text-red-700"><CircleAlert className="h-4 w-4" aria-hidden="true" /></span><h3 className="text-sm font-semibold text-slate-900">Timbrados</h3></div>
                  <span className="rounded-full bg-red-50 px-2 py-1 text-[10px] font-bold uppercase tracking-wide text-red-700">Critico 9%</span>
                </div>
                <p className="mb-4 text-xs leading-5 text-slate-500">El cliente esta cerca de agotar los timbrados contratados.</p>
                <div className="mb-4 space-y-2">
                  <div className="flex items-baseline justify-between gap-2"><span className="text-xl font-bold text-red-700">18 <span className="text-xs font-normal text-slate-500">/ 200 restantes</span></span><span className="text-[10px] font-semibold text-slate-500">182 usados</span></div>
                  <div className="h-3 w-full overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-red-600" style={{ width: "91%" }} /></div>
                </div>
                <button type="button" onClick={() => setToast("Se abriria el modulo para ajustar o recargar el cupo.")} className="inline-flex w-full items-center justify-center gap-2 rounded-lg bg-blue-700 px-3 py-2.5 text-xs font-semibold text-white shadow-sm transition hover:bg-blue-800"><CreditCard className="h-4 w-4" aria-hidden="true" /> Ajustar Plan / Recargar</button>
                <button type="button" onClick={() => setActiveTab("folios")} className="mt-2 w-full py-1 text-center text-xs font-semibold text-blue-700 transition hover:underline">Ver historico de recargas</button>
              </section>
              <section className={`${cardClass} p-5`}>
                <h3 className="mb-4 flex items-center gap-2 text-sm font-semibold text-slate-900"><TrendingUp className="h-5 w-5 text-blue-700" aria-hidden="true" /> Metricas Historicas</h3>
                <div className="space-y-3">
                  <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                    <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-blue-50 text-blue-700"><Receipt className="h-5 w-5" aria-hidden="true" /></span><div><span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">Facturas Timbradas</span><span className="text-lg font-bold text-slate-900">1,420</span></div></div>
                    <span className="inline-flex items-center gap-1 rounded bg-emerald-50 px-2 py-1 text-[10px] font-semibold text-emerald-700"><TrendingUp className="h-3.5 w-3.5" aria-hidden="true" /> +14%</span>
                  </div>
                  <div className="flex items-center justify-between rounded-lg bg-slate-50 p-3">
                    <div className="flex items-center gap-3"><span className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50 text-emerald-700"><CreditCard className="h-5 w-5" aria-hidden="true" /></span><div><span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">Volumen Facturado</span><span className="text-lg font-bold text-slate-900">$38,450.00</span></div></div>
                    <span className="text-[10px] font-medium text-slate-500">USD Anual</span>
                  </div>
                </div>
              </section>
              <section className={`${cardClass} flex items-start gap-3 p-4`}>
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-600"><ShieldCheck className="h-4 w-4" aria-hidden="true" /></span>
                <div className="min-w-0"><span className="block text-[10px] font-semibold uppercase tracking-wide text-slate-500">Ultima Modificacion</span><span className="mt-1 block truncate text-xs font-semibold text-slate-900">18 Nov 2026, 16:42 hrs</span><div className="mt-1 flex items-center gap-1 text-[10px] text-slate-500"><span>Operador:</span><span className="font-semibold text-blue-700">Ivan C. (Superadmin)</span></div><span className="mt-1 block text-[10px] text-slate-500">IP: 190.234.12.89 (Audit Hash: #a8f93)</span></div>
              </section>
            </aside>
          </div>
        )}

        {activeTab !== "fiscal" && (
          <section className={`${cardClass} p-8 text-center`}>
            <div className="mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-blue-50 text-blue-700"><FileText className="h-6 w-6" aria-hidden="true" /></div>
            <h3 className="mt-3 text-sm font-semibold text-slate-900">{tabs.find((tab) => tab.id === activeTab)?.label}</h3>
            <p className="mt-1 text-xs text-slate-500">Esta seccion es una vista de demostracion del diseño.</p>
          </section>
        )}

        <div className="sticky bottom-3 z-40 -mx-4 rounded-xl border border-slate-200 bg-white/95 px-4 py-3 shadow-[0_-4px_16px_rgba(0,0,0,0.08)] backdrop-blur-md sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <button type="button" onClick={() => setToast("Confirmacion: esta accion inhabilitaria las credenciales fiscales, conservando el historico.")} className="inline-flex items-center justify-center gap-2 self-start rounded-lg bg-red-50 px-3 py-2 text-xs font-semibold text-red-700 transition hover:bg-red-100">
              <UserRoundX className="h-4 w-4" aria-hidden="true" /> Dar de baja cliente
            </button>
            <div className="flex items-center justify-end gap-2">
              <button type="button" onClick={() => window.location.reload()} className="inline-flex flex-1 items-center justify-center gap-2 rounded-lg border-2 border-slate-200 bg-white px-4 py-2.5 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:flex-none">Restablecer cambios</button>
              <button type="button" disabled={saving} onClick={handleSave} className={`inline-flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white shadow-sm transition active:scale-[0.99] disabled:cursor-not-allowed disabled:opacity-60 sm:flex-none ${saved ? "bg-emerald-600 hover:bg-emerald-700" : "bg-blue-700 hover:bg-blue-800"}`}>
                {saving ? <RefreshCw className="h-4 w-4 animate-spin" aria-hidden="true" /> : saved ? <CheckCircle2 className="h-4 w-4" aria-hidden="true" /> : <Save className="h-4 w-4" aria-hidden="true" />}
                {saving ? "Guardando..." : saved ? "Guardado exitoso" : "Guardar cambios"}
              </button>
            </div>
          </div>
        </div>
      </main>

      {toast && typeof document !== "undefined" && createPortal(
        <div role="status" aria-live="polite" className="fixed bottom-24 right-4 z-[2147483647] w-[calc(100%-2rem)] max-w-sm sm:right-6">
          <div className="flex items-start gap-3 rounded-xl border border-emerald-200 bg-white p-4 shadow-2xl">
            {toast.startsWith("Confirmacion") ? <AlertTriangle className="h-5 w-5 shrink-0 text-amber-600" aria-hidden="true" /> : <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-700" aria-hidden="true" />}
            <p className="flex-1 text-xs leading-5 text-slate-700">{toast}</p>
            <button type="button" aria-label="Cerrar notificacion" onClick={() => setToast(null)} className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"><X className="h-3.5 w-3.5" aria-hidden="true" /></button>
          </div>
        </div>,
        document.body,
      )}
    </div>
  );
}
