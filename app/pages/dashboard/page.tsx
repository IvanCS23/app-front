"use client";

import React, { useEffect, useState, useSyncExternalStore } from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  BookOpen,
  Lightbulb,
  Package,
  PlayingCardsFan,
  ReceiptText,
  Store,
  X,
} from "lucide-react";
import AppLayout from "@/app/components/layout/AppLayout";
import ScreenBadge from "@/app/components/ui/ScreenBadge";
import { useAuth } from "@/src/hooks/useAuth";
import { getToken } from "@/src/services/auth.services";
import {
  dismissDashboardTip,
  isDashboardTipDismissed,
  subscribeToDashboardTipDismissal,
} from "@/src/data/dashboardTip";
import { navState } from "@/src/data/screenStatus";
import { getDailyTip } from "@/src/services/library.services";
import { getCompanyFiscal } from "@/src/services/company.services";
import type { LibraryTip } from "@/src/types/library";

type OperationCardProps = {
  icon: React.ReactNode;
  title: string;
  description: string;
  href: string;
};

function OperationCard({
  icon,
  title,
  description,
  href,
}: OperationCardProps) {
  const router = useRouter();
  const state = navState(href);

  if (state === "hidden") return null;

  const unavailable = state === "unavailable";

  return (
    <button
      type="button"
      onClick={unavailable ? undefined : () => router.push(href)}
      disabled={unavailable}
      className={`group relative flex min-h-36 flex-col justify-between rounded-xl border-2 border-[#DCE9FF] bg-white p-4 text-left shadow-sm transition-all duration-200 md:min-h-32 ${
        unavailable
          ? "cursor-not-allowed opacity-60"
          : "hover:-translate-y-0.5 hover:border-[#0ea5e9] hover:shadow-md"
      }`}
    >
      
      <div className="flex w-full items-start justify-between">
        <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-[#EFF4FF] text-[#004AC6] transition-colors duration-200 group-hover:bg-[#2563EB] group-hover:text-white">
          {icon}
        </div>
        <div className="flex items-center gap-2">
          <ScreenBadge state={state} />
          <ArrowRight
            className="h-5 w-5 text-[#737686] transition-all duration-200 group-hover:translate-x-1 group-hover:text-[#2563EB]"
            aria-hidden="true"
          />
        </div>
      </div>

      <div>
        <h2 className="mb-1 text-base font-semibold tracking-[-0.01em] text-[#0B1C30]">
          {title}
        </h2>
        <p className="hidden text-[13px] leading-5 text-[#434655] sm:block">
          {description}
        </p>
      </div>
    </button>
  );
}

export default function DashboardFacturaPro() {
  const { user, loading } = useAuth();
  const isTipDismissed = useSyncExternalStore(
    subscribeToDashboardTipDismissal,
    isDashboardTipDismissed,
    () => true,
  );
  const canShowTip = !loading && Boolean(user) && Boolean(getToken()) && !isTipDismissed;
  const canLoadCompany = !loading && Boolean(user) && Boolean(getToken());
  // FAC-26: el tip del día lo elige el backend; sin tips publicados (o si
  // falla la carga) no se muestra el aviso.
  const [dailyTip, setDailyTip] = useState<LibraryTip | null>(null);
  const [registeredLegalName, setRegisteredLegalName] = useState<string | null>(null);

  useEffect(() => {
    if (!canShowTip) return;

    let active = true;
    getDailyTip()
      .then((tip) => {
        if (active) setDailyTip(tip);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [canShowTip]);

  useEffect(() => {
    if (!canLoadCompany) return;

    let active = true;
    getCompanyFiscal()
      .then((fiscal) => {
        if (!active) return;
        const legalName = fiscal.legal_name?.trim() || fiscal.organization?.legal_name?.trim() || null;
        setRegisteredLegalName(legalName);
      })
      .catch(() => undefined);

    return () => {
      active = false;
    };
  }, [canLoadCompany]);

  const isTipOpen = canShowTip && dailyTip !== null;

  return (
    <AppLayout>
      <main
        className="-m-6 min-h-[calc(100vh-70px)] px-5 py-6 sm:px-8"
        style={{
          backgroundColor: "#F8F9FF",
          backgroundImage:
            "linear-gradient(rgba(0,74,198,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(0,74,198,0.035) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      >
        <div className="mx-auto flex w-full max-w-4xl flex-col items-center justify-start pt-4 sm:pt-6 lg:pt-2">
          <div className="mb-3 flex w-full flex-col items-center text-center">
            <span className="mb-2 rounded-full bg-[#DBE1FF] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#004AC6]">
              FacNova · Portal de Cliente
            </span>
            <h1 className="text-2xl font-bold tracking-[-0.015em] text-[#0B1C30] md:text-[26px] md:leading-8">
              Centro de Operaciones
            </h1>
            <p className="mt-2 max-w-lg text-[13px] text-[#434655]">
              Selecciona una opción para gestionar tu información fiscal, catálogo y comprobantes.
            </p>
          </div>

          <div className="mt-2 mx-auto grid w-full max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4 lg:grid-cols-3">
            <OperationCard
              icon={<Lightbulb className="h-6 w-6" fill="currentColor" />}
              title="Tips"
              description="Consulta la configuración disponible y encuentra guías rápidas para optimizar tu facturación diaria."
              href="/pages/tips"
            />
            <OperationCard
              icon={<BookOpen className="h-6 w-6" />}
              title="Recursos"
              description="Explora guías, manuales y material de apoyo para resolver tus dudas fiscales."
              href="/pages/resources"
            />
            <OperationCard
              icon={<ReceiptText className="h-6 w-6" />}
              title="Facturas"
              description="Emite, consulta, descarga en PDF/XML y gestiona tus comprobantes fiscales."
              href="/pages/sales"
            />
            <OperationCard
              icon={<Store className="h-6 w-6" />}
              title="Registrar negocio"
              description={
                registeredLegalName ??
                "Configura los datos fiscales, razón social, RFC y logotipo de tu empresa."
              }
              href="/pages/settings/fiscal"
            />
            <OperationCard
              icon={<Package className="h-6 w-6" />}
              title="Productos"
              description="Administra tu catálogo de productos y servicios, precios y claves fiscales."
              href="/pages/catalogs/products"
            />
            <OperationCard
              icon={<PlayingCardsFan className="h-6 w-6" />}
              title="Suscripciones"
              description="Gestiona tus planes, periodos de facturación y métodos de pago recurrentes."
              href="/pages/subscriptions"
            />
          </div>
        </div>
      </main>
      {isTipOpen && (
        <aside
          role="status"
          aria-label="Tip del día"
          className="fixed bottom-4 right-4 z-[70] w-[min(22rem,calc(100vw-2rem))] rounded-xl border border-blue-100 border-l-4 border-b-4 border-b-blue-500 border-l-blue-500 bg-slate-200 p-4 shadow-lg"
        >
          <div className="flex items-start gap-3">
            <Lightbulb className="mt-0.5 h-5 w-5 shrink-0 text-blue-600" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="text-xs font-semibold uppercase tracking-wider text-blue-700">
                Tip del día
              </p>
              {dailyTip?.title && (
                <p className="mt-1 text-sm font-semibold text-[#0F172A]">
                  {dailyTip.title}
                </p>
              )}
              <p className="mt-1 whitespace-pre-wrap text-sm leading-5 text-[#475569]">
                {dailyTip?.content}
              </p>
            </div>
            <button
              type="button"
              aria-label="Cerrar tip"
              onClick={dismissDashboardTip}
              className="shrink-0 rounded-lg p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </aside>
      )}
    </AppLayout>
  );
}