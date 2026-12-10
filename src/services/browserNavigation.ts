/**
 * Navegación completa del navegador (sale de la app de Next.js). Aparte para
 * poder sustituirla en las pruebas: jsdom no navega.
 */
export function navigateTo(url: string): void {
  window.location.assign(url);
}
