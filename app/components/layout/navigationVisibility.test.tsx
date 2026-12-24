import { fireEvent, render, screen, within } from "@testing-library/react";
import type { ReactNode } from "react";
import { afterEach, describe, expect, it, vi } from "vitest";
import AdminSidebar from "./AdminSidebar";
import Sidebar from "./Sidebar";
import Navbar from "./Navbar";
import DashboardFacturaPro from "@/app/pages/dashboard/page";

const { push } = vi.hoisted(() => ({ push: vi.fn() }));

vi.mock("next/navigation", () => ({ useRouter: () => ({ push }), usePathname: () => "/pages/dashboard" }));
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

  it("el menú del cliente no muestra Administración; el de /admin sí", () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_DEMO_SCREENS", value);
    const client = renderSidebar("");

    expect(screen.getByRole("link", { name: /Clientes/ })).toHaveAttribute("href", "/pages/catalogs/clients");
    expect(screen.queryByText(/Administración/i)).not.toBeInTheDocument();
    client.container.querySelectorAll("a").forEach((link) => expect(link.getAttribute("href")).not.toMatch(/^\/admin/));
    client.unmount();

    render(<AdminSidebar isOpenMobile />);

    const adminMenu = within(screen.getByRole("complementary", { name: "Navegación de administrador" }));
    expect(adminMenu.getByRole("heading", { name: /Administración/i })).toBeInTheDocument();
    expect(adminMenu.getByRole("button", { name: /Configuración administrativa/ })).toBeInTheDocument();
    expect(adminMenu.getByRole("link", { name: /^Clientes/ })).toHaveAttribute("href", "/admin/clients/catalog");
  });

  it("Navbar ('Nueva Factura') y Sidebar ('Nueva venta'): llevan al flujo real de ventas (Fase 6.25)", () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_DEMO_SCREENS", value);
    render(<Navbar onOpenSidebar={vi.fn()} isCollapsed={false} />);
    expect(screen.getByRole("link", { name: /Nueva Factura/ })).toHaveAttribute("href", "/pages/sales/new");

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
    expect(screen.getByRole("banner")).toHaveClass("bg-[#123B5D]");
    const searchInput = screen.getByPlaceholderText(
      "Buscar cliente, factura, producto...",
    );
    expect(searchInput).toHaveClass("box-login-admin");
    expect(searchInput).toHaveValue("CFDI");
    fireEvent.change(searchInput, {
      target: { value: "folio" },
    });
    expect(onSearchChange).toHaveBeenCalledWith("folio");
  });

  it("Dashboard: cada acceso del Centro de Operaciones lleva a su pantalla real", () => {
    vi.stubEnv("NEXT_PUBLIC_SHOW_DEMO_SCREENS", value);
    render(<DashboardFacturaPro />);

    const cards = [
      ["Tips", "/pages/tips"],
      ["Recursos", "/pages/resources"],
      ["Facturas", "/pages/sales"],
      ["Registrar negocio", "/pages/settings/fiscal"],
      ["Productos", "/pages/catalogs/products"],
      ["Suscripciones", "/pages/subscriptions"],
    ];
    expect(screen.getAllByRole("button")).toHaveLength(cards.length);
    for (const [title, href] of cards) {
      const card = screen.getByRole("heading", { name: title }).closest("button") as HTMLButtonElement;
      expect(card).toBeEnabled();
      fireEvent.click(card);
      expect(push).toHaveBeenLastCalledWith(href);
    }
    expect(screen.queryByText("Demo")).not.toBeInTheDocument();
  });
});
