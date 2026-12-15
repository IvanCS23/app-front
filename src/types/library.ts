/**
 * Biblioteca y tips (FAC-26). Contenido global de FacturaPro: texto plano,
 * nunca HTML. Lectura en /api/library; escritura sólo del operador de la
 * plataforma en /api/platform/library.
 */

export type LibraryTypeKey = "free" | "paid";

export interface LibraryCategory {
  id: number;
  name: string;
  resources_count?: number;
  tips_count?: number;
}

export interface LibraryCategoryRef {
  id: number;
  name: string;
}

export interface LibraryResource {
  id: number;
  name: string;
  category: LibraryCategoryRef | null;
  type: { key: LibraryTypeKey; label: string } | null;
  /** Recurso de paga sin plan comprado: sin resumen ni contenido. */
  locked: boolean;
  /** Sólo en la lista del cliente (null si está bloqueado). */
  summary?: string | null;
  /** En el detalle y en la lista del operador. */
  content?: string;
}

export interface LibraryTip {
  id: number;
  /** null en tips anteriores a la columna title. */
  title: string | null;
  content: string;
  category?: LibraryCategoryRef | null;
}

export interface LibraryPage<T> {
  data: T[];
  meta: { current_page: number; last_page: number; per_page: number; total: number };
}

export interface LibraryResourcePayload {
  library_category_id: number;
  type: LibraryTypeKey;
  name: string;
  content: string;
}

export interface LibraryTipPayload {
  library_category_id: number;
  title: string;
  content: string;
}
