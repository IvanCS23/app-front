"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  CheckCircle2,
  Eye,
  Lightbulb,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useOpenAdminSidebar } from "@/app/admin/AdminSidebarContext";
import Navbar from "@/app/components/layout/Navbar";
import BackLink from "@/app/components/ui/BackLink";
import {
  createPlatformTip,
  deletePlatformTip,
  ensureLibraryCategory,
  getPlatformTips,
  updatePlatformTip,
} from "@/src/services/library.services";
import type { LibraryTip } from "@/src/types/library";

/**
 * FAC-26: los tips se guardan en la API (sólo el operador de la plataforma
 * puede escribir; a otro admin el backend le responde 403). La categoría se
 * elige por nombre: si aún no existe en la biblioteca, se crea al guardar.
 */
type TipCategory = string;

type Tip = {
  id: number;
  title: string;
  content: string;
  category: TipCategory;
};

const CATEGORIES: TipCategory[] = [
  "Facturación básica",
  "Facturación avanzada",
  "Regímenes fiscales",
  "CFDI y SAT",
  "Pagos y cobranza",
  "Buenas prácticas",
];

const categoryStyles: Record<
  TipCategory,
  { className: string; dot: string }
> = {
  "Facturación básica": {
    className: "bg-blue-50 text-blue-700 border-blue-200/60",
    dot: "bg-blue-500",
  },
  "Facturación avanzada": {
    className: "bg-indigo-50 text-indigo-700 border-indigo-200/60",
    dot: "bg-indigo-500",
  },
  "Regímenes fiscales": {
    className: "bg-violet-50 text-violet-700 border-violet-200/60",
    dot: "bg-violet-500",
  },
  "CFDI y SAT": {
    className: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
    dot: "bg-emerald-500",
  },
  "Pagos y cobranza": {
    className: "bg-amber-50 text-amber-700 border-amber-200/60",
    dot: "bg-amber-500",
  },
  "Buenas prácticas": {
    className: "bg-rose-50 text-rose-700 border-rose-200/60",
    dot: "bg-rose-500",
  },
};

/** Categoría sin estilo propio (creada fuera de esta pantalla). */
const DEFAULT_CATEGORY_STYLE = {
  className: "bg-slate-100 text-slate-700 border-slate-200",
  dot: "bg-slate-500",
};

function styleOf(category: TipCategory) {
  return categoryStyles[category] ?? DEFAULT_CATEGORY_STYLE;
}

function toTip(tip: LibraryTip): Tip {
  return {
    id: tip.id,
    // Tips anteriores a la columna title llegan con null.
    title: tip.title ?? "",
    content: tip.content,
    category: tip.category?.name ?? "Sin categoría",
  };
}

function messageOf(reason: unknown, fallback: string): string {
  return reason instanceof Error && reason.message ? reason.message : fallback;
}

