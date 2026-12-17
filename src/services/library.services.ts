import { API_URL } from "@/src/config/api";
import { clearSession } from "@/src/services/auth.services";
import { getAuthHeaders, translateApiMessage } from "@/src/services/http";
import type {
  LibraryCategory,
  LibraryPage,
  LibraryResource,
  LibraryResourcePayload,
  LibraryTip,
  LibraryTipPayload,
} from "@/src/types/library";

/**
 * FAC-26: biblioteca y tips. Lectura en /api/library (cualquier usuario
 * activo; lo de paga sólo con plan comprado) y escritura sólo del operador
 * de la plataforma en /api/platform/library. Quien decide es el backend:
 * aquí sólo se muestran sus mensajes.
 */
export class LibraryApiError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    public readonly code: string | null = null,
  ) {
    super(message);
    this.name = "LibraryApiError";
  }
}

interface LibraryErrorBody {
  message?: string;
  code?: string;
  errors?: Record<string, string[]>;
}

async function parseError(response: Response): Promise<LibraryApiError> {
  const body = (await response.json().catch(() => null)) as LibraryErrorBody | null;
  const firstFieldError = body?.errors ? Object.values(body.errors)[0]?.[0] : undefined;
  const fallback = response.status === 404 ? "El contenido ya no existe." : undefined;
  const message = firstFieldError ?? translateApiMessage(body?.message, response.status, fallback);

  return new LibraryApiError(message, response.status, body?.code ?? null);
}

async function request<T>(path: string, init?: RequestInit): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, {
    ...init,
    headers: {
      ...getAuthHeaders(),
      ...(init?.body ? { "Content-Type": "application/json" } : {}),
      ...init?.headers,
    },
  });

  if (response.status === 401 && typeof window !== "undefined") {
    clearSession();
    window.location.assign("/login");
  }

  if (!response.ok) throw await parseError(response);

  return (response.status === 204 ? undefined : await response.json()) as T;
}

function query(params: Record<string, string | number | undefined>): string {
  const search = new URLSearchParams();
  Object.entries(params).forEach(([key, value]) => {
    if (value !== undefined && value !== "") search.set(key, String(value));
  });
  const text = search.toString();

  return text ? `?${text}` : "";
}

/** Recorre todas las páginas (50 por página) de un listado del operador. */
async function allPages<T>(path: string, params: Record<string, string | number | undefined> = {}): Promise<T[]> {
  const items: T[] = [];
  let page = 1;
  let lastPage = 1;

  do {
    const result = await request<LibraryPage<T>>(`${path}${query({ ...params, page })}`);
    items.push(...result.data);
    lastPage = result.meta.last_page;
    page += 1;
  } while (page <= lastPage);

  return items;
}

/** Párrafos del contenido (texto plano), separados por líneas en blanco. */
export function splitParagraphs(content: string): string[] {
  return content
    .split(/\r?\n\s*\r?\n/)
    .map((paragraph) => paragraph.trim())
    .filter((paragraph) => paragraph !== "");
}

// ── Cliente ──────────────────────────────────────────────────────────────

export function getLibraryResources(page = 1, perPage = 6): Promise<LibraryPage<LibraryResource>> {
  return request(`/api/library${query({ page, per_page: perPage })}`);
}

/** Detalle con contenido; 403 LIBRARY_PAID_LOCKED si es de paga sin plan. */
export function getLibraryResource(id: number): Promise<LibraryResource & { tips: LibraryTip[] }> {
  return request(`/api/library/${id}`);
}

export function getLibraryTips(limit = 4): Promise<LibraryTip[]> {
  return request(`/api/library/tips${query({ limit })}`);
}

export async function getDailyTip(): Promise<LibraryTip | null> {
  return (await request<{ tip: LibraryTip | null }>("/api/library/tips/daily")).tip;
}

export function getLibraryCategories(): Promise<LibraryCategory[]> {
  return request("/api/library/categories");
}

// ── Operador de la plataforma ───────────────────────────────────────────

/**
 * Id de la categoría con ese nombre (sin distinguir mayúsculas ni espacios
 * de los extremos); si no existe, la crea. Las pantallas eligen categorías
 * por nombre y la base empieza vacía.
 */
export async function ensureLibraryCategory(name: string): Promise<number> {
  const wanted = name.trim();
  const key = wanted.toLocaleLowerCase("es-MX");
  const existing = (await getLibraryCategories()).find(
    (category) => category.name.trim().toLocaleLowerCase("es-MX") === key,
  );

  if (existing) return existing.id;

  const created = await request<LibraryCategory>("/api/platform/library/categories", {
    method: "POST",
    body: JSON.stringify({ name: wanted }),
  });

  return created.id;
}

export function getPlatformResources(): Promise<LibraryResource[]> {
  return allPages<LibraryResource>("/api/platform/library", { per_page: 50 });
}

export function createPlatformResource(payload: LibraryResourcePayload): Promise<LibraryResource> {
  return request("/api/platform/library", { method: "POST", body: JSON.stringify(payload) });
}

export function updatePlatformResource(id: number, payload: LibraryResourcePayload): Promise<LibraryResource> {
  return request(`/api/platform/library/${id}`, { method: "PUT", body: JSON.stringify(payload) });
}

export async function deletePlatformResource(id: number): Promise<void> {
  await request<void>(`/api/platform/library/${id}`, { method: "DELETE" });
}

export function getPlatformTips(): Promise<LibraryTip[]> {
  return allPages<LibraryTip>("/api/platform/library/tips");
}

export function createPlatformTip(payload: LibraryTipPayload): Promise<LibraryTip> {
  return request("/api/platform/library/tips", { method: "POST", body: JSON.stringify(payload) });
}

export function updatePlatformTip(id: number, payload: LibraryTipPayload): Promise<LibraryTip> {
  return request(`/api/platform/library/tips/${id}`, { method: "PUT", body: JSON.stringify(payload) });
}

export async function deletePlatformTip(id: number): Promise<void> {
  await request<void>(`/api/platform/library/tips/${id}`, { method: "DELETE" });
}
