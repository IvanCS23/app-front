"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { X } from "lucide-react";
import AppLayout from "@/app/components/layout/AppLayout";
import BackLink from "@/app/components/ui/BackLink";
import {
  getLibraryResource,
  getLibraryResources,
  splitParagraphs,
} from "@/src/services/library.services";
import type { LibraryResource } from "@/src/types/library";

/** Seis tarjetas por página: dos filas de la cuadrícula de tres. */
const PER_PAGE = 6;
const LOCKED_DESCRIPTION = "Contenido Premium: contrata un plan para consultarlo.";

/** Detalle abierto: el contenido llega al abrirlo (la lista sólo trae el resumen). */
type Selected = {
  resource: LibraryResource;
  paragraphs: string[] | null;
  error: string | null;
};

function describe(resource: LibraryResource): string {
  return resource.locked ? LOCKED_DESCRIPTION : (resource.summary ?? "");
}

export default function ResourcesPage() {
  const [resources, setResources] = useState<LibraryResource[] | null>(null);
  const [page, setPage] = useState(1);
  const [lastPage, setLastPage] = useState(1);
  const [listError, setListError] = useState<string | null>(null);
  const [selected, setSelected] = useState<Selected | null>(null);
  const selectedResource = selected?.resource ?? null;
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const triggerRef = useRef<HTMLButtonElement>(null);

  useEffect(() => {
    let active = true;
    getLibraryResources(page, PER_PAGE)
      .then((result) => {
        if (!active) return;
        setResources(result.data);
        setLastPage(result.meta.last_page);
      })
      .catch((reason: unknown) => {
        if (active) setListError(reason instanceof Error ? reason.message : "No fue posible cargar los recursos.");
      });

    return () => {
      active = false;
    };
  }, [page]);

  const setSelectedResource = (resource: LibraryResource | null) => {
    if (!resource) {
      setSelected(null);
      return;
    }

    setSelected({ resource, paragraphs: null, error: null });
    if (resource.locked) return;

    getLibraryResource(resource.id)
      .then((detail) => {
        setSelected((current) =>
          current?.resource.id === resource.id
            ? { ...current, paragraphs: splitParagraphs(detail.content ?? "") }
            : current,
        );
      })
      .catch((reason: unknown) => {
        const message = reason instanceof Error ? reason.message : "No fue posible abrir el recurso.";
        setSelected((current) =>
          current?.resource.id === resource.id ? { ...current, error: message } : current,
        );
      });
  };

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
            {resources?.map((resource) => (
              <button
                type="button"
                key={resource.id}
                aria-label={`Abrir recurso: ${resource.name}`}
                aria-haspopup="dialog"
                onClick={(event) => {
                  triggerRef.current = event.currentTarget;
                  setSelectedResource(resource);
                }}
                className="border-2 border-slate-300 bg-white cursor-pointer rounded-2xl p-4 text-left transition-all duration-200 hover:-translate-y-0.5 hover:shadow-md hover:border-blue-500"
              >
                <h2 className="mb-1 text-lg font-bold text-[#0F172A]">
                  {resource.name}
                </h2>
                <p className="text-sm leading-relaxed text-[#64748B]">
                  {describe(resource)}
                </p>
              </button>
            ))}
          </section>

          {listError && (
            <p role="alert" className="mt-4 text-center text-sm text-rose-600">
              {listError}
            </p>
          )}
          {resources?.length === 0 && (
            <p className="mt-4 text-center text-sm text-[#64748B]">
              Aún no hay recursos publicados.
            </p>
          )}

          {lastPage > 1 && (
            <footer className="mt-4 flex justify-center">
              <button
                type="button"
                onClick={() => setPage((current) => (current < lastPage ? current + 1 : 1))}
                className="app-button-primary px-8"
              >
                {page < lastPage ? "Sig. Pág." : "Primera pág."}
              </button>
            </footer>
          )}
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
                    {selectedResource.name}
                  </h2>
                  <p className="mt-1 text-sm text-[#64748B]">
                    {describe(selectedResource)}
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
                {selectedResource.locked ? (
                  <p>
                    Este recurso es parte del contenido Premium. Contrata un
                    plan para consultarlo.{" "}
                    <Link
                      href="/pages/subscriptions"
                      className="font-semibold text-[#2563EB] hover:underline"
                    >
                      Ver planes
                    </Link>
                  </p>
                ) : selected?.error ? (
                  <p role="alert" className="text-rose-600">
                    {selected.error}
                  </p>
                ) : selected?.paragraphs === null ? (
                  <p>Cargando…</p>
                ) : (
                  // Texto plano: nunca HTML.
                  selected?.paragraphs?.map((paragraph, index) => (
                    <p key={index} className="whitespace-pre-wrap">
                      {paragraph}
                    </p>
                  ))
                )}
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