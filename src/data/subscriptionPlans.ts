export type SubscriptionPlanId = "basico" | "empresario" | "premium";

export type SubscriptionPlan = {
  id: SubscriptionPlanId;
  name: string;
  invoices: string;
  price: number;
  type: string;
  featured?: boolean;
};

export const subscriptionPlans: SubscriptionPlan[] = [
  { id: "basico", name: "Básico", invoices: "10 facturas", price: 50, type: "Paquete" },
  { id: "empresario", name: "Empresario", invoices: "50 facturas", price: 180, type: "Paquete" },
  { id: "premium", name: "Premium", invoices: "Facturas ilimitadas", price: 1500, type: "Anual", featured: true },
];

export function formatSubscriptionPrice(price: number) {
  return new Intl.NumberFormat("es-MX").format(price);
}
