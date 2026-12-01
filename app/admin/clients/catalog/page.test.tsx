import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminClientsCatalogPage from "./page";

vi.mock("@/app/admin/AdminSidebarContext", () => ({
  useOpenAdminSidebar: () => vi.fn(),
}));

vi.mock("@/app/components/layout/Navbar", () => ({
  default: () => null,
}));

describe("AdminClientsCatalogPage demo interactions", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("filters sample clients and paginates the visible rows", () => {
    render(<AdminClientsCatalogPage />);

    const table = screen.getByRole("table");
    const search = screen.getByRole("searchbox", { name: "Buscar clientes" });
    fireEvent.change(search, { target: { value: "Logística" } });

    expect(within(table).getByText("Logística del Pacífico, S.A. de C.V.")).toBeInTheDocument();
    expect(within(table).queryByText("Comercial del Centro, S.A. de C.V.")).not.toBeInTheDocument();

    fireEvent.change(search, { target: { value: "" } });
    fireEvent.change(screen.getByRole("combobox", { name: "Registros por página" }), {
      target: { value: "3" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Página siguiente" }));

    expect(within(table).getByText("Tecnología Avanzada del Norte, S.A. de C.V.")).toBeInTheDocument();
    expect(within(table).queryByText("Comercial del Centro, S.A. de C.V.")).not.toBeInTheDocument();
  });

  it("edits and deletes sample clients locally; row actions are icon-only", () => {
    render(<AdminClientsCatalogPage />);

    const editButton = screen.getByRole("button", {
      name: "Editar Comercial del Centro, S.A. de C.V.",
    });
    expect(editButton).toHaveTextContent(/^$/);
    fireEvent.click(editButton);

    fireEvent.change(screen.getByRole("textbox", { name: "Razón social" }), {
      target: { value: "Empresa editada de prueba" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar en esta vista" }));
    expect(screen.getByText("Empresa editada de prueba")).toBeInTheDocument();

    fireEvent.click(
      screen.getByRole("button", { name: "Eliminar Logística del Pacífico, S.A. de C.V." }),
    );
    fireEvent.click(screen.getByRole("button", { name: "Eliminar de la vista" }));

    expect(screen.queryByText("Logística del Pacífico, S.A. de C.V.")).not.toBeInTheDocument();
    expect(screen.getByText("Empresa editada de prueba")).toBeInTheDocument();
  });

  it("adds a sample client locally", () => {
    render(<AdminClientsCatalogPage />);

    fireEvent.click(screen.getByRole("button", { name: "Registrar cliente" }));
    fireEvent.change(screen.getByRole("textbox", { name: "Razón social" }), {
      target: { value: "Nuevo cliente de prueba" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "RFC" }), {
      target: { value: "NCP060606FFF" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Contacto" }), {
      target: { value: "Contacto de prueba" },
    });
    fireEvent.change(screen.getByRole("textbox", { name: "Correo" }), {
      target: { value: "contacto@example.test" },
    });
    fireEvent.click(screen.getByRole("button", { name: "Guardar en esta vista" }));

    expect(screen.getByText("Nuevo cliente de prueba")).toBeInTheDocument();
    expect(
      within(screen.getByRole("region", { name: "Indicadores de clientes" })).getByText("21"),
    ).toBeInTheDocument();
  });
});
