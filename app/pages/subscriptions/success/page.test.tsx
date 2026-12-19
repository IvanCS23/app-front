import { act, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_URL } from "@/src/config/api";
import { PENDING_CHECKOUT_KEY, savePendingCheckout } from "@/src/services/billing.services";
import SubscriptionSuccessPage from "./page";

/*
 * Parte 3: regreso de Mercado Pago. Nunca da nada por pagado con los
 * parámetros de la URL; consulta la orden en GET /api/billing/me cada 3 s
 * hasta 60 s. Sólo el webhook activa.
 */
vi.mock("@/app/components/layout/AppLayout", () => ({
  default: ({ children }: { children: ReactNode }) => <div>{children}</div>,
}));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));

const order = (status: string) => ({
  id: 41, package: "Empresario", kind: "package", status, amount: "180.00", currency: "MXN", paid_at: null, created_at: "2026-12-17T12:00:00-06:00",
});
const me = (orders: unknown[]) => ({
  balance: { unlimited: false, available: 0, subscription_ends_on: null, packages: [] },
  subscription: null,
  orders,
});

let replies: (() => Response)[];
let meCalls: number;

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

/** Avanza el reloj y deja que terminen las peticiones pendientes. */
async function advance(ms: number) {
  await act(async () => {
    await vi.advanceTimersByTimeAsync(ms);
  });
}

beforeEach(() => {
  vi.useFakeTimers();
  localStorage.setItem("api_token", "token-de-prueba");
  sessionStorage.clear();
  savePendingCheckout({ order_id: 41, package: "empresario" });
  // Lo que agrega Mercado Pago al regresar: aquí no cuenta para nada.
  window.history.replaceState({}, "", "/pages/subscriptions/success?collection_status=approved&status=approved&external_reference=order:41");
  meCalls = 0;
  replies = [];
  vi.stubGlobal("fetch", vi.fn(async (url: string) => {
    if (url !== `${API_URL}/api/billing/me`) throw new Error(`Llamada inesperada: ${url}`);
    const reply = replies[meCalls] ?? replies.at(-1);
    meCalls++;
    if (!reply) throw new Error("Sin respuesta preparada");
    return reply();
  }));
});

afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
  localStorage.clear();
  sessionStorage.clear();
});

describe("regreso de Mercado Pago", () => {
  it("aunque la URL diga approved, espera al backend y confirma cuando la orden queda pagada", async () => {
    replies = [() => json(me([order("pending")])), () => json(me([order("pending")])), () => json(me([order("paid")]))];
    render(<SubscriptionSuccessPage />);
    await advance(0);

    expect(screen.getByRole("status")).toHaveTextContent("Estamos confirmando tu pago");
    expect(screen.queryByText(/Pago confirmado/)).not.toBeInTheDocument();

    await advance(3000);
    expect(screen.queryByText(/Pago confirmado/)).not.toBeInTheDocument();

    await advance(3000);
    expect(screen.getByRole("heading", { name: "Pago confirmado" })).toBeInTheDocument();
    expect(screen.getByText("Empresario")).toBeInTheDocument();
    expect(screen.getByText("$180 MXN")).toBeInTheDocument();
    expect(meCalls).toBe(3);
    expect(sessionStorage.getItem(PENDING_CHECKOUT_KEY)).toBeNull();

    // Ya no sigue consultando.
    await advance(9000);
    expect(meCalls).toBe(3);
  });

  it("si en 60 s no llega la confirmación dice que el pago está en proceso y deja de consultar", async () => {
    replies = [() => json(me([order("pending")]))];
    render(<SubscriptionSuccessPage />);
    await advance(0);

    await advance(57000);
    expect(screen.getByRole("status")).toHaveTextContent("Estamos confirmando tu pago");

    await advance(3000);
    expect(screen.getByRole("heading", { name: "Tu pago está en proceso" })).toBeInTheDocument();
    expect(screen.getByText(/OXXO o por SPEI puede tardar días/)).toBeInTheDocument();
    expect(screen.queryByText(/Pago confirmado/)).not.toBeInTheDocument();
    // Una consulta al llegar y una cada 3 s durante 60 s.
    expect(meCalls).toBe(21);

    await advance(30000);
    expect(meCalls).toBe(21);
    // La compra sigue pendiente: si vuelve a esta página, la sigue buscando.
    expect(sessionStorage.getItem(PENDING_CHECKOUT_KEY)).not.toBeNull();
  });

  it("si Mercado Pago rechazó el pago lo dice sin activar nada", async () => {
    replies = [() => json(me([order("failed")]))];
    render(<SubscriptionSuccessPage />);
    await advance(0);

    expect(screen.getByRole("heading", { name: "El pago no se completó" })).toBeInTheDocument();
    expect(screen.getByRole("link", { name: /Ver mi plan/ })).toHaveAttribute("href", "/pages/subscriptions");
  });

  it("un error de red no detiene la espera", async () => {
    replies = [() => json({ message: "Server Error" }, 500), () => json(me([order("paid")]))];
    render(<SubscriptionSuccessPage />);
    await advance(0);

    expect(screen.getByRole("status")).toHaveTextContent("Estamos confirmando tu pago");

    await advance(3000);
    expect(screen.getByRole("heading", { name: "Pago confirmado" })).toBeInTheDocument();
  });

  it("sin una compra iniciada en esta pestaña no consulta ni muestra nada pagado", async () => {
    sessionStorage.clear();
    render(<SubscriptionSuccessPage />);
    await advance(3000);

    expect(screen.getByRole("heading", { name: "No encontramos una compra en curso" })).toBeInTheDocument();
    expect(meCalls).toBe(0);
  });
});
