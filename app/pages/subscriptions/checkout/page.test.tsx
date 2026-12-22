import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_URL } from "@/src/config/api";
import { PENDING_CHECKOUT_KEY } from "@/src/services/billing.services";
import SubscriptionCheckoutPage from "./page";

/*
 * Parte 3: "Pagar" llama POST /api/billing/checkout y sale a la URL de
 * Mercado Pago que devuelve el backend. Los datos de la tarjeta se capturan
 * en Mercado Pago, nunca aquí.
 */
vi.mock("@/app/components/layout/AppLayout", () => ({
  default: ({ children }: { children: ReactNode }) => <div data-testid="app-layout">{children}</div>,
}));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));
const auth = vi.hoisted(() => ({ user: null as { role: string; company: { id: number } | null } | null }));
vi.mock("@/src/hooks/useAuth", () => ({ useAuth: () => auth }));
const { navigateTo } = vi.hoisted(() => ({ navigateTo: vi.fn() }));
vi.mock("@/src/services/browserNavigation", () => ({ navigateTo }));

const empresario = {
  code: "empresario", name: "Empresario", type: "package", stamps: 60, unlimited: false,
  price: "210.50", currency: "MXN", plan: "paquete", validity_months: 12, auto_renew: false,
};
const MP_URL = "https://sandbox.mercadopago.com.mx/checkout/v1/redirect?pref_id=pref-1";

let packagesReply: () => Response;
let checkoutReply: () => Response | Promise<Response>;
let posts: { url: string; body: unknown }[];

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

beforeEach(() => {
  navigateTo.mockReset();
  auth.user = { role: "client", company: { id: 7 } };
  localStorage.setItem("api_token", "token-de-prueba");
  sessionStorage.clear();
  window.history.replaceState({}, "", "/pages/subscriptions/checkout?plan=empresario");
  posts = [];
  packagesReply = () => json({ data: [empresario] });
  checkoutReply = () => json({ order_id: 41, checkout_url: MP_URL }, 201);
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    if (url === `${API_URL}/api/billing/packages`) return packagesReply();
    if (url === `${API_URL}/api/billing/checkout` && init?.method === "POST") {
      posts.push({ url, body: JSON.parse(String(init.body)) });
      return checkoutReply();
    }
    throw new Error(`Llamada inesperada: ${url}`);
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

const payButton = () => screen.findByRole("button", { name: /Pagar con Mercado Pago/ });

describe("checkout con Mercado Pago", () => {
  it("muestra el paquete de la API y no pide datos de tarjeta", async () => {
    render(<SubscriptionCheckoutPage />);

    expect(await screen.findByRole("heading", { name: "Paquete Empresario" })).toBeInTheDocument();
    const summary = screen.getByRole("complementary", { name: "Resumen del pedido" });
    expect(summary).toHaveTextContent("60 facturas");
    expect(summary).toHaveTextContent("$210.50 MXN");
    expect(summary).toHaveTextContent("1 año");
    expect(await payButton()).toBeEnabled();
    expect(screen.queryByLabelText("Número de tarjeta")).not.toBeInTheDocument();
    expect(screen.queryByLabelText("CVV")).not.toBeInTheDocument();
    expect(screen.getByText(/capturas tu tarjeta u otro medio de pago en Mercado Pago/)).toBeInTheDocument();
  });

  it("pagar crea el checkout en el backend y lleva a la URL de Mercado Pago una sola vez", async () => {
    let release: (response: Response) => void = () => undefined;
    checkoutReply = () => new Promise<Response>((resolve) => (release = resolve));
    render(<SubscriptionCheckoutPage />);

    const button = await payButton();
    fireEvent.click(button);
    fireEvent.click(button);

    await waitFor(() => expect(posts).toHaveLength(1));
    expect(posts[0].body).toEqual({ package: "empresario" });
    expect(await screen.findByRole("button", { name: /Conectando con Mercado Pago/ })).toBeDisabled();

    release(json({ order_id: 41, checkout_url: MP_URL }, 201));

    await waitFor(() => expect(navigateTo).toHaveBeenCalledWith(MP_URL));
    expect(navigateTo).toHaveBeenCalledTimes(1);
    expect(posts).toHaveLength(1);
    expect(JSON.parse(sessionStorage.getItem(PENDING_CHECKOUT_KEY) ?? "null")).toEqual({ order_id: 41, package: "empresario" });
  });

  it("si el backend rechaza la compra muestra su motivo y no sale de la app", async () => {
    checkoutReply = () =>
      json({ code: "SUBSCRIPTION_PENDING", message: "Alguien de tu empresa ya está contratando la suscripción anual. Espera a que Mercado Pago confirme el pago." }, 409);
    render(<SubscriptionCheckoutPage />);

    fireEvent.click(await payButton());

    expect(await screen.findByRole("alert")).toHaveTextContent("Alguien de tu empresa ya está contratando la suscripción anual.");
    expect(navigateTo).not.toHaveBeenCalled();
    expect(sessionStorage.getItem(PENDING_CHECKOUT_KEY)).toBeNull();
    expect(await payButton()).toBeEnabled();
  });

  it("si Mercado Pago no está disponible lo dice", async () => {
    checkoutReply = () => json({ code: "PAYMENT_PROVIDER_ERROR", message: "No se pudo comunicar con Mercado Pago. Inténtalo de nuevo." }, 503);
    render(<SubscriptionCheckoutPage />);

    fireEvent.click(await payButton());

    expect(await screen.findByRole("alert")).toHaveTextContent("No se pudo comunicar con Mercado Pago.");
    expect(navigateTo).not.toHaveBeenCalled();
  });

  it("otro rol ve el resumen pero no puede pagar", async () => {
    auth.user = { role: "accountant", company: { id: 7 } };
    render(<SubscriptionCheckoutPage />);

    const button = await payButton();
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription("Sólo un usuario cliente de tu empresa puede contratar paquetes.");
    fireEvent.click(button);
    expect(posts).toEqual([]);
  });

  it("con factura pide RFC y razón social antes de ir a pagar", async () => {
    render(<SubscriptionCheckoutPage />);

    fireEvent.click(await screen.findByRole("checkbox", { name: "Requiero factura de esta compra" }));
    fireEvent.click(await payButton());

    expect(screen.getByRole("alert")).toHaveTextContent("Captura RFC y razón social");
    expect(posts).toEqual([]);

    fireEvent.change(screen.getByLabelText("RFC"), { target: { value: "XAXX010101000" } });
    fireEvent.change(screen.getByLabelText("Razón social"), { target: { value: "Empresa de prueba" } });
    fireEvent.click(await payButton());

    await waitFor(() => expect(navigateTo).toHaveBeenCalledWith(MP_URL));
  });

  it("ofrece regresar a planes si la liga no contiene un plan válido", async () => {
    window.history.replaceState({}, "", "/pages/subscriptions/checkout?plan=otro");
    render(<SubscriptionCheckoutPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("No se encontró el paquete");
    expect(screen.getByRole("link", { name: "Ver planes disponibles" })).toHaveAttribute("href", "/pages/subscriptions");
  });

  it("si la API no responde lo dice y permite reintentar", async () => {
    packagesReply = () => json({ message: "Server Error" }, 500);
    render(<SubscriptionCheckoutPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("No pudimos cargar el paquete");
    expect(screen.queryByRole("button", { name: /Pagar/ })).not.toBeInTheDocument();

    packagesReply = () => json({ data: [empresario] });
    fireEvent.click(screen.getByRole("button", { name: "Reintentar" }));
    expect(await screen.findByRole("heading", { name: "Paquete Empresario" })).toBeInTheDocument();
  });
});
