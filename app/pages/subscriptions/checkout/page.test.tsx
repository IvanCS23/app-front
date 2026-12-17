import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import type { ReactNode } from "react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import SubscriptionCheckoutPage from "./page";

vi.mock("@/app/components/layout/AppLayout", () => ({
  default: ({ children }: { children: ReactNode }) => <div data-testid="app-layout">{children}</div>,
}));
vi.mock("next/link", () => ({
  default: ({ href, children }: { href: string; children: ReactNode }) => <a href={href}>{children}</a>,
}));
const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }));
vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: routerPush }),
  useSearchParams: () => new URLSearchParams(window.location.search),
}));

/** El pago simulado tarda 1.2 s y luego navega una sola vez. */
async function expectConfirmation() {
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
  await waitFor(() => expect(routerPush).toHaveBeenCalledWith("/pages/subscriptions/success?plan=empresario"), { timeout: 3000 });
  expect(routerPush).toHaveBeenCalledTimes(1);
}

describe("checkout de suscripciones", () => {
  beforeEach(() => {
    routerPush.mockReset();
    window.history.replaceState({}, "", "/pages/subscriptions/checkout?plan=empresario");
  });

  it("avisa si faltan datos y, con datos de prueba, lleva a la confirmación sin cobrar", async () => {
    render(<SubscriptionCheckoutPage />);

    expect(await screen.findByRole("heading", { name: "Paquete Empresario" })).toBeInTheDocument();
    const summary = screen.getByRole("complementary", { name: "Resumen del pedido" });
    expect(summary).toHaveTextContent("50 facturas");
    expect(summary).toHaveTextContent("$180 MXN");
    const payButton = screen.getByRole("button", { name: /Pagar en línea/ });
    expect(payButton).toBeEnabled();

    fireEvent.click(payButton);
    expect(screen.getByRole("alert")).toHaveTextContent("Completa los campos obligatorios");

    fireEvent.change(screen.getByLabelText("Número de tarjeta"), { target: { value: "4111111111111111" } });
    fireEvent.change(screen.getByLabelText("Nombre del titular"), { target: { value: "Usuario de prueba" } });
    fireEvent.change(screen.getByLabelText("Fecha de expiración"), { target: { value: "12/30" } });
    fireEvent.change(screen.getByLabelText("CVV"), { target: { value: "123" } });
    expect(screen.getByText("Modo de prueba: no se enviarán datos ni se realizará ningún cargo.")).toBeInTheDocument();
    fireEvent.click(payButton);
    await expectConfirmation();
  });

  it("muestra campos de tarjeta, Visa/Mastercard y datos opcionales de factura", async () => {
    render(<SubscriptionCheckoutPage />);

    expect(await screen.findByLabelText("Número de tarjeta")).toBeInTheDocument();
    expect(screen.getByLabelText("Nombre del titular")).toBeInTheDocument();
    expect(screen.getByLabelText("Fecha de expiración")).toBeInTheDocument();
    expect(screen.getByLabelText("CVV")).toBeInTheDocument();
    expect(screen.getByText("VISA")).toBeInTheDocument();
    expect(screen.getByLabelText("Mastercard")).toBeInTheDocument();
    expect(screen.getByText("Captura datos de prueba; no se procesarán cargos.")).toBeInTheDocument();
    expect(screen.queryByRole("tab", { name: /Transferencia|Efectivo|SPEI/ })).not.toBeInTheDocument();

    fireEvent.click(screen.getByRole("checkbox", { name: "Requiero factura de esta compra" }));
    expect(screen.getByLabelText("RFC")).toBeInTheDocument();
    expect(screen.getByLabelText("Razón social")).toBeInTheDocument();
    expect(screen.getByText("Esta vista todavía no envía ni guarda los datos de facturación.")).toBeInTheDocument();

    fireEvent.change(screen.getByLabelText("Número de tarjeta"), { target: { value: "4111111111111111" } });
    fireEvent.change(screen.getByLabelText("Nombre del titular"), { target: { value: "Usuario de prueba" } });
    fireEvent.change(screen.getByLabelText("Fecha de expiración"), { target: { value: "12/30" } });
    fireEvent.change(screen.getByLabelText("CVV"), { target: { value: "123" } });
    fireEvent.click(screen.getByRole("button", { name: /Pagar en línea/ }));
    expect(screen.getByRole("alert")).toHaveTextContent("Completa los campos obligatorios");

    fireEvent.change(screen.getByLabelText("RFC"), { target: { value: "XAXX010101000" } });
    fireEvent.change(screen.getByLabelText("Razón social"), { target: { value: "Empresa de prueba" } });
    fireEvent.click(screen.getByRole("button", { name: /Pagar en línea/ }));
    await expectConfirmation();

    fireEvent.click(screen.getByRole("tab", { name: /Mercado Pago/ }));
    expect(screen.getByRole("tabpanel")).toHaveTextContent("Pago con Mercado Pago");
    expect(screen.getByText("mercado pago")).toBeInTheDocument();
    expect(screen.queryByLabelText("Número de tarjeta")).not.toBeInTheDocument();
  });

  it("ofrece regresar a planes si la liga no contiene un plan válido", async () => {
    window.history.replaceState({}, "", "/pages/subscriptions/checkout?plan=otro");
    render(<SubscriptionCheckoutPage />);

    expect(await screen.findByRole("alert")).toHaveTextContent("No se encontró el paquete");
    expect(screen.getByRole("link", { name: "Ver planes disponibles" })).toHaveAttribute("href", "/pages/subscriptions");
  });
});
