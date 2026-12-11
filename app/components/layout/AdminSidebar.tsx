"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import {
  BarChart3,
  Building2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  CreditCard,
  FileText,
  History,
  Lightbulb,
  LayoutDashboard,
  BookOpen,
  Package,
  Receipt,
  Settings,
  ShieldCheck,
  ShoppingCart,
  Users,
  X,
  type LucideIcon,
} from "lucide-react";

type AdminSidebarProps = {
  isOpenMobile?: boolean;
  isCollapsed?: boolean;
  onCloseMobile?: () => void;
  onToggleCollapse?: () => void;
};

type SidebarLink = {
  label: string;
  href: string;
};

type SidebarItem = {
  label: string;
  icon: LucideIcon;
  href?: string;
  children?: SidebarLink[];
};

type SidebarGroup = {
  label: string;
  items: SidebarItem[];
};

const menuGroups: SidebarGroup[] = [
  {
    label: "GENERAL",
    items: [
      { label: "Inicio", icon: LayoutDashboard, href: "/admin/panel" },
    ],
  },
  {
    label: "PLATAFORMA",
    items: [
      { label: "Clientes", icon: Building2, href: "/admin/clients/catalog" },
      { label: "Usuarios", icon: Users, href: "/admin/usuarios" },
      { label: "Tips", icon: Lightbulb, href: "/admin/tips" },
      { label: "Recursos", icon: BookOpen, href: "/admin/resources" },
      {
        label: "Facturas y CFDI",
        icon: Receipt,
        children: [
          { label: "Todos los CFDI", href: "/admin/invoices" },
          { label: "Emitidas", href: "/admin/cfdi/emitidas" },
          { label: "Canceladas", href: "/admin/cfdi/canceladas" },
          { label: "No aceptadas por clientes", href: "/admin/cfdi/no-aceptadas" },
        ],
      },
      { label: "Historial de clientes", icon: History, href: "/admin/historial" },
    ],
  },
  {
    label: "REPORTES",
    items: [
      {
        label: "Reportes de plataforma",
        icon: BarChart3,
        children: [
          { label: "Facturación", href: "/admin/reportes/facturacion" },
          { label: "Consumo de planes", href: "/admin/reportes/consumo" },
          { label: "Clientes destacados", href: "/admin/reportes/clientes" },
        ],
      },
      {
        label: "Planes y suscripciones",
        icon: CreditCard,
        children: [
          { label: "Planes", href: "/admin/planes" },
          { label: "Suscripciones", href: "/admin/suscripciones" },
        ],
      },
    ],
  },
  {
    label: "MI EMPRESA",
    items: [
      { label: "Nueva venta", icon: ShoppingCart, href: "/pages/sales/new" },
      { label: "Ventas", icon: FileText, href: "/pages/sales" },
      { label: "Mis facturas", icon: Receipt, href: "/admin/invoices/" },
      { label: "Productos", icon: Package, href: "/pages/catalogs/products" },
    ],
  },
  {
    label: "ADMINISTRACIÓN",
    items: [
      {
        label: "Configuración administrativa",
        icon: Settings,
        children: [
          { label: "Estatus de clientes", href: "/admin/configuracion/estatus-clientes" },
          { label: "Roles y permisos", href: "/admin/configuracion/roles" },
          { label: "Registro de cambios", href: "/admin/configuracion/auditoria" },
        ],
      },
      { label: "Seguridad", icon: ShieldCheck, href: "/admin/configuracion/seguridad" },
    ],
  },
];

