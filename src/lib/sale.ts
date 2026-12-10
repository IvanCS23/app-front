import { formatInvoiceMoney } from "@/src/lib/invoice";
import type { PaymentMethod, SaleStatus } from "@/src/types/sale";

/** Fase 6.25 — utilidades de presentación de ventas. */
export const saleStatusOptions = [
  { value: "all", label: "Todas" },
  { value: "draft", label: "Borrador" },
  { value: "pending", label: "Pendiente" },
  { value: "confirmed", label: "Confirmada" },
  { value: "cancelled", label: "Cancelada" },
] as const;

export function getSaleStatusText(status: SaleStatus): string {
  return { draft: "Borrador", pending: "Pendiente", confirmed: "Confirmada", cancelled: "Cancelada" }[status];
}

export function getSaleStatusClass(status: SaleStatus): string {
  return {
    draft: "status-warning",
    pending: "inline-flex rounded-full bg-blue-100 px-2.5 py-1 text-xs font-semibold text-blue-700",
    confirmed: "status-success",
    cancelled: "status-danger",
  }[status];
}

/** Sólo un borrador o una venta pendiente admiten cambios (Sale::isEditable). */
export const isSaleEditable = (status: SaleStatus): boolean => status === "draft" || status === "pending";

/**
 * Fase 6.26: opciones de forma de pago desde el catálogo c_FormaPago completo
 * (GET /api/sat/catalogs). Un valor guardado que ya no está en el catálogo se
 * conserva visible para que se pueda corregir.
 */
export function paymentFormOptions(forms: { code: string; description: string }[], current: string): { value: string; label: string }[] {
  const options = forms.map((form) => ({ value: form.code, label: `${form.code} - ${form.description}` }));
  if (current !== "" && !options.some((option) => option.value === current)) {
    options.unshift({ value: current, label: `${current} (no está en el catálogo del SAT)` });
  }
  return options;
}

/** Fase 6.28: mismo texto que el backend (SalePaymentRules::PPD_NOT_AVAILABLE_MESSAGE). */
export const PPD_NOT_AVAILABLE_MESSAGE = "El método de pago PPD (parcialidades o diferido) aún no está disponible: requiere el complemento de pago, que se habilitará en una fase posterior. Usa PUE.";

/** Registro de clientes: mismo texto que el backend (SalePaymentRules::CLIENT_PPD_NOT_AVAILABLE_MESSAGE). */
export const CLIENT_PPD_NOT_AVAILABLE_MESSAGE = "El método de pago PPD (parcialidades o diferido) estará disponible próximamente para tu cuenta: requiere registrar los pagos y emitir el complemento de pago (REP). Usa PUE.";

/** Fase 6.28: PPD se muestra deshabilitado hasta que exista el complemento de pago. */
export const paymentMethodOptions: { value: PaymentMethod; label: string; disabled?: boolean }[] = [
  { value: "PUE", label: "PUE - Pago en una sola exhibición" },
  { value: "PPD", label: "PPD - Pago en parcialidades o diferido (próximamente)", disabled: true },
];

/** Misma regla que el backend (SalePaymentRules): PUE no admite la forma 99; PPD no se admite (Fase 6.28). */
export function paymentCombinationError(form: string | null, method: PaymentMethod | null): string | null {
  // Fase 6.28: una venta guardada antes del bloqueo puede traer PPD.
  if (method === "PPD") return PPD_NOT_AVAILABLE_MESSAGE;
  if (!form || !method) return null;
  // La regla PPD → 99 vuelve cuando se habilite PPD (sigue en SalePaymentRules).
  if (method === "PUE" && form === "99") return "Con método de pago PUE la forma de pago no puede ser 99 (Por definir).";
  return null;
}

export interface ReadinessIssueView {
  message: string;
  href?: string;
  linkLabel?: string;
}

const CLIENTS_FIX = { href: "/pages/catalogs/clients", linkLabel: "Corregir en Clientes" };
const PRODUCTS_FIX = { href: "/pages/catalogs/products", linkLabel: "Corregir en Productos" };
const PAYMENT_FIX = { href: "#sale-payment", linkLabel: "Corregir forma y método de pago" };
const ITEMS_FIX = { href: "#sale-items", linkLabel: "Revisar los conceptos" };

