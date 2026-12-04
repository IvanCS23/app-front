import { createContext, useContext } from "react";

export const OpenAdminSidebarContext = createContext<(() => void) | null>(null);

export function useOpenAdminSidebar() {
  const openSidebar = useContext(OpenAdminSidebarContext);
  if (!openSidebar) {
    throw new Error("useOpenAdminSidebar debe usarse dentro de AdminLayout.");
  }
  return openSidebar;
}
