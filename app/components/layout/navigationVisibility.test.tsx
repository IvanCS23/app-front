import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import DashboardFacturaPro from "@/app/pages/dashboard/page";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }), usePathname: () => "/pages/dashboard" }));
vi.mock("@/app/components/layout/AppLayout", () => ({ default: ({ children }: { children: ReactNode }) => <div>{children}</div> }));
vi.mock("@/src/hooks/useAuth", () => ({ useAuth: () => ({ user: null, loading: false, logout: vi.fn() }) }));

/**
 * Fase 6.24: NEXT_PUBLIC_SHOW_DEMO_SCREENS decide si las maquetas aparecen
 * en la navegación. Los destinos sin página nunca son enlaces.
 */
afterEach(() => vi.unstubAllEnvs());

function renderSidebar(activeItem = "facturas") {
  return render(
    <Sidebar isOpenMobile isCollapsed={false} activeItem={activeItem} onCloseMobile={vi.fn()} onToggleCollapse={vi.fn()} onChangeSection={vi.fn()} />,
  );
}

describe.each([
  ["false", false],
  ["true", true],
] as const)("NEXT_PUBLIC_SHOW_DEMO_SCREENS=%s", (value, showDemo) => {
  it("Sidebar: maquetas según la variable; lo real siempre es enlace", () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_DEMO_SCREENS", value);
    renderSidebar();

    expect(screen.getByRole("link", { name: /Consultar/ })).toHaveAttribute("href", "/pages/invoices/consult");

    if (showDemo) {
      const xml = screen.getByRole("link", { name: /Carga XML/ });
      expect(xml).toHaveAttribute("href", "/pages/invoices/xml");
      expect(within(xml).getByText("Demo")).toBeInTheDocument();
      expect(screen.getByRole("link", { name: /Movimientos/ })).toBeInTheDocument();
    } else {
      expect(screen.queryByText("Carga XML")).not.toBeInTheDocument();
      expect(screen.queryByText("Movimientos")).not.toBeInTheDocument();
      expect(screen.queryByText("Demo")).not.toBeInTheDocument();
    }
  });

  it("Sidebar: un destino sin página se muestra como Próximamente y no es enlace", () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_DEMO_SCREENS", value);
    renderSidebar();

    expect(screen.queryByRole("link", { name: /Agregar Addenda/ })).not.toBeInTheDocument();
    const addenda = screen.getByText("Agregar Addenda").closest("[aria-disabled]");
    expect(addenda).toHaveAttribute("aria-disabled", "true");
    expect(within(addenda as HTMLElement).getByText("Próximamente")).toBeInTheDocument();
  });

  it("Sidebar: conserva la navegación habitual y muestra la sección administrativa sin enlaces rotos", async () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_DEMO_SCREENS", value);
    renderSidebar("");

    expect(screen.getByRole("link", { name: /Clientes/ })).toHaveAttribute("href", "/pages/catalogs/clients");

    const adminMenu = screen.getByRole("button", { name: /Administración/ });
    expect(adminMenu).toBeInTheDocument();
    await import("@testing-library/user-event").then(({ default: userEvent }) => userEvent.click(adminMenu));

    expect(screen.getByText("Clientes de la plataforma").closest("[aria-disabled]")).toHaveAttribute("aria-disabled", "true");
    expect(screen.queryByRole("link", { name: /Clientes de la plataforma/ })).not.toBeInTheDocument();
    expect(screen.getByText("No aceptadas por clientes")).toBeInTheDocument();
    expect(screen.getByText("Consumo de planes")).toBeInTheDocument();
    expect(screen.getByText("Historial de clientes")).toBeInTheDocument();
  });

  it("Navbar y Sidebar: 'Nueva venta' lleva al flujo real de ventas (Fase 6.25)", () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_DEMO_SCREENS", value);
    render(<Navbar onOpenSidebar={vi.fn()} isCollapsed={false} />);
    expect(screen.getByRole("link", { name: /Nueva venta/ })).toHaveAttribute("href", "/pages/sales/new");

    renderSidebar("");
    expect(screen.getAllByRole("link", { name: /Nueva venta/ }).map((link) => link.getAttribute("href"))).toContain("/pages/sales/new");
    expect(screen.getByRole("link", { name: /^Ventas/ })).toHaveAttribute("href", "/pages/sales");
  });

  it("Navbar admite el layout administrativo y conserva la búsqueda controlada", () => {
    const onSearchChange = vi.fn();
    vi.stubEnv("NEXT_PUBLIC_SHOW_DEMO_SCREENS", value);
    render(
      <Navbar
        onOpenSidebar={vi.fn()}
        isCollapsed={false}
        isAdminLayout
        searchValue="CFDI"
        onSearchChange={onSearchChange}
      />,
    );

    expect(screen.getByRole("banner")).not.toHaveClass("xl:ml-72");
    const searchInput = screen.getByPlaceholderText(
      "Buscar cliente, factura, producto...",
    );
    expect(searchInput).toHaveValue("CFDI");
    fireEvent.change(searchInput, {
      target: { value: "folio" },
    });
    expect(onSearchChange).toHaveBeenCalledWith("folio");
  });

  it("Dashboard: 'Nueva venta' siempre disponible; lo inexistente deshabilitado", () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_DEMO_SCREENS", value);
    render(<DashboardFacturaPro />);

    expect(screen.getByRole("button", { name: /Añadir Clientes/ })).toBeEnabled();
    expect(screen.getByRole("button", { name: /Nueva Cotización/ })).toBeDisabled();
    expect(screen.getByRole("button", { name: /Importar Datos/ })).toBeDisabled();

    // Fase 6.25: la maqueta de factura se eliminó; ambos accesos son reales.
    const newSale = screen.getAllByRole("button", { name: /Nueva venta/ });
    expect(newSale).toHaveLength(2);
    newSale.forEach((button) => expect(button).toBeEnabled());
    expect(screen.queryByText("Demo")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Nueva Factura/ })).not.toBeInTheDocument();
  });
});
