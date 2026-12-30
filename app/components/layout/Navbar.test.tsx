import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import Navbar from "./Navbar";
import { getBillingMe, type BillingMe } from "@/src/services/billing.services";

/* El plan del menú de usuario sale de GET /api/billing/me, no de company.plan. */
const auth = vi.hoisted(() => ({
  user: null as { name: string; company: { id: number; rfc: string; plan: null } | null } | null,
  loading: false,
  logout: vi.fn(),
}));
vi.mock("@/src/hooks/useAuth", () => ({ useAuth: () => auth }));
vi.mock("@/src/services/billing.services", async (original) => ({
  ...(await original<typeof import("@/src/services/billing.services")>()),
  getBillingMe: vi.fn(),
}));

const pack = (id: number, name: string) => ({ id, package: name, remaining: 5, total: 10, end_date: "2027-12-27" });

function me(status: string | null, packages: BillingMe["balance"]["packages"] = []): BillingMe {
  return {
    balance: { unlimited: status === "active", available: null, subscription_ends_on: null, packages },
    subscription: status
      ? { id: 1, package: "Premium", status, start_date: null, end_date: null, auto_renew: true, auto_renew_can_be_disabled_until: null }
      : null,
    orders: [],
  };
}

const toggleMenu = () => fireEvent.click(screen.getByRole("button", { name: /Ana López/ }));
const planRow = () => screen.getByText("Plan:").parentElement;

function openMenu() {
  render(<Navbar onOpenSidebar={vi.fn()} isCollapsed={false} />);
  toggleMenu();
}

beforeEach(() => {
  auth.user = { name: "Ana López", company: { id: 4, rfc: "AAA010101AAA", plan: null } };
  vi.mocked(getBillingMe).mockReset();
});

describe("plan en el menú de usuario", () => {
  it("muestra la suscripción activa aunque también haya paquetes", async () => {
    vi.mocked(getBillingMe).mockResolvedValue(me("active", [pack(1, "Básico")]));
    openMenu();
    expect(planRow()).toHaveTextContent("Cargando…");
    await waitFor(() => expect(planRow()).toHaveTextContent(/^Plan:Premium$/));
  });

  it("sin suscripción activa muestra los paquetes vigentes, sin repetir", async () => {
    vi.mocked(getBillingMe).mockResolvedValue(me("pending", [pack(1, "Básico"), pack(2, "Empresario"), pack(3, "Empresario")]));
    openMenu();
    await waitFor(() => expect(planRow()).toHaveTextContent(/^Plan:Básico, Empresario$/));
  });

  it("sin nada contratado dice Sin plan", async () => {
    vi.mocked(getBillingMe).mockResolvedValue(me(null));
    openMenu();
    await waitFor(() => expect(planRow()).toHaveTextContent("Sin plan"));
  });

  it("si falla la lectura no afirma que no hay plan", async () => {
    vi.mocked(getBillingMe).mockRejectedValue(new Error("500"));
    openMenu();
    await waitFor(() => expect(planRow()).toHaveTextContent("No disponible"));
  });

  it("consulta sólo al abrir el menú, y de nuevo en cada apertura", async () => {
    vi.mocked(getBillingMe).mockResolvedValueOnce(me(null)).mockResolvedValueOnce(me("active"));
    render(<Navbar onOpenSidebar={vi.fn()} isCollapsed={false} />);
    expect(getBillingMe).not.toHaveBeenCalled();
    toggleMenu();
    await waitFor(() => expect(planRow()).toHaveTextContent("Sin plan"));
    toggleMenu();
    toggleMenu();
    await waitFor(() => expect(planRow()).toHaveTextContent("Premium"));
  });

  it("sin empresa no consulta", () => {
    auth.user = { name: "Ana López", company: null };
    openMenu();
    expect(planRow()).toHaveTextContent("Sin plan");
    expect(getBillingMe).not.toHaveBeenCalled();
  });
});
