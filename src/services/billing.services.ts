import { API_URL } from "@/src/config/api";
import { getAuthHeaders, tooManyAttemptsMessage, translateApiMessage } from "@/src/services/http";
import type { TrialStatus } from "@/src/services/registration.services";

/**
 * Paquetes y saldo de facturas (Mercado Pago). Lectura de lo que ya expone
 * el backend: GET /api/billing/packages, /api/billing/me y /api/billing/stamps.
 * Precios, cantidades y vigencias salen de aquí, nunca del frontend.
 */

/** GET /api/billing/packages → un paquete del catálogo (BillingController::packages). */
export interface BillingPackage {
  code: string;
  name: string;
  /** package | subscription */
  type: string | null;
  /** null = facturas ilimitadas. */
  stamps: number | null;
  unlimited: boolean;
  /** Decimal en texto ("180.00"). */
  price: string;
  currency: string;
  /** Plan comercial: paquete o anual. */
  plan: string;
  validity_months: number;
  auto_renew: boolean;
  /** La API ya no manda la Prueba; si algún día llega, no se vende. */
  is_trial?: boolean;
}

/** Orden de compra (GET /api/billing/me → orders). */
export interface BillingOrder {
  id: number;
  package: string | null;
  kind: string;
  /** pending | paid | failed | cancelled */
  status: string;
  /**
   * Último estado del pago en Mercado Pago; null si todavía no hay pago.
   * pending o in_process con la orden pendiente: OXXO, SPEI o en revisión.
   */
  payment_status?: string | null;
  amount: string;
  currency: string;
  paid_at: string | null;
  created_at: string | null;
}

/**
 * GET /api/billing/me → saldo y plan de la EMPRESA (paquetes vigentes y
 * suscripción, los haya comprado quien sea) y las órdenes del usuario.
 */
export interface BillingMe {
  balance: {
    unlimited: boolean;
    available: number | null;
    subscription_ends_on: string | null;
    packages: { id: number; package: string; remaining: number; total: number; end_date: string }[];
  };
  subscription: {
    id: number;
    package: string | null;
    /** pending | active */
    status: string | null;
    start_date: string | null;
    end_date: string | null;
    auto_renew: boolean;
    auto_renew_can_be_disabled_until: string | null;
  } | null;
  orders: BillingOrder[];
}

/** GET /api/billing/stamps → "stamp_balance": lo que la empresa puede gastar en su ambiente. */
export interface StampBalance {
  has_plan: boolean;
  unlimited: boolean;
  total: number;
  used: number;
  remaining: number;
  alert: string | null;
  alert_message: string | null;
}

export class BillingError extends Error {
  constructor(
    message: string,
    public readonly status: number,
    /** Código propio del backend: SUBSCRIPTION_EXISTS, SUBSCRIPTION_PENDING, ROLE_NOT_ALLOWED… */
    public readonly code: string | null = null,
  ) {
    super(message);
    this.name = "BillingError";
  }
}

async function getJson<T>(path: string, fallback: string): Promise<T> {
  const response = await fetch(`${API_URL}${path}`, { headers: getAuthHeaders() });
  const body = (await response.json().catch(() => null)) as (T & { message?: string }) | null;

  if (!response.ok || body === null) {
    throw new BillingError(translateApiMessage(body?.message, response.status, fallback), response.status);
  }

  return body;
}

/** Catálogo que se puede comprar: sin la Prueba, en el orden de la API. */
export async function getBillingPackages(): Promise<BillingPackage[]> {
  const body = await getJson<{ data?: BillingPackage[] }>("/api/billing/packages", "No pudimos cargar los paquetes.");

  return (body.data ?? []).filter((item) => item.is_trial !== true);
}

export function getBillingMe(): Promise<BillingMe> {
  return getJson<BillingMe>("/api/billing/me", "No pudimos leer tu plan.");
}

/**
 * POST /api/billing/orders/{id}/confirm: al regresar de Mercado Pago el
 * backend consulta el pago en Mercado Pago, lo aplica como el webhook y
 * devuelve la orden. No se manda nada de la URL de regreso.
 * 404 ORDER_NOT_FOUND: la orden no es de este usuario.
 */
export async function confirmOrder(orderId: number): Promise<BillingOrder> {
  const response = await fetch(`${API_URL}/api/billing/orders/${orderId}/confirm`, {
    method: "POST",
    headers: getAuthHeaders(),
  });
  const body = (await response.json().catch(() => null)) as { order?: BillingOrder; message?: string; code?: string } | null;

  if (!response.ok || !body?.order) {
    throw new BillingError(
      translateApiMessage(body?.message, response.status, "No pudimos confirmar tu pago."),
      response.status,
      body?.code ?? null,
    );
  }

  return body.order;
}

export interface ConfirmPendingResult {
  /** Las que se pagaron con esta revisión, la más reciente primero. */
  activated: BillingOrder[];
  checked: number;
}

/**
 * POST /api/billing/orders/confirm-pending: cuando el regreso no dice qué
 * orden se pagó, el backend revisa en Mercado Pago las pendientes del
 * usuario de los últimos 7 días (máximo 10) y aplica las aprobadas.
 */
