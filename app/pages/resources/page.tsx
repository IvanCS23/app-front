"use client";

import { useEffect, useRef, useState } from "react";
import { X } from "lucide-react";
import AppLayout from "@/app/components/layout/AppLayout";
import BackLink from "@/app/components/ui/BackLink";

type Resource = {
  title: string;
  description: string;
  content: string[];
};

const resources: Resource[] = [
  {
    title: "Guía CFDI 4.0",
    description:
      "Requisitos generales, campos obligatorios y cambios clave de la versión vigente.",
    content: [
      "Antes de emitir un comprobante, verifica que los datos del emisor y del receptor coincidan con su información fiscal vigente. Revisa especialmente RFC, nombre o razón social, código postal del domicilio fiscal, régimen fiscal y uso del CFDI.",
      "Comprueba los conceptos, claves de producto o servicio, unidades, impuestos, moneda y condiciones de pago. Contrasta los datos con los catálogos y reglas vigentes del SAT antes de timbrar.",
      "Al terminar, descarga y conserva el XML timbrado. El PDF facilita la lectura, pero no sustituye al archivo XML.",
    ],
  },
  {
    title: "Uso de CFDI",
    description:
      "Catálogo actualizado de claves según el régimen fiscal del receptor.",
    content: [
      "La clave de Uso de CFDI indica el propósito que el receptor dará al comprobante. Selecciona la que corresponda a la operación real y a la información fiscal del cliente; no la elijas únicamente por el nombre que parezca más cercano.",
      "Consulta el catálogo vigente del SAT y confirma la selección con el receptor o con el área contable cuando haya dudas. La clave de uso no sustituye la validación del resto de los datos fiscales.",
    ],
  },
  {
    title: "Régimen Fiscal",
    description:
      "Cómo identificar y validar correctamente el régimen del emisor y cliente.",
    content: [
      "Consulta la Constancia de Situación Fiscal vigente para identificar el régimen registrado para el emisor o receptor. Evita inferirlo solo por el nombre, giro o tipo de operación.",
      "Mantén los datos fiscales actualizados y vuelve a validarlos si el cliente informa cambios. Las obligaciones pueden depender de la situación particular de cada contribuyente; ante dudas, consulta fuentes oficiales o a un profesional contable.",
    ],
  },
  {
    title: "Complemento REP",
    description:
      "Emisión de recibos electrónicos de pago para facturas en parcialidades.",
    content: [
      "Cuando una factura se paga en parcialidades o después de su emisión, revisa si la operación requiere un complemento para recepción de pagos conforme a las reglas fiscales vigentes.",
      "Relaciona cada pago con el comprobante correspondiente y comprueba importes, fechas, moneda y saldos. Concilia los complementos con los pagos recibidos y conserva los XML asociados.",
    ],
  },
  {
    title: "Cancelación SAT",
    description:
      "Motivos de cancelación, plazos legales y aceptación del receptor.",
    content: [
      "Antes de solicitar la cancelación, confirma el folio y el motivo aplicable en el catálogo vigente del SAT. Si el comprobante se sustituirá, verifica el procedimiento de relación entre el comprobante original y el nuevo.",
      "Algunas cancelaciones pueden requerir aceptación del receptor y existen reglas y plazos aplicables según el caso. Da seguimiento al estado de la solicitud en los medios oficiales y conserva la evidencia del proceso.",
    ],
  },
  {
    title: "Respaldo XML",
    description:
      "Buenas prácticas para almacenar, validar y organizar tus comprobantes.",
    content: [
      "Conserva una copia del XML original y timbrado de cada comprobante. El PDF es una representación legible, pero no reemplaza el archivo XML para validar los datos fiscales.",
      "Organiza los respaldos por año, emisor, cliente o folio; limita el acceso a quienes lo necesitan y guarda una copia adicional en una ubicación segura. Comprueba periódicamente que los archivos se puedan recuperar y consultar.",
    ],
  },
];