export default function AdminSidebar({
  isOpenMobile = false,
  isCollapsed = false,
  onCloseMobile = () => {},
  onToggleCollapse = () => {},
}: AdminSidebarProps) {
  const pathname = usePathname();
  const [expandedItem, setExpandedItem] = useState<string | null>(null);

  const isActive = (href: string) =>
    pathname === href || (href !== "/admin" && pathname.startsWith(`${href}/`));

  const activeSubmenu = menuGroups
    .flatMap((group) => group.items)
    .find((item) => item.children?.some((child) => isActive(child.href)))?.label ?? null;

  useEffect(() => {
    setExpandedItem(activeSubmenu);
  }, [activeSubmenu]);

  return (
    <>
      {isOpenMobile && (
        <button
          type="button"
          aria-label="Cerrar menú"
          className="fixed inset-0 z-40 bg-black/50 sm:hidden"
          onClick={onCloseMobile}
        />
      )}

      <aside
        aria-label="Navegación de administrador"
        style={{ width: "var(--admin-sidebar-width, 18rem)" }}
        className={`fixed left-0 top-0 z-50 flex h-screen flex-col border-r border-gray-200 bg-white shadow-sm transition-all duration-300 ${
          isOpenMobile ? "translate-x-0" : "-translate-x-full"
        } xl:translate-x-0`}
      >
        <div
          className={`flex h-[73px] shrink-0 items-center border-b border-gray-100 ${
            isCollapsed ? "justify-center px-4" : "gap-3 px-5"
          }`}
        >
          <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-blue-700 text-xs font-bold text-white">
            AD
          </div>
          {!isCollapsed && (
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold text-gray-800">
                Administración
              </p>
              <p className="mt-0.5 truncate text-xs text-gray-400">
                Panel de plataforma
              </p>
            </div>
          )}
          {!isCollapsed && (
            <button
              type="button"
              onClick={onCloseMobile}
              aria-label="Cerrar menú"
              className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-gray-400 transition-colors hover:bg-gray-100 hover:text-gray-600 xl:hidden"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>

        <nav className="flex-1 overflow-y-auto overflow-x-hidden px-3 py-4">
          {menuGroups.map((group) => (
            <section key={group.label} className="mb-6">
              {!isCollapsed && (
                <h2 className="mb-2 px-3 text-xs font-semibold uppercase tracking-wider text-gray-400">
                  {group.label}
                </h2>
              )}
              {isCollapsed && group.label !== "GENERAL" && (
                <div className="mx-2 mb-3 h-px bg-gray-100" />
              )}

              <div className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const hasChildren = Boolean(item.children?.length);
                  const activeChild = item.children?.some((child) =>
                    isActive(child.href),
                  ) ?? false;
                  const active = item.href ? isActive(item.href) : activeChild;
                  const expanded = expandedItem === item.label;

                  const itemClassName = `flex w-full items-center rounded-lg py-2.5 text-left transition-colors ${
                    isCollapsed ? "justify-center px-3" : "gap-3 px-4"
                  } ${
                    active
                      ? "bg-blue-700 text-white"
                      : "text-gray-600 hover:bg-blue-500 hover:text-white"
                  }`;

                  return (
                    <div key={item.label}>
                      {item.href ? (
                        <Link
                          href={item.href}
                          onClick={onCloseMobile}
                          title={isCollapsed ? item.label : undefined}
                          className={itemClassName}
                        >
                          <Icon className="h-5 w-5 shrink-0" />
                          {!isCollapsed && (
                            <span className="flex-1 text-sm font-medium">
                              {item.label}
                            </span>
                          )}
                        </Link>
                      ) : (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedItem(expanded ? null : item.label)
                          }
                          title={isCollapsed ? item.label : undefined}
                          aria-expanded={expanded}
                          className={itemClassName}
                        >
                          <Icon className="h-5 w-5 shrink-0" />
                          {!isCollapsed && (
                            <>
                              <span className="flex-1 text-sm font-medium">
                                {item.label}
                              </span>
                              <ChevronDown
                                className={`h-4 w-4 shrink-0 transition-transform ${
                                  expanded ? "rotate-180" : ""
                                }`}
                              />
                            </>
                          )}
                        </button>
                      )}

                      {!isCollapsed && hasChildren && expanded && (
                        <div className="mb-1 ml-6 mt-1 space-y-0.5 border-l border-gray-200 pl-3">
                          {item.children?.map((child) => (
                            <Link
                              key={child.href}
                              href={child.href}
                              onClick={onCloseMobile}
                              aria-current={isActive(child.href) ? "page" : undefined}
                              className={`block rounded-md px-3 py-2 text-sm font-medium transition-colors ${
                                isActive(child.href)
                                  ? "bg-blue-50 text-blue-700"
                                  : "text-gray-600 hover:bg-blue-50 hover:text-blue-700"
                              }`}
                            >
                              {child.label}
                            </Link>
                          ))}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </nav>

        <div className="shrink-0 border-t border-gray-100 p-4">
          <button
            type="button"
            onClick={onToggleCollapse}
            title={isCollapsed ? "Expandir menú" : undefined}
            className={`flex h-9 w-full items-center gap-3 rounded-lg text-gray-500 transition-colors hover:bg-blue-500 hover:text-white ${
              isCollapsed ? "justify-center" : "px-4"
            }`}
          >
            {isCollapsed ? (
              <ChevronRight className="h-4 w-4 shrink-0" />
            ) : (
              <>
                <ChevronLeft className="h-4 w-4 shrink-0" />
                <span className="text-sm font-medium">Colapsar menú</span>
              </>
            )}
          </button>
        </div>
      </aside>
    </>
  );
}