export async function confirmPendingOrders(): Promise<ConfirmPendingResult> {
  const response = await fetch(`${API_URL}/api/billing/orders/confirm-pending`, {
    method: "POST",
    headers: getAuthHeaders(),
  });
  const body = (await response.json().catch(() => null)) as (Partial<ConfirmPendingResult> & { message?: string; code?: string }) | null;

  if (!response.ok || !Array.isArray(body?.activated)) {
    throw new BillingError(
      translateApiMessage(body?.message, response.status, "No pudimos revisar tus compras."),
      response.status,
      body?.code ?? null,
    );
  }

  return { activated: body.activated, checked: typeof body.checked === "number" ? body.checked : 0 };
}

/** GET /api/billing/stamps completo: saldo de la empresa y estado de su prueba. */
export interface StampsResponse {
  stamp_balance: StampBalance;
  trial: TrialStatus | null;
}

let stampsInFlight: Promise<StampsResponse> | null = null;

/**
 * Una sola petición para todos los que leen el saldo a la vez (el aviso de
 * la prueba, la pantalla de planes…): mientras una está en curso, los demás
 * reciben esa misma respuesta.
 */
export function getStamps(): Promise<StampsResponse> {
  stampsInFlight ??= getJson<Partial<StampsResponse>>("/api/billing/stamps", "No pudimos leer tu saldo.")
    .then((body) => {
      if (!body.stamp_balance) throw new BillingError("No pudimos leer tu saldo.", 200);
      return { stamp_balance: body.stamp_balance, trial: body.trial ?? null };
    })
    .finally(() => {
      stampsInFlight = null;
    });

  return stampsInFlight;
}

export interface CheckoutResult {
  order_id: number;
  checkout_url: string;
}

/**
 * POST /api/billing/checkout: el backend crea la orden y la preferencia (o el
 * preapproval de Premium) en Mercado Pago y devuelve la URL a la que se va a
 * pagar. Ninguna llave de Mercado Pago pasa por el frontend.
 */
export async function startCheckout(packageCode: string): Promise<CheckoutResult> {
  const response = await fetch(`${API_URL}/api/billing/checkout`, {
    method: "POST",
    headers: { ...getAuthHeaders(), "Content-Type": "application/json" },
    body: JSON.stringify({ package: packageCode }),
  });
  const body = (await response.json().catch(() => null)) as (Partial<CheckoutResult> & { message?: string; code?: string }) | null;

  if (!response.ok) {
    const message = response.status === 429
      ? tooManyAttemptsMessage(response)
      : translateApiMessage(body?.message, response.status, "No pudimos iniciar el pago. Inténtalo de nuevo.");
    throw new BillingError(message, response.status, body?.code ?? null);
  }

  if (typeof body?.order_id !== "number" || typeof body.checkout_url !== "string" || body.checkout_url === "") {
    throw new BillingError("Mercado Pago no devolvió la liga de pago. Inténtalo de nuevo.", response.status);
  }

  return { order_id: body.order_id, checkout_url: body.checkout_url };
}

/**
 * La compra que salió a Mercado Pago desde esta pestaña. La página de regreso
 * la usa para saber qué orden consultar; nunca para dar algo por pagado.
 */
export const PENDING_CHECKOUT_KEY = "billing_pending_checkout";

export interface PendingCheckout {
  order_id: number;
  package: string;
}

export function savePendingCheckout(checkout: PendingCheckout): void {
  sessionStorage.setItem(PENDING_CHECKOUT_KEY, JSON.stringify(checkout));
}

export function readPendingCheckout(): PendingCheckout | null {
  try {
    const value = JSON.parse(sessionStorage.getItem(PENDING_CHECKOUT_KEY) ?? "null") as Partial<PendingCheckout> | null;
    return typeof value?.order_id === "number" && typeof value.package === "string"
      ? { order_id: value.order_id, package: value.package }
      : null;
  } catch {
    return null;
  }
}

export function clearPendingCheckout(): void {
  sessionStorage.removeItem(PENDING_CHECKOUT_KEY);
}

/** Ya hay un pago en Mercado Pago, pero falta que se acredite (OXXO, SPEI o en revisión). */
export function isPaymentInProcess(order: BillingOrder): boolean {
  return order.status === "pending" && (order.payment_status === "pending" || order.payment_status === "in_process");
}

/** Aviso de éxito que se muestra una vez en el inicio, después de pagar. */
export const PAID_NOTICE_KEY = "billing_paid_notice";

export function savePaidNotice(order: BillingOrder): void {
  sessionStorage.setItem(PAID_NOTICE_KEY, order.package ?? "");
}

/** Nombre del plan recién pagado ("" si no se sabe), o null. Al leerlo se borra. */
export function takePaidNotice(): string | null {
  const plan = sessionStorage.getItem(PAID_NOTICE_KEY);
  sessionStorage.removeItem(PAID_NOTICE_KEY);
  return plan;
}
