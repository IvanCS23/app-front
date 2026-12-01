import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OpenAdminSidebarContext } from "@/app/admin/AdminSidebarContext";
import AdminInvoicesPage from "./page";

vi.mock("@/app/components/layout/Navbar", () => ({
  default: () => null,
}));

afterEach(() => {
  vi.useRealTimers();
});

describe("AdminInvoicesPage", () => {
  it("muestra el toast al confirmar y luego la confirmación de cancelación", async () => {
    vi.useFakeTimers();
    render(
      <OpenAdminSidebarContext.Provider value={() => {}}>
        <AdminInvoicesPage />
      </OpenAdminSidebarContext.Provider>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: "Cancelar factura FAC-2024-0892" }),
    );
    fireEvent.click(
      screen.getByLabelText(/02 · Comprobante emitido con errores sin relación/),
    );
    fireEvent.click(screen.getByRole("checkbox"));
    fireEvent.click(
      screen.getByRole("button", { name: "Confirmar cancelación" }),
    );

    expect(screen.getByRole("status")).toHaveTextContent(
      "Procesando cancelación de la factura FAC-2024-0892...",
    );

    await act(async () => {
      vi.advanceTimersByTime(900);
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "La factura FAC-2024-0892 se canceló correctamente (motivo 02).",
    );
  });
});
