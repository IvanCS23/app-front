import { fireEvent, render, screen, within } from "@testing-library/react";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminClientsCatalogPage from "./page";

const { routerPush } = vi.hoisted(() => ({ routerPush: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: routerPush }) }));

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
    expect(within(table).getByText("Comercial del Centro, S.A. de C.V.")).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: "Página siguiente" }));

    expect(within(table).getByText("Servicios Industriales del Norte, S.A. de C.V.")).toBeInTheDocument();
    expect(within(table).queryByText("Comercial del Centro, S.A. de C.V.")).not.toBeInTheDocument();

    fireEvent.change(screen.getByRole("combobox", { name: "Registros por página" }), {
      target: { value: "25" },
    });
    // 20 clientes de muestra y el encabezado.
    expect(within(table).getAllByRole("row")).toHaveLength(21);
  });

  it("opens the edit page and deactivates sample clients locally; row actions are icon-only", () => {
    render(<AdminClientsCatalogPage />);

    const editButton = screen.getByRole("button", {
      name: "Editar Comercial del Centro, S.A. de C.V.",
    });
    expect(editButton).toHaveTextContent(/^$/);
    fireEvent.click(editButton);
    expect(routerPush).toHaveBeenCalledWith("/admin/clients/edit");

    const deactivateButton = screen.getByRole("button", {
      name: "Desactivar Logística del Pacífico, S.A. de C.V.",
    });
    expect(deactivateButton).toHaveTextContent(/^$/);
    fireEvent.click(deactivateButton);

    const dialog = within(screen.getByRole("dialog", { name: "¿Dar de baja a este cliente?" }));
    const confirm = dialog.getByRole("button", { name: "Confirmar baja lógica" });
    expect(confirm).toBeDisabled();
    fireEvent.change(dialog.getByLabelText(/Motivo de la desactivación/), { target: { value: "contrato" } });
    fireEvent.change(dialog.getByLabelText(/Notas/), { target: { value: "Fin de contrato" } });
    fireEvent.click(dialog.getByRole("checkbox"));
    fireEvent.click(confirm);

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    const row = screen.getByText("Logística del Pacífico, S.A. de C.V.").closest("tr") as HTMLElement;
    expect(within(row).getByText("Inactivo")).toBeInTheDocument();
    expect(deactivateButton).toBeDisabled();
  });

  it("opens the registration page to add a client", () => {
    render(<AdminClientsCatalogPage />);

    fireEvent.click(screen.getByRole("button", { name: "Registrar cliente" }));

    expect(routerPush).toHaveBeenCalledWith("/admin/clients/create");
  });
});
