"use client";

import { useEffect, useState } from "react";
import AppLayout from "@/app/components/layout/AppLayout";
import BackLink from "@/app/components/ui/BackLink";
import { getLibraryTips } from "@/src/services/library.services";
import type { LibraryTip } from "@/src/types/library";

/** Tips al entrar; «Más tips» pide el máximo que da la API (10). */
const FIRST_LIMIT = 4;
const MORE_LIMIT = 10;

export default function TipsPage() {
  const [tips, setTips] = useState<LibraryTip[] | null>(null);
  const [limit, setLimit] = useState(FIRST_LIMIT);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    getLibraryTips(limit)
      .then((result) => {
        if (active) setTips(result);
      })
      .catch((reason: unknown) => {
        if (active) setError(reason instanceof Error ? reason.message : "No fue posible cargar los tips.");
      });

    return () => {
      active = false;
    };
  }, [limit]);

  // Si la API devolvió menos de los pedidos, ya no hay más.
  const canLoadMore = tips !== null && limit < MORE_LIMIT && tips.length >= limit;

  return (
    <AppLayout>
      <div className="-m-6 min-h-[calc(100vh-70px)] bg-[#F8FAFC] px-5 py-10 sm:px-8 sm:py-8">
        <main className="mx-auto flex w-full max-w-5xl flex-col justify-center">
          <div className="relative mb-3 flex w-full items-center">
            <BackLink href="/pages/dashboard" label="Regresar" />
            <span className="absolute left-1/2 inline-block -translate-x-1/2 whitespace-nowrap rounded-full bg-blue-100/80 px-3.5 py-1 text-xs font-semibold uppercase tracking-wider text-blue-700">
              Consejos para tu negocio
            </span>
          </div>
          <header className="mx-auto mb-8 max-w-2xl text-center sm:mb-4">
            <h1 className="text-3xl font-bold tracking-tight text-[#0F172A] sm:text-4xl">
              Tips
            </h1>
            <p className="text-sm leading-relaxed text-[#64748B] sm:text-base">
              Recomendaciones prácticas para mantener tu facturación y
              contabilidad al día.
            </p>
          </header>

          <section
            aria-label="Lista de consejos fiscales"
            className="grid grid-cols-1 gap-2 md:grid-cols-2 md:gap-5"
          >
            {tips?.map((tip, index) => (
              <article
                key={tip.id}
                className="app-card flex items-start gap-5 p-5 transition-shadow duration-200 hover:shadow-md sm:gap-6 sm:p-7"
              >
                <h2 className="shrink-0 pt-0.5 text-sm font-bold text-[#2563EB] sm:text-base">
                  Tip {index + 1}
                </h2>
                <p className="text-sm leading-6 text-[#475569] sm:text-base sm:leading-relaxed">
                  {tip.content}
                </p>
              </article>
            ))}
          </section>

          {error && (
            <p role="alert" className="text-center text-sm text-rose-600">
              {error}
            </p>
          )}
          {tips?.length === 0 && (
            <p className="text-center text-sm text-[#64748B]">
              Aún no hay tips publicados.
            </p>
          )}

          {canLoadMore && (
            <div className="mt-9 flex justify-center sm:mt-4">
              <button
                type="button"
                onClick={() => setLimit(MORE_LIMIT)}
                className="app-button-primary px-8"
              >
                Más tips
              </button>
            </div>
          )}
        </main>
      </div>
    </AppLayout>
  );
}