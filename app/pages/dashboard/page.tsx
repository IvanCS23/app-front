"use client";

import React from "react";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  Lightbulb,
  Package,
  ReceiptText,
  Store,
} from "lucide-react";
import AppLayout from "@/app/components/layout/AppLayout";
import ScreenBadge from "@/app/components/ui/ScreenBadge";
import { navState } from "@/src/data/screenStatus";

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
      className={`group relative flex min-h-28 flex-col justify-between rounded-xl border border-[#DCE9FF] bg-white p-4 text-left shadow-sm transition-all duration-200 sm:min-h-36 sm:p-5 md:min-h-40 ${
        unavailable
          ? "cursor-not-allowed opacity-60"
          : "hover:-translate-y-0.5 hover:border-[#B4C5FF] hover:shadow-md"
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
        <h2 className="text-sm font-semibold tracking-[-0.01em] text-[#0B1C30] sm:mb-1 sm:text-base">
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
  return (
    <AppLayout>
      <main
        className="-m-6 -mt-4 min-h-[calc(100vh-70px)] w-[calc(100%+3rem)] px-4 py-5 sm:px-6 lg:h-[calc(100vh-86px)] lg:overflow-hidden lg:px-8 lg:py-6"
        style={{
          backgroundColor: "#F8F9FF",
          backgroundImage:
            "linear-gradient(rgba(0,74,198,0.035) 1px, transparent 1px), linear-gradient(90deg, rgba(0,74,198,0.035) 1px, transparent 1px)",
          backgroundSize: "32px 32px",
        }}
      >
        <div className="mx-auto flex h-full w-full max-w-4xl flex-col items-center justify-start">
          <div className="mb-5 flex w-full flex-col items-center text-center">
            <span className="mb-2 rounded-full bg-[#DBE1FF] px-3 py-1 text-[11px] font-semibold uppercase tracking-[0.05em] text-[#004AC6]">
              FacNova · Portal de Cliente
            </span>
            <h1 className="text-2xl font-bold tracking-[-0.015em] text-[#0B1C30] md:text-[26px] md:leading-8">
              Centro de Operaciones
            </h1>
            <p className="mt-1 max-w-lg text-[13px] text-[#434655]">
              Selecciona una opción para gestionar tu información fiscal, catálogo y comprobantes.
            </p>
          </div>

          <div className="mx-auto grid w-full max-w-4xl grid-cols-1 gap-3 sm:grid-cols-2 md:gap-4">
            <OperationCard
              icon={<Lightbulb className="h-6 w-6" fill="currentColor" />}
              title="Tips"
              description="Consulta la configuración disponible y encuentra guías rápidas para optimizar tu facturación diaria."
              href="/pages/settings"
            />
            <OperationCard
              icon={<Store className="h-6 w-6" />}
              title="Registrar negocio"
              description="Configura los datos fiscales, razón social, RFC y logotipo de tu empresa."
              href="/pages/settings/fiscal"
            />
            <OperationCard
              icon={<Package className="h-6 w-6" />}
              title="Productos"
              description="Administra tu catálogo de productos y servicios, precios y claves fiscales."
              href="/pages/catalogs/products"
            />
            <OperationCard
              icon={<ReceiptText className="h-6 w-6" />}
              title="Facturas"
              description="Emite, consulta, descarga en PDF/XML y gestiona tus comprobantes fiscales."
              href="/pages/invoices/consult"
            />
          </div>
        </div>
      </main>
    </AppLayout>
  );
}
