"use client";

import {
  useEffect,
  useState,
  useSyncExternalStore,
  type CSSProperties,
  type ReactNode,
} from "react";
import { usePathname, useRouter } from "next/navigation";
import AdminSidebar from "@/app/components/layout/AdminSidebar";
import { OpenAdminSidebarContext } from "@/app/admin/AdminSidebarContext";
import Navbar from "@/app/components/layout/Navbar";
import { useAuth } from "@/src/hooks/useAuth";
import { ADMIN_LOGIN_PATH, isWrongPortal } from "@/src/services/sessionGuard";

const subscribeToHydration = () => () => {};
const getClientSnapshot = () => true;
const getServerSnapshot = () => false;

export default function AdminLayout({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const router = useRouter();
  const { user, loading, closeSession } = useAuth();
  const isHydrated = useSyncExternalStore(
    subscribeToHydration,
    getClientSnapshot,
    getServerSnapshot,
  );
  const [isSidebarCollapsed, setIsSidebarCollapsed] = useState(false);
  const [isSidebarOpenMobile, setIsSidebarOpenMobile] = useState(false);
  const isPublicAdminRoute =
    pathname === "/admin/login" || pathname.startsWith("/admin/auth/");

  useEffect(() => {
    if (!isHydrated || isPublicAdminRoute || loading) return;

    if (isWrongPortal("admin", user)) closeSession();

    if (!user || isWrongPortal("admin", user)) {
      router.replace(ADMIN_LOGIN_PATH);
    } else if (user.must_change_password) {
      router.replace("/cambiar-contrasena");
    }
  }, [closeSession, isHydrated, isPublicAdminRoute, loading, router, user]);

  if (!isHydrated) {
    return (
      <main
        role="status"
        className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-500"
      >
        Preparando acceso administrativo...
      </main>
    );
  }

  if (isPublicAdminRoute) {
    return children;
  }

  if (loading) {
    return (
      <main className="flex min-h-screen items-center justify-center bg-[#F8FAFC] text-sm text-slate-500">
        Verificando acceso administrativo...
      </main>
    );
  }

  if (!user || isWrongPortal("admin", user) || user.must_change_password) {
    return null;
  }

  const sidebarWidth = isSidebarCollapsed ? 72 : 288;
  const layoutStyle = {
    "--admin-sidebar-width": `${sidebarWidth}px`,
    "--admin-sidebar-mobile-width": `${isSidebarOpenMobile ? sidebarWidth : 0}px`,
  } as CSSProperties;

  return (
    <OpenAdminSidebarContext.Provider value={() => setIsSidebarOpenMobile(true)}>
      <div style={layoutStyle} className="min-h-screen bg-[#F8FAFC] text-[#0F172A] sm:flex">
        <AdminSidebar
          isOpenMobile={isSidebarOpenMobile}
          isCollapsed={isSidebarCollapsed}
          onCloseMobile={() => setIsSidebarOpenMobile(false)}
          onToggleCollapse={() => setIsSidebarCollapsed((collapsed) => !collapsed)}
        />

        <div
          aria-hidden="true"
          className="admin-sidebar-spacer hidden shrink-0 transition-[width] duration-300 ease-in-out sm:block"
        />

        <div className="min-h-screen min-w-0 flex-1">{children}</div>
      </div>
    </OpenAdminSidebarContext.Provider>
  );
}
