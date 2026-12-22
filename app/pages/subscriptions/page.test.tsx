import { fireEvent, render, screen, waitFor, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_URL } from "@/src/config/api";
import SubscriptionsPage from "./page";

/*
 * Parte 2: los paquetes, su precio y vigencia salen de GET /api/billing/packages;
 * el plan y el saldo actuales, de GET /api/billing/me y GET /api/billing/stamps.
 */
const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: routerPush, back: vi.fn() }) }));
const auth = vi.hoisted(() => ({ user: null as { role: string; company: { id: number } | null } | null }));
vi.mock("@/src/hooks/useAuth", () => ({ useAuth: () => auth }));
vi.mock("@/app/components/layout/AppLayout", () => ({
  default: ({ children }: { children: ReactNode }) => <div data-testid="app-layout">{children}</div>,
}));

type Reply = () => Response | Promise<Response>;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

const pkg = (overrides: Record<string, unknown>) => ({
  type: "package",
  unlimited: false,
  currency: "MXN",
  plan: "paquete",
  validity_months: 12,
  auto_renew: false,
  ...overrides,
});

// Precios distintos a los que tenía el archivo local: así se nota de dónde salen.
const catalog = [
  pkg({ code: "basico", name: "Básico", stamps: 15, price: "75.00" }),
  pkg({ code: "empresario", name: "Empresario", stamps: 60, price: "210.50", validity_months: 6 }),
  pkg({ code: "premium", name: "Premium", type: "subscription", stamps: null, unlimited: true, price: "1800.00", plan: "anual", auto_renew: true }),
];

const noPlan = {
  me: { balance: { unlimited: false, available: 0, subscription_ends_on: null, packages: [] }, subscription: null, orders: [] },
  stamps: {
    stamp_balance: { has_plan: false, unlimited: false, total: 0, used: 0, remaining: 0, alert: null, alert_message: null },
    trial: null,
  },
};

let replies: Record<string, Reply>;
let calls: string[];

