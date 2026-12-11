export const DASHBOARD_TIP_DISMISSED_KEY = "dashboard-tip-dismissed";

export const DASHBOARD_TIP_OF_DAY = {
  title: "Valida los datos fiscales antes de timbrar",
  content:
    "Verifica que el RFC, nombre o razón social y código postal del receptor coincidan exactamente con su Constancia de Situación Fiscal para evitar rechazos en CFDI 4.0.",
};

const DASHBOARD_TIP_CHANGE_EVENT = "dashboard-tip-dismissed-change";

export function isDashboardTipDismissed(): boolean {
  if (typeof window === "undefined") return true;
  return localStorage.getItem(DASHBOARD_TIP_DISMISSED_KEY) === "true";
}

export function subscribeToDashboardTipDismissal(onChange: () => void): () => void {
  if (typeof window === "undefined") return () => {};

  window.addEventListener("storage", onChange);
  window.addEventListener(DASHBOARD_TIP_CHANGE_EVENT, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(DASHBOARD_TIP_CHANGE_EVENT, onChange);
  };
}

export function dismissDashboardTip(): void {
  localStorage.setItem(DASHBOARD_TIP_DISMISSED_KEY, "true");
  window.dispatchEvent(new Event(DASHBOARD_TIP_CHANGE_EVENT));
}

export function resetDashboardTipDismissal(): void {
  localStorage.removeItem(DASHBOARD_TIP_DISMISSED_KEY);
  window.dispatchEvent(new Event(DASHBOARD_TIP_CHANGE_EVENT));
}
