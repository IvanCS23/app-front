import { act, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";
import { OpenAdminSidebarContext } from "@/app/admin/AdminSidebarContext";
import AdminClientCreatePage from "./page";

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: vi.fn() }),
}));

vi.mock("@/app/components/layout/Navbar", () => ({
  default: () => null,
}));

afterEach(() => {
  vi.useRealTimers();
});

describe("AdminClientCreatePage", () => {
  it("muestra un aviso cuando se intenta enviar el formulario incompleto", () => {
    render(
      <OpenAdminSidebarContext.Provider value={() => {}}>
        <AdminClientCreatePage />
      </OpenAdminSidebarContext.Provider>,
    );

    fireEvent.click(
      screen.getByRole("button", { name: /Registrar y activar cliente/i }),
    );

    expect(screen.getByRole("alert")).toHaveTextContent(
      "Completa los campos obligatorios y revisa el formato de los correos.",
    );
  });

  it("muestra confirmación al enviar el formulario válido", async () => {
    vi.useFakeTimers();
    render(
      <OpenAdminSidebarContext.Provider value={() => {}}>
        <AdminClientCreatePage />
      </OpenAdminSidebarContext.Provider>,
    );

    const form = screen
      .getByRole("button", { name: /Registrar y activar cliente/i })
      .closest("form");
    if (!form) throw new Error("No se encontró el formulario");

    form.querySelectorAll<HTMLInputElement>("input[required]").forEach((input) => {
      fireEvent.change(input, {
        target: {
          value:
            input.type === "email"
              ? "cliente@example.com"
              : input.id === "legalName"
                ? "Cliente de prueba"
                : "dato",
        },
      });
    });

    fireEvent.click(
      screen.getByRole("button", { name: /Registrar y activar cliente/i }),
    );
    await act(async () => {
      vi.advanceTimersByTime(600);
    });

    expect(screen.getByRole("status")).toHaveTextContent(
      "Cliente de prueba se registró y activó correctamente.",
    );
  });
});