beforeEach(() => {
  routerPush.mockReset();
  auth.user = { role: "client", company: { id: 7 } };
  localStorage.setItem("api_token", "token-de-prueba");
  calls = [];
  replies = {
    "GET /api/billing/packages": () => json({ data: catalog }),
    "GET /api/billing/me": () => json(noPlan.me),
    "GET /api/billing/stamps": () => json(noPlan.stamps),
  };
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const call = `${init?.method ?? "GET"} ${url.replace(API_URL, "")}`;
    calls.push(call);
    const reply = replies[call];
    if (!reply) throw new Error(`Llamada inesperada: ${call}`);
    return reply();
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

const plansRegion = () => screen.getByRole("region", { name: "Comparativa de planes y paquetes" });
const findCards = async () => within(await screen.findByRole("region", { name: "Comparativa de planes y paquetes" })).findAllByRole("article");
const currentRegion = () => screen.getByRole("region", { name: "Tu plan actual" });

describe("paquetes desde la API", () => {
  it("muestra nombre, facturas, precio, moneda y vigencia de cada paquete", async () => {
    render(<SubscriptionsPage />);

    const cards = await findCards();
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent("Básico");
    expect(cards[0]).toHaveTextContent("15 facturas");
    expect(cards[0]).toHaveTextContent("$75");
    expect(cards[0]).toHaveTextContent("MXN");
    expect(cards[0]).toHaveTextContent("1 año");
    expect(cards[1]).toHaveTextContent("60 facturas");
    expect(cards[1]).toHaveTextContent("$210.50");
    expect(cards[1]).toHaveTextContent("6 meses");
    expect(cards[2]).toHaveTextContent("Facturas ilimitadas");
    expect(cards[2]).toHaveTextContent("$1,800");
    expect(cards[2]).toHaveTextContent("Plan destacado");
    expect(calls).toContain("GET /api/billing/packages");
  });

  it("muestra la moneda que manda la API", async () => {
    replies["GET /api/billing/packages"] = () => json({ data: [pkg({ code: "basico", name: "Básico", stamps: 1, price: "9.99", currency: "USD" })] });
    render(<SubscriptionsPage />);

    const [card] = await findCards();
    expect(card).toHaveTextContent("1 factura");
    expect(card).not.toHaveTextContent("1 facturas");
    expect(card).toHaveTextContent("$9.99");
    expect(card).toHaveTextContent("USD");
  });

  it("nunca ofrece la Prueba como plan comprable", async () => {
    replies["GET /api/billing/packages"] = () =>
      json({ data: [pkg({ code: "prueba", name: "Prueba", stamps: 3, price: "0.00", is_trial: true }), ...catalog] });
    render(<SubscriptionsPage />);

    const cards = await findCards();
    expect(cards).toHaveLength(3);
    expect(plansRegion()).not.toHaveTextContent("Prueba");
    expect(screen.queryByRole("button", { name: "Elegir plan Prueba" })).not.toBeInTheDocument();
  });

  it("mientras carga lo dice, y no muestra precios inventados", async () => {
    let release: (response: Response) => void = () => undefined;
    replies["GET /api/billing/packages"] = () => new Promise<Response>((resolve) => (release = resolve));
    render(<SubscriptionsPage />);

    expect(await screen.findByText("Cargando paquetes…")).toBeInTheDocument();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
    expect(screen.queryByText(/\$\d/)).not.toBeInTheDocument();

    release(json({ data: catalog }));
    expect(await findCards()).toHaveLength(3);
    expect(screen.queryByText("Cargando paquetes…")).not.toBeInTheDocument();
  });

  it("si la API falla avisa y permite reintentar", async () => {
    let failures = 1;
    replies["GET /api/billing/packages"] = () => (failures-- > 0 ? json({ message: "Server Error" }, 500) : json({ data: catalog }));
    render(<SubscriptionsPage />);

    const alert = await screen.findByRole("alert");
    expect(alert).toHaveTextContent("No pudimos cargar los paquetes.");
    expect(screen.queryAllByRole("article")).toHaveLength(0);

    fireEvent.click(within(alert).getByRole("button", { name: "Reintentar" }));
    expect(await findCards()).toHaveLength(3);
  });

  it("sin paquetes activos muestra el estado vacío", async () => {
    replies["GET /api/billing/packages"] = () => json({ data: [] });
    render(<SubscriptionsPage />);

    expect(await screen.findByText("Por ahora no hay paquetes disponibles.")).toBeInTheDocument();
    expect(screen.queryAllByRole("article")).toHaveLength(0);
  });

  it("permite revisar el paquete y continuar a su checkout", async () => {
    render(<SubscriptionsPage />);

    fireEvent.click(await screen.findByRole("button", { name: "Elegir plan Empresario" }));

    expect(screen.getByRole("heading", { name: "Revisa tu paquete" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Empresario" })).toBeInTheDocument();
    const summary = screen.getByRole("region", { name: "Resumen del paquete" });
    expect(summary).toHaveTextContent("60 facturas");
    expect(summary).toHaveTextContent("6 meses");
    expect(summary).toHaveTextContent("$210.50");

    fireEvent.click(screen.getByRole("button", { name: "Continuar al pago" }));
    expect(routerPush).toHaveBeenCalledWith("/pages/subscriptions/checkout?plan=empresario");
  });
});

describe("plan y saldo actuales", () => {
  it("sin plan contratado lo dice", async () => {
    render(<SubscriptionsPage />);

    await waitFor(() => expect(currentRegion()).toHaveTextContent("Sin plan contratado"));
    expect(currentRegion()).toHaveTextContent("Sin facturas disponibles");
    expect(calls).toEqual(expect.arrayContaining(["GET /api/billing/me", "GET /api/billing/stamps"]));
  });

  it("muestra los paquetes vigentes y el saldo de la empresa", async () => {
    replies["GET /api/billing/me"] = () =>
      json({
        ...noPlan.me,
        balance: {
          unlimited: false,
          available: 42,
          subscription_ends_on: null,
          packages: [{ id: 5, package: "Empresario", remaining: 42, total: 60, end_date: "2027-06-30" }],
        },
      });
    replies["GET /api/billing/stamps"] = () =>
      json({
        ...noPlan.stamps,
        stamp_balance: { has_plan: true, unlimited: false, total: 60, used: 18, remaining: 42, alert: null, alert_message: null },
      });
    render(<SubscriptionsPage />);

    await waitFor(() => expect(currentRegion()).toHaveTextContent("Empresario"));
    expect(currentRegion()).toHaveTextContent("42 de 60 facturas");
    expect(currentRegion()).toHaveTextContent("30/06/2027");
    expect(currentRegion()).toHaveTextContent("Te quedan 42 de 60 facturas");
  });

  it("con suscripción muestra su vigencia y facturas ilimitadas", async () => {
    replies["GET /api/billing/me"] = () =>
      json({
        ...noPlan.me,
        balance: { unlimited: true, available: null, subscription_ends_on: "2027-12-01", packages: [] },
        subscription: { id: 3, package: "Premium", status: "active", start_date: "2026-12-01", end_date: "2027-12-01", auto_renew: true, auto_renew_can_be_disabled_until: "2027-11-01" },
      });
    replies["GET /api/billing/stamps"] = () =>
      json({ ...noPlan.stamps, stamp_balance: { has_plan: true, unlimited: true, total: 0, used: 4, remaining: 0, alert: null, alert_message: null } });
    render(<SubscriptionsPage />);

    await waitFor(() => expect(currentRegion()).toHaveTextContent("Premium"));
    expect(currentRegion()).toHaveTextContent("vigente hasta el 01/12/2027");
    expect(currentRegion()).toHaveTextContent("Facturas ilimitadas");
  });

  it("muestra el aviso de saldo que manda la API", async () => {
    replies["GET /api/billing/stamps"] = () =>
      json({
        ...noPlan.stamps,
        stamp_balance: { has_plan: true, unlimited: false, total: 10, used: 9, remaining: 1, alert: "low", alert_message: "Te queda 1 factura." },
      });
    render(<SubscriptionsPage />);

    await waitFor(() => expect(currentRegion()).toHaveTextContent("Te queda 1 factura."));
  });

  it("si no se puede leer el plan lo dice sin ocultar los paquetes", async () => {
    replies["GET /api/billing/me"] = () => json({ message: "Server Error" }, 500);
    render(<SubscriptionsPage />);

    await waitFor(() => expect(currentRegion()).toHaveTextContent("No pudimos leer tu plan y saldo."));
    expect(await findCards()).toHaveLength(3);
  });

  it("cualquier rol de la empresa ve el plan de la empresa", async () => {
    auth.user = { role: "accountant", company: { id: 7 } };
    replies["GET /api/billing/me"] = () =>
      json({
        ...noPlan.me,
        subscription: { id: 3, package: "Premium", status: "active", start_date: "2026-12-01", end_date: "2027-12-01", auto_renew: true, auto_renew_can_be_disabled_until: "2027-11-24" },
      });
    render(<SubscriptionsPage />);

    await waitFor(() => expect(currentRegion()).toHaveTextContent("Premium"));
    expect(currentRegion()).toHaveTextContent("vigente hasta el 01/12/2027");
  });

  it("sin empresa no consulta el plan", async () => {
    auth.user = null;
    render(<SubscriptionsPage />);

    expect(await findCards()).toHaveLength(3);
    expect(screen.queryByRole("region", { name: "Tu plan actual" })).not.toBeInTheDocument();
    expect(calls).toEqual(["GET /api/billing/packages"]);
  });

  it("con suscripción en espera de pago lo dice", async () => {
    replies["GET /api/billing/me"] = () =>
      json({
        ...noPlan.me,
        subscription: { id: 3, package: "Premium", status: "pending", start_date: null, end_date: null, auto_renew: true, auto_renew_can_be_disabled_until: null },
      });
    render(<SubscriptionsPage />);

    await waitFor(() => expect(currentRegion()).toHaveTextContent("Premium · pago pendiente"));
  });
});
