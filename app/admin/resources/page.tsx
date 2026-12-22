"use client";

import { useCallback, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { createPortal } from "react-dom";
import {
  AlertTriangle,
  BookOpen,
  CheckCircle2,
  Crown,
  Eye,
  Pencil,
  Plus,
  Trash2,
  X,
} from "lucide-react";
import { useOpenAdminSidebar } from "@/app/admin/AdminSidebarContext";
import Navbar from "@/app/components/layout/Navbar";
import BackLink from "@/app/components/ui/BackLink";
import {
  createPlatformResource,
  deletePlatformResource,
  ensureLibraryCategory,
  getPlatformResources,
  updatePlatformResource,
} from "@/src/services/library.services";
import type { LibraryResource, LibraryTypeKey } from "@/src/types/library";

/**
 * FAC-26: los recursos se guardan en la API (sólo el operador de la
 * plataforma puede escribir; a otro admin el backend le responde 403).
 * Gratis/Premium son los tipos free/paid; la categoría se elige por nombre
 * y, si aún no existe en la biblioteca, se crea al guardar.
 */
type ResourceType = "Gratis" | "Premium";

const TYPE_KEYS: Record<ResourceType, LibraryTypeKey> = {
  Gratis: "free",
  Premium: "paid",
};

type ResourceCategory = string;

type Resource = {
  id: number;
  name: string;
  content: string;
  type: ResourceType;
  category: ResourceCategory;
};

const RESOURCE_CATEGORIES: ResourceCategory[] = [
  "Facturación",
  "CFDI y SAT",
  "Regímenes fiscales",
  "Pagos y cobranza",
  "Buenas prácticas",
];

const categoryStyles: Record<
  ResourceCategory,
  { className: string; dot: string }
> = {
  Facturación: {
    className: "bg-blue-50 text-blue-700 border-blue-200/60",
    dot: "bg-blue-500",
  },
  "CFDI y SAT": {
    className: "bg-emerald-50 text-emerald-700 border-emerald-200/60",
    dot: "bg-emerald-500",
  },
  "Regímenes fiscales": {
    className: "bg-violet-50 text-violet-700 border-violet-200/60",
    dot: "bg-violet-500",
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

const typeStyles: Record<
  ResourceType,
  { className: string; icon: typeof Crown }
> = {
  Gratis: {
    className: "bg-slate-100 text-slate-700 border-slate-200",
    icon: BookOpen,
  },
  Premium: {
    className: "bg-amber-50 text-amber-700 border-amber-200",
    icon: Crown,
  },
};

/** Categoría sin estilo propio (creada fuera de esta pantalla). */
const DEFAULT_CATEGORY_STYLE = {
  className: "bg-slate-100 text-slate-700 border-slate-200",
  dot: "bg-slate-500",
};

function styleOf(category: ResourceCategory) {
  return categoryStyles[category] ?? DEFAULT_CATEGORY_STYLE;
}

function toResource(resource: LibraryResource): Resource {
  return {
    id: resource.id,
    name: resource.name,
    content: resource.content ?? "",
    type: resource.type?.key === "paid" ? "Premium" : "Gratis",
    category: resource.category?.name ?? "Sin categoría",
  };
}

function messageOf(reason: unknown, fallback: string): string {
  return reason instanceof Error && reason.message ? reason.message : fallback;
}

export default function AdminResourcesPage() {
  const router = useRouter();
  const openAdminSidebar = useOpenAdminSidebar();
  const [resources, setResources] = useState<Resource[] | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [dialog, setDialog] = useState<
    | { type: "create" }
    | { type: "view" | "edit" | "delete"; resource: Resource }
    | null
  >(null);
  const [formName, setFormName] = useState("");
  const [formContent, setFormContent] = useState("");
  const [formType, setFormType] = useState<ResourceType>("Gratis");
  const [formCategory, setFormCategory] = useState<ResourceCategory>("Facturación");
  const [error, setError] = useState<string | null>(null);

  // Toast
  const [toast, setToast] = useState<{ message: string; tone: "success" | "danger" } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  // Después de cada cambio se vuelve a leer del servidor.
  const loadResources = useCallback(async () => {
    try {
      setResources((await getPlatformResources()).map(toResource));
      setListError(null);
    } catch (reason) {
      setListError(messageOf(reason, "No fue posible cargar los recursos."));
    }
  }, []);

  useEffect(() => {
    void loadResources();
  }, [loadResources]);

  // Las categorías fijas de la pantalla y las que ya traigan los recursos.
  const categoryOptions = [
    ...RESOURCE_CATEGORIES,
    ...Array.from(new Set((resources ?? []).map((resource) => resource.category))).filter(
      (category) => !RESOURCE_CATEGORIES.includes(category),
    ),
  ];

  const openCreate = () => {
    setFormName("");
    setFormContent("");
    setFormType("Gratis");
    setFormCategory("Facturación");
    setError(null);
    setDialog({ type: "create" });
  };

  const openView = (resource: Resource) => {
    setError(null);
    setDialog({ type: "view", resource });
  };

  const openEdit = (resource: Resource) => {
    setFormName(resource.name);
    setFormContent(resource.content);
    setFormType(resource.type);
    setFormCategory(resource.category);
    setError(null);
    setDialog({ type: "edit", resource });
  };

  const openDelete = (resource: Resource) => {
    setError(null);
    setDialog({ type: "delete", resource });
  };

  const closeDialog = () => {
    setDialog(null);
    setError(null);
  };

  const handleSave = async (event: React.FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (saving) return;
    const name = formName.trim();
    const content = formContent.trim();

    if (!name) {
      setError("El nombre del recurso es obligatorio.");
      return;
    }
    if (!content) {
      setError("El contenido del recurso es obligatorio.");
      return;
    }
    if (!formType) {
      setError("Selecciona el tipo de recurso.");
      return;
    }
    if (!formCategory) {
      setError("Selecciona una categoría para el recurso.");
      return;
    }

    if (dialog?.type !== "create" && dialog?.type !== "edit") return;

    setSaving(true);
    try {
      const payload = {
        library_category_id: await ensureLibraryCategory(formCategory),
        type: TYPE_KEYS[formType],
        name,
        content,
      };

      if (dialog.type === "create") {
        await createPlatformResource(payload);
      } else {
        await updatePlatformResource(dialog.resource.id, payload);
      }

      await loadResources();
      setToast({
        message: `El recurso "${name}" se ${dialog.type === "create" ? "registró" : "actualizó"} correctamente.`,
        tone: "success",
      });
      closeDialog();
    } catch (reason) {
      setError(messageOf(reason, "No fue posible guardar el recurso."));
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (dialog?.type !== "delete" || saving) return;

    setSaving(true);
    try {
      await deletePlatformResource(dialog.resource.id);
      await loadResources();
      setToast({
        message: `El recurso "${dialog.resource.name}" se eliminó correctamente.`,
        tone: "danger",
      });
      closeDialog();
    } catch (reason) {
      setError(messageOf(reason, "No fue posible eliminar el recurso."));
    } finally {
      setSaving(false);
    }
  };

  return (
    <>
      <div className="min-w-0">
        <Navbar
          onOpenSidebar={openAdminSidebar}
          isCollapsed={false}
          isAdminLayout
        />

        <main className="mx-auto min-h-screen max-w-6xl space-y-6 p-4 sm:p-3">
          <header className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
            <div>
              <h1 className="text-xl font-semibold tracking-tight text-slate-900">
                Recursos
              </h1>
              <p className="mt-0.5 text-sm text-slate-500">
                Administra las guías e información útil que tendrán disponibles
                tus clientes.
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
            <div className="overflow-x-auto">
              <table className="w-full border-collapse text-left">
                <thead>
                  <tr className="border-b border-slate-200 bg-slate-50/80 text-xs font-semibold uppercase tracking-wider text-slate-500">
                    <th scope="col" className="w-20 px-6 py-3.5">ID</th>
                    <th scope="col" className="px-6 py-3.5">Nombre</th>
                    <th scope="col" className="px-6 py-3.5">Contenido</th>
                    <th scope="col" className="w-32 px-6 py-3.5">Tipo</th>
                    <th scope="col" className="w-44 px-6 py-3.5">Categoría</th>
                    <th scope="col" className="w-40 px-6 py-3.5 text-right">Acciones</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 text-sm">
                  {listError ? (
                    <tr>
                      <td colSpan={6} role="alert" className="px-6 py-10 text-center text-sm text-rose-600">
                        {listError}
                      </td>
                    </tr>
                  ) : resources === null ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                        Cargando recursos…
                      </td>
                    </tr>
                  ) : resources.length === 0 ? (
                    <tr>
                      <td colSpan={6} className="px-6 py-10 text-center text-sm text-slate-500">
                        No hay recursos registrados todavía.
                      </td>
                    </tr>
                  ) : (
                    resources.map((resource) => {
                      const typeStyle = typeStyles[resource.type];
                      const TypeIcon = typeStyle.icon;
                      const catStyle = styleOf(resource.category);

                      return (
                        <tr
                          key={resource.id}
                          className="transition-colors hover:bg-slate-50/70"
                        >
                          <td className="px-6 py-4 font-medium text-slate-600">
                            {resource.id}
                          </td>
                          <td className="max-w-xs px-6 py-4 font-medium text-slate-900">
                            {resource.name}
                          </td>
                          <td className="px-6 py-4">
                            <p className="line-clamp-2 max-w-xl text-sm text-slate-600">
                              {resource.content}
                            </p>
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${typeStyle.className}`}
                            >
                              <TypeIcon className="h-3 w-3" aria-hidden="true" />
                              {resource.type}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <span
                              className={`inline-flex items-center gap-1.5 whitespace-nowrap rounded-full border px-2.5 py-1 text-[11px] font-semibold ${catStyle.className}`}
                            >
                              <span className={`h-1.5 w-1.5 rounded-full ${catStyle.dot}`} />
                              {resource.category}
                            </span>
                          </td>
                          <td className="px-6 py-4">
                            <div className="flex items-center justify-end gap-2">
                              <button
                                type="button"
                                title="Ver detalle"
                                aria-label={`Ver detalle del recurso ${resource.id}`}
                                onClick={() => openView(resource)}
                                className="rounded-md p-2 text-slate-500 transition-colors hover:bg-blue-50 hover:text-[#2563eb]"
                              >
                                <Eye className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                title="Editar"
                                aria-label={`Editar recurso ${resource.id}`}
                                onClick={() => openEdit(resource)}
                                className="rounded-md p-2 text-slate-500 transition-colors hover:bg-amber-50 hover:text-amber-600"
                              >
                                <Pencil className="h-4 w-4" aria-hidden="true" />
                              </button>
                              <button
                                type="button"
                                title="Eliminar"
                                aria-label={`Eliminar recurso ${resource.id}`}
                                onClick={() => openDelete(resource)}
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

          {dialog && (
            <div className="fixed inset-0 z-[100] overflow-y-auto overscroll-contain bg-slate-950/60 backdrop-blur-sm">
              <div className="flex min-h-full items-start justify-center p-3 sm:items-center sm:p-6">
                <section
                  role="dialog"
                  aria-modal="true"
                  aria-labelledby="resource-dialog-title"
                  className="w-full max-w-lg overflow-hidden rounded-2xl bg-white shadow-xl"
                >
                  <div className="flex items-start justify-between gap-3 border-b border-slate-100 px-5 py-4">
                    <div className="flex items-start gap-2.5">
                      <span className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-50 text-blue-700">
                        <BookOpen className="h-5 w-5" aria-hidden="true" />
                      </span>
                      <div>
                        <h2
                          id="resource-dialog-title"
                          className="text-base font-semibold text-slate-900"
                        >
                          {dialog.type === "create" && "Registrar recurso"}
                          {dialog.type === "view" && "Detalle del recurso"}
                          {dialog.type === "edit" && "Editar recurso"}
                          {dialog.type === "delete" && "Eliminar recurso"}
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
                            {dialog.resource.id}
                          </p>
                        </div>
                        <div className="grid grid-cols-2 gap-3">
                          <div>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                              Tipo
                            </span>
                            <div className="mt-1">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${typeStyles[dialog.resource.type].className}`}
                              >
                                {(() => {
                                  const TypeIcon = typeStyles[dialog.resource.type].icon;
                                  return <TypeIcon className="h-3 w-3" aria-hidden="true" />;
                                })()}
                                {dialog.resource.type}
                              </span>
                            </div>
                          </div>
                          <div>
                            <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                              Categoría
                            </span>
                            <div className="mt-1">
                              <span
                                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${styleOf(dialog.resource.category).className}`}
                              >
                                <span
                                  className={`h-1.5 w-1.5 rounded-full ${styleOf(dialog.resource.category).dot}`}
                                />
                                {dialog.resource.category}
                              </span>
                            </div>
                          </div>
                        </div>
                        <div>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Nombre
                          </span>
                          <p className="mt-0.5 text-sm font-semibold text-slate-900">
                            {dialog.resource.name}
                          </p>
                        </div>
                        <div>
                          <span className="text-[10px] font-semibold uppercase tracking-wider text-slate-500">
                            Contenido
                          </span>
                          <p className="mt-0.5 whitespace-pre-line text-sm leading-6 text-slate-700">
                            {dialog.resource.content}
                          </p>
                        </div>
                      </div>
                    )}

                    {(dialog.type === "create" || dialog.type === "edit") && (
                      <form onSubmit={handleSave} className="space-y-3">
                        <div>
                          <label
                            htmlFor="resource-name"
                            className="mb-1 block text-xs font-semibold text-slate-700"
                          >
                            Nombre <span className="text-rose-600">*</span>
                          </label>
                          <input
                            id="resource-name"
                            required
                            autoFocus
                            value={formName}
                            onChange={(event) => {
                              setFormName(event.target.value);
                              setError(null);
                            }}
                            placeholder="Ej. Guía para emitir una factura"
                            className="box box-input"
                          />
                        </div>

                        <div>
                          <label
                            htmlFor="resource-content"
                            className="mb-1 block text-xs font-semibold text-slate-700"
                          >
                            Contenido <span className="text-rose-600">*</span>
                          </label>
                          <textarea
                            id="resource-content"
                            required
                            rows={4}
                            value={formContent}
                            onChange={(event) => {
                              setFormContent(event.target.value);
                              setError(null);
                            }}
                            placeholder="Describe qué encontrará el cliente en este recurso..."
                            className="w-full rounded-lg border-2 border-slate-200 bg-white px-3 py-2 text-sm text-slate-700 outline-none transition placeholder:text-slate-400 hover:bg-slate-100 focus:border-[#2563eb]"
                          />
                        </div>

                        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                          <div>
                            <label
                              htmlFor="resource-type"
                              className="mb-1 block text-xs font-semibold text-slate-700"
                            >
                              Tipo <span className="text-rose-600">*</span>
                            </label>
                            <div className="relative">
                              <select
                                id="resource-type"
                                required
                                value={formType}
                                onChange={(event) => {
                                  setFormType(event.target.value as ResourceType);
                                  setError(null);
                                }}
                                className="h-10 w-full appearance-none rounded-lg border-2 border-slate-200 bg-white px-3 pr-9 text-sm text-slate-700 outline-none transition hover:bg-slate-100 focus:border-[#2563eb]"
                              >
                                <option value="Gratis">Gratis</option>
                                <option value="Premium">Premium</option>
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

                          <div>
                            <label
                              htmlFor="resource-category"
                              className="mb-1 block text-xs font-semibold text-slate-700"
                            >
                              Categoría <span className="text-rose-600">*</span>
                            </label>
                            <div className="relative">
                              <select
                                id="resource-category"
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
                          <strong>{dialog.resource.name}</strong>? Esta acción no
                          se puede deshacer.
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
                            Eliminar recurso
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </section>
              </div>
            </div>
          )}
        </main>
      </div>

      {/* Toast fuera del div.min-w-0 y del main */}
      {toast &&
        typeof document !== "undefined" &&
        createPortal(
          <div
            role="status"
            aria-live="polite"
            className="fixed bottom-6 right-6 z-[99999] w-[calc(100%-3rem)] max-w-sm"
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
                  {toast.tone === "success" ? "Recurso guardado" : "Recurso eliminado"}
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
    </>
  );
}