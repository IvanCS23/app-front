import { fireEvent, render, screen } from "@testing-library/react";
import type { ReactNode } from "react";
import { describe, expect, it, vi } from "vitest";
import SubscriptionsPage from "./page";

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: routerPush }) }));
vi.mock("@/src/hooks/useAuth", () => ({ useAuth: () => ({ user: null }) }));
vi.mock("@/app/components/layout/AppLayout", () => ({
  default: ({ children }: { children: ReactNode }) => <div data-testid="app-layout">{children}</div>,
}));

describe("pantalla de paquetes para clientes", () => {
  it("muestra los tres paquetes, sus límites y precios", () => {
    render(<SubscriptionsPage />);

    expect(screen.getByTestId("app-layout")).toBeInTheDocument();
    const cards = screen.getAllByRole("article");
    expect(cards).toHaveLength(3);
    expect(cards[0]).toHaveTextContent("10 facturas");
    expect(cards[0]).toHaveTextContent("$50");
    expect(cards[1]).toHaveTextContent("50 facturas");
    expect(cards[1]).toHaveTextContent("$180");
    expect(cards[2]).toHaveTextContent("Facturas ilimitadas");
    expect(cards[2]).toHaveTextContent("$1,500");
  });

  it("permite revisar el paquete y continuar a su checkout", () => {
    render(<SubscriptionsPage />);

    fireEvent.click(screen.getByRole("button", { name: "Elegir plan Empresario" }));

    expect(screen.getByRole("heading", { name: "Revisa tu paquete" })).toBeInTheDocument();
    expect(screen.getByRole("heading", { name: "Empresario" })).toBeInTheDocument();
    const summary = screen.getByRole("region", { name: "Resumen del paquete" });
    expect(summary).toHaveTextContent("50 facturas");
    expect(summary).toHaveTextContent("$180");

    fireEvent.click(screen.getByRole("button", { name: "Continuar al pago" }));
    expect(routerPush).toHaveBeenCalledWith("/pages/subscriptions/checkout?plan=empresario");
  });
});