export default function AdminTipsPage() {
  const router = useRouter();
  const openAdminSidebar = useOpenAdminSidebar();
  const [tips, setTips] = useState<Tip[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState<
    | { type: "create" }
    | { type: "view" | "edit" | "delete"; tip: Tip }
    | null
  >(null);
  const [formTitle, setFormTitle] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formCategory, setFormCategory] = useState<TipCategory>("Facturación básica");
  const [error, setError] = useState<string | null>(null);

  // Toast
  const [toast, setToast] = useState<{ message: string; tone: "success" | "danger" } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Después de cada cambio se vuelve a leer del servidor.
  const loadTips = useCallback(async () => {
    try {
      setTips((await getPlatformTips()).map(toTip));
      setListError(null);
    } catch (reason) {
      setListError(messageOf(reason, "No fue posible cargar los tips."));
    }
  }, []);

  useEffect(() => {
    void loadTips();
  }, [loadTips]);

  // Las categorías fijas de la pantalla y las que ya traigan los tips.
  const categoryOptions = [
    ...CATEGORIES,
    ...Array.from(new Set((tips ?? []).map((tip) => tip.category))).filter(
      (category) => !CATEGORIES.includes(category),
    ),
  ];

  const openCreate = () => {
    setFormTitle("");
    setFormContent("");
    setFormCategory("Facturación básica");
    setError(null);
    setDialog({ type: "create" });
  };

  const openView = (tip: Tip) => {
    setError(null);
    setDialog({ type: "view", tip });
  };

  const openEdit = (tip: Tip) => {
    setFormTitle(tip.title);
    setFormContent(tip.content);
    setFormCategory(tip.category);
    setError(null);
    setDialog({ type: "edit", tip });
  };

  const openDelete = (tip: Tip) => {
    setError(null);
    setDialog({ type: "delete", tip });
  };

  const closeDialog = () => {
    setDialog(null);
    setError(null);
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const title = formTitle.trim();
    const content = formContent.trim();

    if (!title) {
      setError("El título del tip es obligatorio.");
      return;
    }
    if (!content) {
      setError("El contenido del tip es obligatorio.");
      return;
    }
    if (!formCategory) {
      setError("Selecciona una categoría para el tip.");
      return;
    }

    if (dialog?.type !== "create" && dialog?.type !== "edit") return;

    setSaving(true);
    try {
      const payload = {
        library_category_id: await ensureLibraryCategory(formCategory),
        title,
        content,
      };

      if (dialog.type === "create") {
        await createPlatformTip(payload);
      } else {
        await updatePlatformTip(dialog.tip.id, payload);
      }

      await loadTips();
      setToast({
        message: `El tip "${title}" se ${dialog.type === "create" ? "registró" : "actualizó"} correctamente.`,
        tone: "success",
      });
      closeDialog();
    } catch (reason) {
      setError(messageOf(reason, "No fue posible guardar el tip."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (dialog?.type !== "delete" || saving) return;

    setSaving(true);
    try {
      await deletePlatformTip(dialog.tip.id);
      await loadTips();
      setToast({
        message: `El tip "${dialog.tip.title}" se eliminó correctamente.`,
        tone: "danger",
      });
      closeDialog();
    } catch (reason) {
      setError(messageOf(reason, "No fue posible eliminar el tip."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="min-w-0">
      <Navbar
        onOpenSidebar={openAdminSidebar}
        isCollapsed={false}
        isAdminLayout
      />

      <main className="mx-auto min-h-screen max-w-6xl space-y-6 sm:p-3">
        <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-slate-900">
              Tips
            </h1>
            <p className="mt-0.5 text-sm text-slate-500">
              Administra los consejos y recomendaciones que verán tus clientes
              al iniciar sesión.
            </p>
          </div>

          <div className="flex flex-col gap-2 sm:flex-row sm:flex-wrap sm:justify-end">
            <BackLink label="Volver" onClick={() => router.back()} />
            <button
              type="button"
              onClick={openCreate}
              className="app-button-primary"
            >
              <Plus className="h-6 w-6" aria-hidden="true" />
              Registrar
            </button>
          </div>
        </header>

        <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-sm">
          {/* Tabla */}
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                  <th scope="col" className="w-20 px-6 py-3.5">ID</th>
                  <th scope="col" className="px-6 py-3.5">Título</th>
                  <th scope="col" className="px-6 py-3.5">Contenido</th>
                  <th scope="col" className="w-44 px-6 py-3.5">Categoría</th>
                  <th scope="col" className="w-40 px-6 py-3.5 text-right">Acciones</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100 text-sm">
                {listError ? (
                  <tr>
                    <td colSpan={5} role="alert" className="px-6 py-10 text-center text-sm text-rose-600">
                      {listError}
                    </td>
                  </tr>
                ) : tips === null ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-500">
                      Cargando tips…
                    </td>
                  </tr>
                ) : tips.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-6 py-10 text-center text-sm text-slate-500">
                      No hay tips registrados todavía.
                    </td>
                  </tr>
                ) : (
                  tips.map((tip) => {
                    const styles = styleOf(tip.category);
                    return (
                      <tr
                        key={tip.id}
                        className="transition-colors hover:bg-slate-50/70"
                      >
                        <td className="px-6 py-4 font-medium text-slate-600">
                          {tip.id}
                        </td>
                        <td className="max-w-xs px-6 py-4 font-medium text-slate-900">
                          {tip.title}
                        </td>
                        <td className="px-6 py-4">
                          <p className="line-clamp-2 max-w-xl text-sm text-slate-600">
                            {tip.content}
                          </p>
                        </td>
                        <td className="px-6 py-4">
                          <span
                            className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${styles.className}`}
                          >
                            <span className={`h-1.5 w-1.5 rounded-full ${styles.dot}`} />
                            {tip.category}
                          </span>
                        </td>
                        <td className="px-6 py-4">
                          <div className="flex items-center justify-end gap-2">
                            <button
                              type="button"
                              title="Ver detalle"
                              aria-label={`Ver detalle del tip ${tip.id}`}
                              onClick={() => openView(tip)}
                              className="rounded-md p-2 text-slate-500 transition-colors hover:bg-blue-50 hover:text-[#2563eb]"
                            >
                              <Eye className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              title="Editar"
                              aria-label={`Editar tip ${tip.id}`}
                              onClick={() => openEdit(tip)}
                              className="rounded-md p-2 text-slate-500 transition-colors hover:bg-amber-50 hover:text-amber-600"
                            >
                              <Pencil className="h-4 w-4" aria-hidden="true" />
                            </button>
                            <button
                              type="button"
                              title="Eliminar"
                              aria-label={`Eliminar tip ${tip.id}`}
                              onClick={() => openDelete(tip)}
                              className="rounded-md p-2 text-slate-500 transition-colors hover:bg-rose-50 hover:text-rose-600"
                            >
                              <Trash2 className="h-4 w-4" aria-hidden="true" />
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
        </section>

        {/* Modal */}
        {dialog && (
          <div className="fixed inset-0 z-[100] overflow-y-auto overscroll-contain bg-slate-950/60 backdrop-blur-sm">
            <div className="flex min-h-full items-start justify-center p-3 sm:items-center sm:p-6">
              <section
                role="dialog"
                aria-modal="true"
                aria-labelledby="tip-dialog-title"
                className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl"
              >
                <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                  <div className="flex items-start gap-2.5">
                    <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                      <Lightbulb className="h-5 w-5" aria-hidden="true" />
                    </span>
                    <div>
                      <h2
                        id="tip-dialog-title"
                        className="text-base font-semibold text-slate-900"
                      >
                        {dialog.type === "create" && "Registrar tip"}
                        {dialog.type === "view" && "Detalle del tip"}
                        {dialog.type === "edit" && "Editar tip"}
                        {dialog.type === "delete" && "Eliminar tip"}
                      </h2>
                      <p className="mt-0.5 text-xs text-slate-500">
                        {dialog.type === "delete"
                          ? "Esta acción no se puede deshacer."
                          : "Los cambios se publican para todos los clientes."}
                      </p>
                    </div>
                  </div>
                  <button
                    type="button"
                    aria-label="Cerrar ventana"
                    onClick={closeDialog}
                    className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-slate-500 transition hover:bg-slate-100 hover:text-slate-900"
                  >
                    <X className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>

                <div className="px-5 py-4">
                  {dialog.type === "view" && (
                    <div className="space-y-4">
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          ID
                        </span>
                        <p className="mt-0.5 font-mono text-sm text-slate-700">
                          {dialog.tip.id}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Categoría
                        </span>
                        <div className="mt-1">
                          <span
                            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${styleOf(dialog.tip.category).className}`}
                          >
                            <span
                              className={`h-1.5 w-1.5 rounded-full ${styleOf(dialog.tip.category).dot}`}
                            />
                            {dialog.tip.category}
                          </span>
                        </div>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Título
                        </span>
                        <p className="mt-0.5 text-sm font-semibold text-slate-900">
                          {dialog.tip.title}
                        </p>
                      </div>
                      <div>
                        <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                          Contenido
                        </span>
                        <p className="mt-0.5 whitespace-pre-line text-sm leading-6 text-slate-700">
                          {dialog.tip.content}
                        </p>
                      </div>
                    </div>
                  )}

                  {(dialog.type === "create" || dialog.type === "edit") && (
                    <form onSubmit={handleSave} className="space-y-3">
                      <div>
                        <label
                          htmlFor="tip-title"
                          className="mb-1 block text-xs font-semibold text-slate-700"
                        >
                          Título <span className="text-rose-600">*</span>
                        </label>
                        <input
                          id="tip-title"
                          required
                          autoFocus
                          value={formTitle}
                          onChange={(event) => {
                            setFormTitle(event.target.value);
                            setError(null);
                          }}
                          placeholder="Ej. Verificación de RFC antes de timbrar"
                          className="box box-input"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="tip-content"
                          className="mb-1 block text-xs font-semibold text-slate-700"
                        >
                          Contenido <span className="text-rose-600">*</span>
                        </label>
                        <textarea
                          id="tip-content"
                          required
                          rows={4}
                          value={formContent}
                          onChange={(event) => {
                            setFormContent(event.target.value);
                            setError(null);
                          }}
                          placeholder="Explica el consejo con el detalle suficiente para que el cliente lo entienda al verlo en un toast..."
                          className="w-full rounded-lg border-2 border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:bg-slate-100 focus:border-[#2563eb]"
                        />
                      </div>

                      <div>
                        <label
                          htmlFor="tip-category"
                          className="mb-1 block text-xs font-semibold text-slate-700"
                        >
                          Categoría <span className="text-rose-600">*</span>
                        </label>
                        <div className="relative">
                          <select
                            id="tip-category"
                            required
                            value={formCategory}
                            onChange={(event) => {
                              setFormCategory(event.target.value);
                              setError(null);
                            }}
                            className="h-10 w-full appearance-none rounded-lg border-2 border-slate-200 bg-white px-3 pr-9 text-sm text-slate-700 outline-none transition hover:bg-slate-100 focus:border-[#2563eb]"
                          >
                            {categoryOptions.map((category) => (
                              <option key={category} value={category}>
                                {category}
                              </option>
                            ))}
                          </select>
                          <svg
                            className="pointer-events-none absolute right-3 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400"
                            viewBox="0 0 24 24"
                            fill="none"
                            stroke="currentColor"
                            strokeWidth="2"
                            aria-hidden="true"
                          >
                            <path d="m6 9 6 6 6-6" strokeLinecap="round" strokeLinejoin="round" />
                          </svg>
                        </div>
                      </div>

                      {error && (
                        <p className="flex items-center gap-1 text-xs text-rose-600">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          {error}
                        </p>
                      )}

                      <div className="flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
                        <button
                          type="button"
                          onClick={closeDialog}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                        >
                          Cancelar
                        </button>
                        <button
                          type="submit"
                          disabled={saving}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-[#2563eb] px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-[#1d4ed8] disabled:opacity-60 sm:w-auto"
                        >
                          {dialog.type === "create" ? "Registrar" : "Guardar cambios"}
                        </button>
                      </div>
                    </form>
                  )}

                  {dialog.type === "delete" && (
                    <>
                      <p className="text-sm leading-6 text-slate-700">
                        ¿Seguro que quieres eliminar{" "}
                        <strong>{dialog.tip.title}</strong>? Esta acción no se
                        puede deshacer.
                      </p>
                      {error && (
                        <p className="mt-2 flex items-center gap-1 text-xs text-rose-600">
                          <AlertTriangle className="h-3.5 w-3.5" aria-hidden="true" />
                          {error}
                        </p>
                      )}
                      <div className="mt-4 flex flex-col-reverse gap-2 border-t border-slate-100 pt-3 sm:flex-row sm:justify-end">
                        <button
                          type="button"
                          onClick={closeDialog}
                          className="w-full rounded-lg border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 transition hover:bg-slate-50 sm:w-auto"
                        >
                          Cancelar
                        </button>
                        <button
                          type="button"
                          onClick={handleDelete}
                          disabled={saving}
                          className="inline-flex w-full items-center justify-center gap-1.5 rounded-lg bg-rose-600 px-3 py-2 text-xs font-semibold text-white shadow-sm transition hover:bg-rose-700 disabled:opacity-60 sm:w-auto"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          Eliminar tip
                        </button>
                      </div>
                    </>
                  )}
                </div>
              </section>
            </div>
          </div>
        )}

        {/* Toast de confirmación */}
        {toast &&
          typeof document !== "undefined" &&
          createPortal(
            <div
              role="status"
              aria-live="polite"
              className="fixed bottom-6 right-6 z-[9999] w-[calc(100%-3rem)] max-w-sm"
            >
              <div
                className={`flex items-start gap-3 rounded-xl border bg-white p-4 shadow-xl ${
                  toast.tone === "success" ? "border-emerald-200" : "border-rose-200"
                }`}
              >
                <span
                  className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full ${
                    toast.tone === "success"
                      ? "bg-emerald-50 text-emerald-700"
                      : "bg-rose-50 text-rose-700"
                  }`}
                >
                  {toast.tone === "success" ? (
                    <CheckCircle2 className="h-5 w-5" aria-hidden="true" />
                  ) : (
                    <Trash2 className="h-5 w-5" aria-hidden="true" />
                  )}
                </span>
                <div className="min-w-0 flex-1">
                  <h3 className="text-sm font-semibold text-slate-900">
                    {toast.tone === "success" ? "Tip guardado" : "Tip eliminado"}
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
      </main>
    </div>
  );
}