const READINESS_VIEWS: Record<string, ReadinessIssueView> = {
  SALE_CLIENT_MISSING: { message: "La venta no tiene un cliente válido.", href: "#sale-client", linkLabel: "Elegir cliente" },
  SALE_NO_ITEMS: { message: "La venta no tiene conceptos.", ...ITEMS_FIX },
  SALE_CANCELLED: { message: "La venta está cancelada y no puede facturarse." },
  SALE_INVALID_CURRENCY: { message: "La venta no tiene una moneda válida." },
  SALE_TOTALS_MISMATCH: { message: "Los totales de la venta no coinciden con sus conceptos. Edita un concepto para recalcularlos." },
  SALE_PAYMENT_FORM_MISSING: { message: "Falta la forma de pago (ni la empresa tiene una predeterminada).", ...PAYMENT_FIX },
  SALE_PAYMENT_METHOD_MISSING: { message: "Falta el método de pago (ni la empresa tiene uno predeterminado).", ...PAYMENT_FIX },
  SALE_PPD_REQUIRES_FORM_99: { message: "Con método de pago PPD la forma de pago debe ser 99 (Por definir).", ...PAYMENT_FIX },
  SALE_PUE_FORBIDS_FORM_99: { message: "Con método de pago PUE la forma de pago no puede ser 99 (Por definir).", ...PAYMENT_FIX },
  SALE_PPD_NOT_AVAILABLE: { message: PPD_NOT_AVAILABLE_MESSAGE, ...PAYMENT_FIX },
  CLIENT_PPD_NOT_AVAILABLE: { message: CLIENT_PPD_NOT_AVAILABLE_MESSAGE, ...PAYMENT_FIX },
  CLIENT_NAME_MISSING: { message: "El cliente no tiene nombre o razón social.", ...CLIENTS_FIX },
  CLIENT_RFC_MISSING: { message: "El cliente no tiene RFC.", ...CLIENTS_FIX },
  CLIENT_POSTAL_CODE_MISSING: { message: "El cliente no tiene código postal.", ...CLIENTS_FIX },
  CLIENT_FISCAL_REGIME_MISSING: { message: "El cliente no tiene régimen fiscal.", ...CLIENTS_FIX },
  CLIENT_CFDI_USE_MISSING: { message: "El cliente no tiene uso de CFDI.", ...CLIENTS_FIX },
  CLIENT_EMAIL_MISSING: { message: "El cliente no tiene correo electrónico para enviarle el CFDI.", ...CLIENTS_FIX },
  ITEM_PRODUCT_MISSING: { message: "Un concepto no tiene un producto válido.", ...ITEMS_FIX },
  ITEM_DESCRIPTION_MISSING: { message: "Un concepto no tiene descripción.", ...ITEMS_FIX },
  ITEM_INVALID_QUANTITY: { message: "Un concepto tiene una cantidad inválida.", ...ITEMS_FIX },
  ITEM_INVALID_UNIT_PRICE: { message: "Un concepto tiene un precio inválido.", ...ITEMS_FIX },
  ITEM_PRODUCT_SAT_KEY_MISSING: { message: "El producto no tiene clave de producto o servicio SAT.", ...PRODUCTS_FIX },
  ITEM_PRODUCT_UNIT_KEY_MISSING: { message: "El producto no tiene clave de unidad SAT.", ...PRODUCTS_FIX },
  ITEM_PRODUCT_OBJETO_IMP_MISSING: { message: "El producto no tiene objeto de impuesto SAT.", ...PRODUCTS_FIX },
  ITEM_PRODUCT_TYPE_INVALID: { message: "El producto no tiene un tipo válido.", ...PRODUCTS_FIX },
  ITEM_TAX_RATE_INVALID: { message: "Un concepto usa una tasa de impuesto inexistente o inactiva.", ...ITEMS_FIX },
  ITEM_TAX_WITHHOLDING_UNSUPPORTED: { message: "Un concepto usa una retención, que todavía no se puede facturar.", ...ITEMS_FIX },
  // Fase 6.26: valores presentes pero inválidos según el SAT.
  SALE_PAYMENT_FORM_INVALID: { message: "La forma de pago no existe en el catálogo del SAT.", ...PAYMENT_FIX },
  CLIENT_RFC_INVALID: { message: "El RFC del cliente no tiene un formato válido (12 caracteres para persona moral, 13 para física).", ...CLIENTS_FIX },
  CLIENT_POSTAL_CODE_INVALID: { message: "El código postal del cliente debe tener 5 dígitos.", ...CLIENTS_FIX },
  CLIENT_FISCAL_REGIME_INVALID: { message: "El régimen fiscal del cliente no existe en el catálogo del SAT o no aplica a su tipo de persona.", ...CLIENTS_FIX },
  CLIENT_CFDI_USE_INVALID: { message: "El uso de CFDI del cliente no existe en el catálogo del SAT o no aplica a su tipo de persona.", ...CLIENTS_FIX },
  CLIENT_REGIME_USE_INCOMPATIBLE: { message: "El uso de CFDI del cliente no es compatible con su régimen fiscal (con RFC genérico deben ser 616 y S01).", ...CLIENTS_FIX },
  // Fase 6.27b: con RFC genérico el C.P. del cliente es el lugar de expedición.
  CLIENT_GENERIC_POSTAL_CODE_MISMATCH: { message: "Con un RFC genérico, el código postal del cliente debe ser el de la empresa (lugar de expedición).", ...CLIENTS_FIX },
  ITEM_PRODUCT_SAT_KEY_INVALID: { message: "La clave de producto o servicio no existe en el catálogo del SAT.", ...PRODUCTS_FIX },
  ITEM_PRODUCT_UNIT_KEY_INVALID: { message: "La clave de unidad no existe en el catálogo del SAT.", ...PRODUCTS_FIX },
  ITEM_PRODUCT_OBJETO_IMP_INVALID: { message: "El objeto de impuesto del producto no existe en el catálogo del SAT.", ...PRODUCTS_FIX },
  ITEM_TAX_OBJECT_MISMATCH: { message: "El objeto de impuesto del producto no coincide con el IVA del concepto (02 necesita IVA; 01, 03 y 04 no lo llevan).", ...ITEMS_FIX },
};

