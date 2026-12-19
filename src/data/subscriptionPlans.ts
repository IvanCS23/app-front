import type { BillingPackage } from "@/src/services/billing.services";

/**
 * Presentación de los paquetes. Nombre, facturas, precio, moneda y vigencia
 * salen de GET /api/billing/packages; aquí sólo queda lo visual, por `code`.
 */
const planPresentation: Record<string, { featured?: boolean }> = {
  premium: { featured: true },
};

export function isFeaturedPlan(plan: Pick<BillingPackage, "code">): boolean {
  return planPresentation[plan.code]?.featured === true;
}

/** "Facturas ilimitadas", "1 factura", "50 facturas". */
export function formatPlanInvoices(plan: Pick<BillingPackage, "stamps">): string {
  if (plan.stamps === null) return "Facturas ilimitadas";

  return plan.stamps === 1 ? "1 factura" : `${plan.stamps} facturas`;
}

/** "1 año", "2 años", "1 mes", "6 meses". */
export function formatPlanValidity(plan: Pick<BillingPackage, "validity_months">): string {
  const months = plan.validity_months;
  if (months > 0 && months % 12 === 0) {
    const years = months / 12;
    return years === 1 ? "1 año" : `${years} años`;
  }

  return months === 1 ? "1 mes" : `${months} meses`;
}

/** "paquete" → "Paquete", "anual" → "Anual". */
export function formatPlanKind(plan: Pick<BillingPackage, "plan">): string {
  const kind = plan.plan.trim();

  return kind === "" ? "" : kind.charAt(0).toLocaleUpperCase("es-MX") + kind.slice(1);
}

/** "1,500", "210.50": sin centavos si son cero. */
export function formatSubscriptionPrice(price: string | number): string {
  const amount = Number(price);
  if (!Number.isFinite(amount)) return String(price);

  return new Intl.NumberFormat("es-MX", {
    minimumFractionDigits: Number.isInteger(amount) ? 0 : 2,
    maximumFractionDigits: 2,
  }).format(amount);
}

/** "2027-06-30" → "30/06/2027". */
export function formatPlanDate(value: string): string {
  const [year, month, day] = value.slice(0, 10).split("-");

  return year && month && day ? `${day}/${month}/${year}` : value;
}