export default function ResourcesPage() {
  const [selectedResource, setSelectedResource] = useState<Resource | null>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    if (!selectedResource) {
      triggerRef.current?.focus();
      return;
    }

    closeButtonRef.current?.focus();
    const previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") setSelectedResource(null);
    };

    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("keydown", handleKeyDown);
      document.body.style.overflow = previousOverflow;
    };
  }, [selectedResource]);

  return (
    <AppLayout>
      <div className="-m-6 min-h-[calc(100vh-70px)] bg-[#F8FAFC] px-5 py-10 sm:px-8 sm:py-8">
        <main className="mx-auto w-full max-w-5xl">
          <header className="mb-4">
            <div className="relative mb-2 flex items-center justify-center">
              <div className="absolute left-0">
                <BackLink href="/pages/dashboard" label="Regresar" />
              </div>
              <span className="inline-block rounded-full bg-blue-100/80 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700">
                Recursos para tu negocio
              </span>
            </div>
            <div className="text-center">
              <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] md:text-4xl">
                Recursos
              </h1>
              <p className="mx-auto mt-3 max-w-2xl text-sm leading-relaxed text-[#64748B] sm:text-base">
                Consulta guías prácticas para orientarte en tus procesos de
                facturación y el manejo de tus comprobantes fiscales.
              </p>
            </div>
          </header>

          <section
            aria-label="Biblioteca de recursos fiscales"
            className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3 lg:gap-6"
          >
            {resources.map((resource) => (
              <button
                type="button"
                key={resource.title}
                aria-label={`Abrir recurso: ${resource.title}`}
                aria-haspopup="dialog"
                onClick={(event) => {
                  triggerRef.current = event.currentTarget;
                  setSelectedResource(resource);
                }}
                className="border-2 border-slate-300 bg-white cursor-pointer rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-blue-500"
              >
                <h2 className="mb-1 text-lg font-bold text-[#0F172A]">
                  {resource.title}
                </h2>
                <p className="text-sm leading-relaxed text-[#64748B]">
                  {resource.description}
                </p>
              </button>
            ))}
          </section>

          <footer className="mt-4 flex justify-center">
            <button type="button" className="app-button-primary px-8">
              Sig. Pág.
            </button>
          </footer>
        </main>
      </div>

      {selectedResource && (
        <div className="fixed inset-0 z-[100] overflow-y-auto bg-slate-950/60 p-4 backdrop-blur-sm">
          <div className="flex min-h-full items-center justify-center">
            <button
              type="button"
              aria-label="Cerrar modal"
              onClick={() => setSelectedResource(null)}
              className="fixed inset-0 h-full w-full cursor-default"
            />
            <section
              role="dialog"
              aria-modal="true"
              aria-labelledby="resource-dialog-title"
              className="modal-card relative z-10 flex max-h-[calc(100vh-2rem)] w-full max-w-2xl flex-col overflow-hidden"
            >
              <header className="modal-header flex items-start justify-between gap-4 px-5 py-4 sm:px-7">
                <div>
                  <h2
                    id="resource-dialog-title"
                    className="text-lg font-bold text-[#0F172A]"
                  >
                    {selectedResource.title}
                  </h2>
                  <p className="mt-1 text-sm text-[#64748B]">
                    {selectedResource.description}
                  </p>
                </div>
                <button
                  ref={closeButtonRef}
                  type="button"
                  aria-label="Cerrar recurso"
                  onClick={() => setSelectedResource(null)}
                  className="shrink-0 rounded-lg p-2 text-slate-500 transition-colors hover:bg-slate-100 hover:text-slate-900"
                >
                  <X className="h-5 w-5" aria-hidden="true" />
                </button>
              </header>

              <div className="min-h-0 flex-1 space-y-4 overflow-y-auto px-5 py-5 text-sm leading-6 text-[#475569] sm:px-7">
                {selectedResource.content.map((paragraph) => (
                  <p key={paragraph}>{paragraph}</p>
                ))}
                <p className="border-t border-slate-100 pt-4 text-xs leading-5 text-[#64748B]">
                  Material informativo. Confirma los requisitos vigentes en las
                  fuentes oficiales del SAT.
                </p>
              </div>

              <footer className="modal-footer flex justify-end px-5 py-4 sm:px-7">
                <button
                  type="button"
                  onClick={() => setSelectedResource(null)}
                  className="app-button-secondary"
                >
                  Cerrar
                </button>
              </footer>
            </section>
          </div>
        </div>
      )}
    </AppLayout>
  );
}