/** Mensaje claro y, si aplica, dónde corregirlo; si el código es nuevo, usa el del backend. */
export function readinessIssueView(
  issue: { code: string; message: string; previous_total?: string; new_total?: string },
  currency = "MXN",
): ReadinessIssueView {
  // Fase 6.34: la venta se recalcula al facturar con el cálculo del CFDI; se
  // muestran ambos totales con formato de moneda.
  if (issue.code === "SALE_TOTALS_WILL_BE_RECALCULATED" && issue.previous_total && issue.new_total) {
    return {
      message: `Al facturar, la venta se recalcula con el cálculo del CFDI: el total pasa de ${formatInvoiceMoney(issue.previous_total, currency)} a ${formatInvoiceMoney(issue.new_total, currency)}.`,
    };
  }

  return READINESS_VIEWS[issue.code] ?? { message: issue.message };
}

/** Id de la línea a la que se refiere un problema ("items.12.product.clave_producto" → 12). */
export function readinessIssueItemId(field: string): number | null {
  const match = /^items\.(\d+)\b/.exec(field);
  return match ? Number(match[1]) : null;
}

/**
 * Tasa preseleccionada para la línea. Fase 6.26: primero la tasa del producto
 * (`tax_rate_id`, la única que distingue exento de 0 %). Si no la tiene,
 * respaldo con el `iva` heredado, que se guardó como "16.00" o "0.16" según
 * quién lo capturó; ambos equivalen a 16 %.
 */
export function defaultTaxRateId(
  product: { tax_rate_id?: number | null; iva?: number | string | null },
  taxRates: { id: number; rate: string; factor_type: string }[],
): number | null {
  if (product.tax_rate_id != null) {
    return taxRates.some((taxRate) => taxRate.id === product.tax_rate_id) ? product.tax_rate_id : null;
  }
  const productIva = product.iva;
  if (productIva === null || productIva === undefined || productIva === "") return null;
  const raw = Number(productIva);
  if (!Number.isFinite(raw)) return null;
  const rate = raw > 1 ? raw / 100 : raw;
  const match = taxRates.find((taxRate) => taxRate.factor_type === "tasa" && Math.abs(Number(taxRate.rate) - rate) < 0.000001);
  return match?.id ?? null;
}
