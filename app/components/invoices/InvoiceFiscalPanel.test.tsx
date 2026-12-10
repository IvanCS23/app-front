import { beforeEach, describe, expect, it, vi } from "vitest";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { ReactNode } from "react";
import type { InvoiceBilling, InvoiceSummary } from "@/src/types/invoice-billing";
import * as api from "@/src/services/invoice-billing.services";
import InvoiceFiscalPanel from "./InvoiceFiscalPanel";

vi.mock("@/app/components/layout/AppLayout", () => ({ default: ({ children }: { children: ReactNode }) => <main>{children}</main> }));
const auth = vi.hoisted(() => ({ role: "admin" }));
vi.mock("@/src/hooks/useAuth", () => ({ useAuth: () => ({ user: { role: auth.role } }) }));
vi.mock("@/src/services/invoice-billing.services", async (importOriginal) => {
  const original = await importOriginal<typeof import("@/src/services/invoice-billing.services")>();
  return {
    ...original,
    getInvoiceBilling: vi.fn(), getInvoiceSummary: vi.fn(), issueInvoicePac: vi.fn(), issueInvoiceBusiness: vi.fn(),
    reconcileInvoicePac: vi.fn(), revertInvoiceIssue: vi.fn(), sendInvoiceEmail: vi.fn(), fetchInvoiceArtifacts: vi.fn(), cancelInvoicePac: vi.fn(), cancelInvoiceBusiness: vi.fn(),
    fetchCancellationReceipt: vi.fn(), downloadCfdiXml: vi.fn(), downloadCfdiPdf: vi.fn(),
    downloadCancellationReceiptXml: vi.fn(), downloadCancellationReceiptPdf: vi.fn(),
  };
});

const summary: InvoiceSummary = { id: 3, folio: "FAC-00000003", total: "1160.00", currency: "MXN", client_name: "Cliente de prueba" };

function fixture(kind: "valid" | "unstamped" | "canceled" | "reconcile" | "rejected" = "valid"): InvoiceBilling {
  const base: InvoiceBilling = {
    id: 3, folio: "FAC-00000003", status: "issued",
    actions: { can_issue: false, can_cancel: true, can_reconcile: false, can_fetch_artifacts: false, can_fetch_cancellation_receipt: false, cancellation_mode: "pac", cancellation_motives: ["01", "02", "03"], can_revert_issue: false, can_send_email: false, can_edit_email_recipients: false },
    pac: { mode: "test", provider: "facturapi", status: "valid", cancellation_status: null, issue_status: "succeeded", reconciliation_required: false, last_sync_at: "2026-08-13T12:00:00Z", organization_status: "current", organization_archived_at: null, environment_status: "bound" },
    cfdi: { uuid: "96013e83-154b-4153-8e61-c38b8966e560", stamped_at: "2026-08-13T12:00:00Z", artifacts: { status: "stored", xml_available: true, pdf_available: true, downloaded_at: "2026-08-13T12:01:00Z" } },
    cancellation_receipt: { status: null, available: false, downloaded_at: null, error_code: null },
    email: null,
    issuer: { contact_email_issue: null },
    timeline: [
      { id: 1, type: "draft_created", occurred_at: "2026-08-13T11:58:00Z", pac_status: null, cancellation_status: null, issue_status: null, pac_code: null, context: {} },
      { id: 2, type: "stamp_succeeded", occurred_at: "2026-08-13T12:00:00Z", pac_status: "valid", cancellation_status: null, issue_status: "succeeded", pac_code: null, context: {} },
      { id: 3, type: "future_event", occurred_at: "2026-08-13T12:01:00Z", pac_status: "valid", cancellation_status: null, issue_status: "succeeded", pac_code: null, context: {} },
    ],
  };
  if (kind === "unstamped") return { ...base, status: "ready", actions: { can_issue: true, can_cancel: true, can_reconcile: false, can_fetch_artifacts: false, can_fetch_cancellation_receipt: false, cancellation_mode: "erp_only", can_revert_issue: false, can_send_email: false, can_edit_email_recipients: false, cancellation_motives: [] }, pac: { ...base.pac, status: null, issue_status: null }, cfdi: { uuid: null, stamped_at: null, artifacts: { status: null, xml_available: false, pdf_available: false, downloaded_at: null } }, timeline: [] };
  if (kind === "canceled") return { ...base, status: "cancelled", actions: { can_issue: false, can_cancel: false, can_reconcile: false, can_fetch_artifacts: false, can_fetch_cancellation_receipt: false, cancellation_mode: null, can_revert_issue: false, can_send_email: false, can_edit_email_recipients: false, cancellation_motives: [] }, pac: { ...base.pac, status: "canceled", cancellation_status: "accepted" }, cancellation_receipt: { status: "stored", available: true, downloaded_at: "2026-08-13T13:00:00Z", error_code: null } };
  if (kind === "reconcile") return { ...base, actions: { can_issue: false, can_cancel: false, can_reconcile: true, can_fetch_artifacts: false, can_fetch_cancellation_receipt: false, cancellation_mode: null, can_revert_issue: false, can_send_email: false, can_edit_email_recipients: false, cancellation_motives: [] }, pac: { ...base.pac, status: "pending", issue_status: "reconciliation_required", reconciliation_required: true }, cfdi: { ...base.cfdi, uuid: null, artifacts: { status: null, xml_available: false, pdf_available: false, downloaded_at: null } } };
  // Fase 6.29: issued sin CFDI, con el timbrado rechazado.
  if (kind === "rejected") return { ...base, status: "issued", actions: { can_issue: true, can_cancel: false, can_reconcile: false, can_fetch_artifacts: false, can_fetch_cancellation_receipt: false, cancellation_mode: null, can_revert_issue: true, can_send_email: false, can_edit_email_recipients: false, cancellation_motives: [] }, pac: { ...base.pac, status: null, issue_status: "failed" }, cfdi: { uuid: null, stamped_at: null, artifacts: { status: null, xml_available: false, pdf_available: false, downloaded_at: null } }, timeline: [] };
  return base;
}

function arrange(value = fixture("valid")) {
  vi.mocked(api.getInvoiceBilling).mockResolvedValue(value);
  vi.mocked(api.getInvoiceSummary).mockResolvedValue(summary);
  return render(<InvoiceFiscalPanel invoiceId={3} />);
}

describe("panel fiscal de factura", () => {
  beforeEach(() => {
    auth.role = "admin";
    vi.clearAllMocks();
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: vi.fn().mockResolvedValue(undefined) } });
  });

  it("muestra loading inicial y luego el contrato visual válido con timeline", async () => {
    arrange();
    expect(screen.getByRole("status")).toBeInTheDocument();
    expect(await screen.findByText("CFDI válido")).toBeInTheDocument();
    expect(screen.getByText("FAC-00000003")).toBeInTheDocument();
    expect(screen.getByText("$1,160.00")).toBeInTheDocument();
    expect(screen.getByText("CFDI timbrado")).toBeInTheDocument();
    expect(screen.getByText("Actividad fiscal actualizada")).toBeInTheDocument();
  });

  it("muestra UUID completo, copia con feedback y ofrece descargas autenticadas", async () => {
    const user = userEvent.setup();
    arrange();
    expect(await screen.findByText("96013e83-154b-4153-8e61-c38b8966e560")).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: "Copiar UUID" }));
    expect(screen.getByText("UUID copiado")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Descargar XML$/ })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Descargar PDF$/ })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Emitir factura" })).not.toBeInTheDocument();
  });

  it("factura no timbrada abre modal accesible y emite una sola vez", async () => {
    const user = userEvent.setup();
    const unstamped = fixture("unstamped");
    vi.mocked(api.issueInvoiceBusiness).mockResolvedValue(fixture("valid"));
    arrange(unstamped);
    await user.click(await screen.findByRole("button", { name: "Emitir factura" }));
    const dialog = screen.getByRole("dialog", { name: "Emitir factura" });
    expect(dialog).toHaveAttribute("aria-modal", "true");
    expect(screen.getByText(/enviará la factura al proveedor fiscal/)).toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Emitir factura" }));
    await waitFor(() => expect(api.issueInvoiceBusiness).toHaveBeenCalledTimes(1));
    expect(await screen.findByText("Factura emitida y CFDI confirmado correctamente")).toBeInTheDocument();
  });

  it("Registro de clientes: el client de la empresa emite su factura; Ventas no", async () => {
    auth.role = "client";
    const view = arrange(fixture("unstamped"));
    expect(await screen.findByRole("button", { name: "Emitir factura" })).toBeInTheDocument();
    view.unmount();

    auth.role = "sales";
    arrange(fixture("unstamped"));
    expect(await screen.findByText(/requieren permisos de administración o contabilidad/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Emitir factura" })).not.toBeInTheDocument();
  });

  it("deshabilita confirmación durante una emisión pendiente para evitar doble click", async () => {
    const user = userEvent.setup();
    let resolveIssue!: (value: InvoiceBilling) => void;
    vi.mocked(api.issueInvoiceBusiness).mockReturnValue(new Promise((resolve) => { resolveIssue = resolve; }));
    arrange(fixture("unstamped"));
    await user.click(await screen.findByRole("button", { name: "Emitir factura" }));
    const confirm = within(screen.getByRole("dialog", { name: "Emitir factura" })).getByRole("button", { name: "Emitir factura" });
    await user.dblClick(confirm);
    expect(api.issueInvoiceBusiness).toHaveBeenCalledTimes(1);
    expect(screen.getByRole("button", { name: "Emitiendo factura..." })).toBeDisabled();
    resolveIssue(fixture("valid"));
  });

  it("muestra error fiscal sanitizado y conserva la pantalla", async () => {
    const user = userEvent.setup();
    vi.mocked(api.issueInvoiceBusiness).mockRejectedValue(new api.InvoiceApiError("raw omitido", 503, "PAC_UNAVAILABLE"));
    arrange(fixture("unstamped"));
    await user.click(await screen.findByRole("button", { name: "Emitir factura" }));
    await user.click(within(screen.getByRole("dialog", { name: "Emitir factura" })).getByRole("button", { name: "Emitir factura" }));
    expect(await screen.findByText(/proveedor fiscal no está disponible/)).toBeInTheDocument();
    expect(screen.queryByText("raw omitido")).not.toBeInTheDocument();
  });

  it.each([
    ["PAC_AUTHENTICATION_FAILED", 503, "El proveedor fiscal rechazó las credenciales configuradas. Pide a un administrador que revise la llave del PAC."],
    ["PAC_CONFIGURATION_INVALID", 503, "La conexión con el proveedor fiscal no está configurada para operar. Pide a un administrador que revise la configuración."],
    ["PAC_OPERATION_IN_PROGRESS", 409, "El proveedor fiscal todavía procesa otra operación sobre este comprobante. Actualiza el estado antes de volver a intentar."],
    ["PAC_INVOICE_NOT_FOUND", 409, "El comprobante no existe en el proveedor fiscal con la configuración actual."],
    ["PAC_ORGANIZATION_MISMATCH", 409, "La factura pertenece a otra organización de Facturapi y esta empresa no tiene acceso a ella. No se contactó al proveedor fiscal."],
  ])("muestra un mensaje específico para %s, sin texto crudo ni 'temporalmente'", async (code, status, message) => {
    const user = userEvent.setup();
    vi.mocked(api.issueInvoiceBusiness).mockRejectedValue(new api.InvoiceApiError("raw omitido temporalmente", status, code));
    arrange(fixture("unstamped"));
    await user.click(await screen.findByRole("button", { name: "Emitir factura" }));
    await user.click(within(screen.getByRole("dialog", { name: "Emitir factura" })).getByRole("button", { name: "Emitir factura" }));
    expect(await screen.findByText(message)).toBeInTheDocument();
    expect(screen.queryByText(/temporalmente/)).not.toBeInTheDocument();
  });

  it("reconcilia de forma prominente y usa la respuesta sin GET redundante en éxito", async () => {
    const user = userEvent.setup();
    vi.mocked(api.reconcileInvoicePac).mockResolvedValue(fixture("valid"));
    arrange(fixture("reconcile"));
    await user.click(await screen.findByRole("button", { name: /Reconciliar con PAC/ }));
    await waitFor(() => expect(api.reconcileInvoicePac).toHaveBeenCalledWith(3));
    expect(api.getInvoiceBilling).toHaveBeenCalledTimes(1);
  });

  it("recupera artifacts sólo cuando faltan y actualiza desde response", async () => {
    const user = userEvent.setup();
    const missing = fixture("valid");
    missing.cfdi.artifacts = { status: null, xml_available: false, pdf_available: false, downloaded_at: null };
    missing.actions = { ...missing.actions, can_fetch_artifacts: true };
    vi.mocked(api.fetchInvoiceArtifacts).mockResolvedValue(fixture("valid"));
    arrange(missing);
    await user.click(await screen.findByRole("button", { name: "Obtener XML/PDF" }));
    expect(api.fetchInvoiceArtifacts).toHaveBeenCalledWith(3);
    expect(await screen.findByRole("button", { name: /Descargar XML$/ })).toBeInTheDocument();
  });

  it("ofrece obtener XML/PDF de un CFDI cancelado cuando Laravel lo permite", async () => {
    const user = userEvent.setup();
    const canceled = fixture("canceled");
    canceled.cfdi.artifacts = { status: null, xml_available: false, pdf_available: false, downloaded_at: null };
    canceled.actions = { ...canceled.actions, can_fetch_artifacts: true };
    vi.mocked(api.fetchInvoiceArtifacts).mockResolvedValue(fixture("canceled"));
    arrange(canceled);
    await user.click(await screen.findByRole("button", { name: "Obtener XML/PDF" }));
    expect(api.fetchInvoiceArtifacts).toHaveBeenCalledWith(3);
  });

  it("no muestra Obtener XML/PDF sin can_fetch_artifacts aunque falten los archivos (p. ej. descarga en curso)", async () => {
    const pending = fixture("valid");
    pending.cfdi.artifacts = { status: "pending", xml_available: false, pdf_available: false, downloaded_at: null };
    arrange(pending);
    expect(await screen.findByRole("button", { name: "Cancelar factura" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Obtener XML/PDF" })).not.toBeInTheDocument();
  });

  it("modal de cancelación contiene motivos SAT y exige UUID para motivo 01", async () => {
    const user = userEvent.setup();
    arrange();
    await user.click(await screen.findByRole("button", { name: "Cancelar factura" }));
    expect(screen.getByText(/Se solicitará la cancelación fiscal/)).toBeInTheDocument();
    await user.selectOptions(screen.getByLabelText("Motivo SAT"), "01");
    expect(screen.getByLabelText("UUID CFDI sustituto")).toBeInTheDocument();
    const dialog = screen.getByRole("dialog", { name: "Cancelar factura" });
    expect(within(dialog).getByRole("button", { name: "Cancelar factura" })).toBeDisabled();
    await user.type(screen.getByLabelText("UUID CFDI sustituto"), "96013e83-154b-4153-8e61-c38b8966e560");
    await waitFor(() => expect(within(dialog).getByRole("button", { name: "Cancelar factura" })).toBeEnabled());
  });

  it("confirma cancelación con payload mínimo y confirm=true", async () => {
    const user = userEvent.setup();
    const canceled = fixture("canceled");
    canceled.cancellation_receipt.available = false;
    vi.mocked(api.cancelInvoiceBusiness).mockResolvedValue(canceled);
    arrange();
    await user.click(await screen.findByRole("button", { name: "Cancelar factura" }));
    await user.click(within(screen.getByRole("dialog", { name: "Cancelar factura" })).getByRole("button", { name: "Cancelar factura" }));
    expect(api.cancelInvoiceBusiness).toHaveBeenCalledWith(3, { motive: "02", confirm: true });
  });

  it("muestra mensaje sanitizado cuando la cancelación ya está en curso (409)", async () => {
    const user = userEvent.setup();
    vi.mocked(api.cancelInvoiceBusiness).mockRejectedValue(new api.InvoiceApiError("raw omitido", 409, "PAC_CANCELLATION_IN_PROGRESS"));
    arrange();
    await user.click(await screen.findByRole("button", { name: "Cancelar factura" }));
    await user.click(within(screen.getByRole("dialog", { name: "Cancelar factura" })).getByRole("button", { name: "Cancelar factura" }));
    expect(await screen.findByText("La cancelación ya está en proceso. Actualiza el estado antes de volver a intentar.")).toBeInTheDocument();
    expect(screen.queryByText("raw omitido")).not.toBeInTheDocument();
  });

  it.each([
    ["409", new api.InvoiceApiError("raw omitido", 409, "PAC_RECONCILIATION_REQUIRED")],
    ["503", new api.InvoiceApiError("raw omitido", 503, "PAC_UNAVAILABLE")],
  ])("tras un error %s al emitir recarga el estado fiscal y avisa al padre", async (_status, error) => {
    const user = userEvent.setup();
    const onSettled = vi.fn();
    vi.mocked(api.getInvoiceBilling).mockResolvedValue(fixture("unstamped"));
    vi.mocked(api.getInvoiceSummary).mockResolvedValue(summary);
    vi.mocked(api.issueInvoiceBusiness).mockRejectedValue(error);
    render(<InvoiceFiscalPanel invoiceId={3} onFiscalActionSettled={onSettled} />);

    await user.click(await screen.findByRole("button", { name: "Emitir factura" }));
    await user.click(within(screen.getByRole("dialog", { name: "Emitir factura" })).getByRole("button", { name: "Emitir factura" }));

    await waitFor(() => expect(onSettled).toHaveBeenCalledTimes(1));
    expect(api.getInvoiceBilling).toHaveBeenCalledTimes(2);
  });

  it("cancelación sin CFDI explica ERP-only, omite motivo SAT y avisa al padre para recargar la factura", async () => {
    const user = userEvent.setup();
    const onSettled = vi.fn();
    vi.mocked(api.getInvoiceBilling).mockResolvedValue(fixture("unstamped"));
    vi.mocked(api.getInvoiceSummary).mockResolvedValue(summary);
    vi.mocked(api.cancelInvoiceBusiness).mockResolvedValue(fixture("canceled"));
    render(<InvoiceFiscalPanel invoiceId={3} onFiscalActionSettled={onSettled} />);

    await user.click(await screen.findByRole("button", { name: "Cancelar factura" }));
    const dialog = screen.getByRole("dialog", { name: "Cancelar factura" });
    expect(within(dialog).getByText(/únicamente el documento ERP/)).toBeInTheDocument();
    expect(within(dialog).queryByLabelText("Motivo SAT")).not.toBeInTheDocument();
    await user.click(within(dialog).getByRole("button", { name: "Cancelar factura" }));

    expect(api.cancelInvoiceBusiness).toHaveBeenCalledWith(3, { confirm: true });
    await waitFor(() => expect(onSettled).toHaveBeenCalledTimes(1));
  });

  it("factura cancelada oculta cancelar y ofrece ambos archivos del acuse", async () => {
    arrange(fixture("canceled"));
    expect(await screen.findByText("CFDI cancelado")).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Cancelar factura" })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Descargar XML acuse" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Descargar PDF acuse" })).toBeInTheDocument();
  });

  it("en live bloquea el mismatch por seguridad y permite reintentar mientras Laravel lo ofrece", async () => {
    const mismatch = fixture("canceled");
    mismatch.pac = { ...mismatch.pac, mode: "live" };
    mismatch.actions = { ...mismatch.actions, can_fetch_cancellation_receipt: true };
    mismatch.cancellation_receipt = { status: "reconciliation_required", available: false, downloaded_at: null, error_code: "CANCELLATION_RECEIPT_UUID_MISMATCH" };
    arrange(mismatch);
    expect(await screen.findByText("Acuse bloqueado por seguridad")).toBeInTheDocument();
    expect(screen.getByText(/El archivo fue bloqueado por seguridad/)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Descargar .* acuse/ })).not.toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reintentar acuse" })).toBeInTheDocument();
  });

  it("en test explica que el acuse de prueba no corresponde y no ofrece reintentos inútiles", async () => {
    const mismatch = fixture("canceled");
    mismatch.cancellation_receipt = { status: "reconciliation_required", available: false, downloaded_at: null, error_code: "CANCELLATION_RECEIPT_UUID_MISMATCH" };
    arrange(mismatch);
    expect(await screen.findByText("Acuse de prueba no corresponde al CFDI")).toBeInTheDocument();
    expect(screen.getByText(/En el entorno de pruebas, Facturapi entrega un acuse/)).toBeInTheDocument();
    expect(screen.queryByText("Acuse bloqueado por seguridad")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /acuse/i })).not.toBeInTheDocument();
  });

  it.each([
    ["other", "Factura de otra organización fiscal", /no se puede consultar, cancelar ni descargar/],
    ["archived", "Factura archivada", /Se conserva como registro/],
  ] as const)("Fase 6.27: una factura de organización %s explica por qué no hay acciones fiscales", async (organization_status, title, description) => {
    const blocked = fixture("valid");
    blocked.pac = { ...blocked.pac, organization_status };
    blocked.actions = { can_issue: false, can_cancel: false, can_reconcile: false, can_fetch_artifacts: false, can_fetch_cancellation_receipt: false, cancellation_mode: null, can_revert_issue: false, can_send_email: false, can_edit_email_recipients: false, cancellation_motives: [] };
    arrange(blocked);
    const alert = await screen.findByRole("alert");
    expect(within(alert).getByText(title)).toBeInTheDocument();
    expect(within(alert).getByText(description)).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /Cancelar factura|Reconciliar|Obtener XML/i })).not.toBeInTheDocument();
  });

  it("Fase 6.27: con la organización de la empresa no muestra aviso de organización", async () => {
    arrange(fixture("valid"));
    expect(await screen.findByText("CFDI válido")).toBeInTheDocument();
    expect(screen.queryByText(/organización fiscal/)).not.toBeInTheDocument();
  });

  it("sin can_fetch_cancellation_receipt no ofrece obtener el acuse aunque falte", async () => {
    const missing = fixture("canceled");
    missing.cancellation_receipt = { status: null, available: false, downloaded_at: null, error_code: null };
    arrange(missing);
    await screen.findByText("CFDI cancelado");
    expect(screen.queryByRole("button", { name: "Obtener acuse" })).not.toBeInTheDocument();
  });

  it("reintenta acuse usando la acción Laravel y actualiza su estado", async () => {
    const user = userEvent.setup();
    const pending = fixture("canceled");
    pending.actions = { ...pending.actions, can_fetch_cancellation_receipt: true };
    pending.cancellation_receipt = { status: null, available: false, downloaded_at: null, error_code: null };
    vi.mocked(api.fetchCancellationReceipt).mockResolvedValue(fixture("canceled"));
    arrange(pending);
    await user.click(await screen.findByRole("button", { name: "Obtener acuse" }));
    expect(api.fetchCancellationReceipt).toHaveBeenCalledWith(3);
    expect(await screen.findByRole("button", { name: "Descargar XML acuse" })).toBeInTheDocument();
  });

  it("Fase 6.29: una factura con el timbrado rechazado ofrece Regresar a lista con confirmación", async () => {
    const user = userEvent.setup();
    const onSettled = vi.fn();
    vi.mocked(api.revertInvoiceIssue).mockResolvedValue({ ...fixture("unstamped"), status: "ready" });
    vi.mocked(api.getInvoiceBilling).mockResolvedValue(fixture("rejected"));
    vi.mocked(api.getInvoiceSummary).mockResolvedValue(summary);
    render(<InvoiceFiscalPanel invoiceId={3} onFiscalActionSettled={onSettled} />);

    await user.click(await screen.findByRole("button", { name: "Regresar a lista" }));
    const dialog = screen.getByRole("dialog", { name: "Regresar a lista" });
    expect(dialog).toHaveTextContent("eliminarla y volver a facturar la venta");
    expect(dialog).toHaveTextContent("El último intento de timbrado fue rechazado");
    await user.click(within(dialog).getByRole("button", { name: "Regresar a lista" }));

    await waitFor(() => expect(api.revertInvoiceIssue).toHaveBeenCalledWith(3));
    expect(await screen.findByText("La factura regresó a Lista para emitir")).toBeInTheDocument();
    expect(onSettled).toHaveBeenCalled();
    expect(screen.queryByRole("button", { name: "Regresar a lista" })).not.toBeInTheDocument();
  });

  it("Fase 6.29: si ya no puede regresar, explica el motivo y recarga el estado", async () => {
    const user = userEvent.setup();
    vi.mocked(api.revertInvoiceIssue).mockRejectedValue(new api.InvoiceApiError("409", 409, "INVOICE_CANNOT_BE_REVERTED"));
    arrange(fixture("rejected"));

    await user.click(await screen.findByRole("button", { name: "Regresar a lista" }));
    await user.click(within(screen.getByRole("dialog", { name: "Regresar a lista" })).getByRole("button", { name: "Regresar a lista" }));

    expect(await screen.findByText(/ya no puede regresar a Lista para emitir/)).toBeInTheDocument();
    expect(api.getInvoiceBilling).toHaveBeenCalledTimes(2);
  });

  it("Fase 6.29: sin can_revert_issue no se ofrece Regresar a lista", async () => {
    arrange(fixture("unstamped"));
    expect(await screen.findByRole("button", { name: "Emitir factura" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "Regresar a lista" })).not.toBeInTheDocument();
  });

  it("markup crítico es responsive y usa botones reales", async () => {
    const { container } = arrange();
    await screen.findByText("CFDI válido");
    expect(container.querySelector(".sm\\:flex-row")).toBeInTheDocument();
    expect(screen.getAllByRole("button").every((element) => element.tagName === "BUTTON")).toBe(true);
  });

  it("en modo embebido reutiliza el resumen comercial sin GET ni encabezado duplicado", async () => {
    vi.mocked(api.getInvoiceBilling).mockResolvedValue(fixture("valid"));
    render(<InvoiceFiscalPanel invoiceId={3} summary={summary} embedded />);

    expect(await screen.findByText("CFDI válido")).toBeInTheDocument();
    expect(api.getInvoiceSummary).not.toHaveBeenCalled();
    expect(screen.queryByRole("heading", { name: "Factura FAC-00000003" })).not.toBeInTheDocument();
    expect(api.getInvoiceBilling).toHaveBeenCalledTimes(1);
  });

  it("refresca capacidades cuando el flujo comercial cambia el estado ERP", async () => {
    const stale = fixture("unstamped");
    stale.status = "draft";
    stale.actions.can_issue = false;
    vi.mocked(api.getInvoiceBilling)
      .mockResolvedValueOnce(stale)
      .mockResolvedValue(fixture("unstamped"));

    const { rerender } = render(<InvoiceFiscalPanel invoiceId={3} summary={summary} embedded erpStatus="draft" />);
    await waitFor(() => expect(api.getInvoiceBilling).toHaveBeenCalledTimes(1));
    expect(screen.queryByRole("button", { name: "Emitir factura" })).not.toBeInTheDocument();

    rerender(<InvoiceFiscalPanel invoiceId={3} summary={summary} embedded erpStatus="ready" />);

    await waitFor(() => expect(api.getInvoiceBilling).toHaveBeenCalledTimes(2));
    expect(await screen.findByRole("button", { name: "Emitir factura" })).toBeInTheDocument();
  });
});

/** Fase 6.30: envío por correo desde el panel. */
describe("envío del CFDI por correo", () => {
  beforeEach(() => vi.clearAllMocks());

  function emailable(overrides: Partial<InvoiceBilling> = {}, canEdit = true): InvoiceBilling {
    const base = fixture("valid");
    return {
      ...base,
      actions: { ...base.actions, can_send_email: true, can_edit_email_recipients: canEdit },
      email: { default_recipients: ["principal@example.com", "contador@example.com"], max_recipients: 5, last_sent_at: null },
      ...overrides,
    };
  }

  it("Admin o Contador agrega y quita destinatarios y envía la lista final", async () => {
    const user = userEvent.setup();
    vi.mocked(api.sendInvoiceEmail).mockResolvedValue(emailable({ email: { default_recipients: ["principal@example.com", "contador@example.com"], max_recipients: 5, last_sent_at: "2026-11-03T12:00:00Z" } }));
    arrange(emailable());

    await user.click(await screen.findByRole("button", { name: "Enviar por correo" }));
    const dialog = screen.getByRole("dialog", { name: "Enviar por correo" });
    await user.click(within(dialog).getByRole("button", { name: "Quitar contador@example.com" }));
    await user.type(within(dialog).getByLabelText("Agregar destinatario"), "otro@example.com{Enter}");
    await user.click(within(dialog).getByRole("button", { name: "Enviar por correo" }));

    await waitFor(() => expect(api.sendInvoiceEmail).toHaveBeenCalledWith(3, ["principal@example.com", "otro@example.com"]));
    expect(await screen.findByText("CFDI enviado por correo")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Reenviar por correo" })).toBeInTheDocument();
  });

  it("sin cambios en la lista envía sin destinatarios (los del cliente)", async () => {
    const user = userEvent.setup();
    vi.mocked(api.sendInvoiceEmail).mockResolvedValue(emailable());
    arrange(emailable());

    await user.click(await screen.findByRole("button", { name: "Enviar por correo" }));
    await user.click(within(screen.getByRole("dialog", { name: "Enviar por correo" })).getByRole("button", { name: "Enviar por correo" }));

    await waitFor(() => expect(api.sendInvoiceEmail).toHaveBeenCalledWith(3, undefined));
  });

  it("Ventas ve los destinatarios del cliente pero no puede cambiarlos", async () => {
    const user = userEvent.setup();
    vi.mocked(api.sendInvoiceEmail).mockResolvedValue(emailable({}, false));
    arrange(emailable({}, false));

    await user.click(await screen.findByRole("button", { name: "Enviar por correo" }));
    const dialog = screen.getByRole("dialog", { name: "Enviar por correo" });
    expect(within(dialog).getByRole("list", { name: "Destinatarios" })).toHaveTextContent("principal@example.comcontador@example.com");
    expect(within(dialog).queryByLabelText("Agregar destinatario")).not.toBeInTheDocument();
    expect(within(dialog).queryByRole("button", { name: /Quitar/ })).not.toBeInTheDocument();
    expect(dialog).toHaveTextContent("Se usan los correos registrados del cliente");
    await user.click(within(dialog).getByRole("button", { name: "Enviar por correo" }));

    await waitFor(() => expect(api.sendInvoiceEmail).toHaveBeenCalledWith(3, undefined));
  });

  it("valida formato, repetidos y el máximo antes de enviar", async () => {
    const user = userEvent.setup();
    arrange(emailable({ email: { default_recipients: ["a@example.com", "b@example.com", "c@example.com", "d@example.com"], max_recipients: 5, last_sent_at: null } }));

    await user.click(await screen.findByRole("button", { name: "Enviar por correo" }));
    const dialog = screen.getByRole("dialog", { name: "Enviar por correo" });
    const input = within(dialog).getByLabelText("Agregar destinatario");

    await user.type(input, "no-es-correo{Enter}");
    expect(within(dialog).getByText("Escribe un correo válido.")).toBeInTheDocument();
    await user.clear(input);
    await user.type(input, "A@example.com{Enter}");
    expect(within(dialog).getByText("Ese correo ya está en la lista.")).toBeInTheDocument();
    await user.clear(input);
    await user.type(input, "e@example.com{Enter}");
    expect(input).toBeDisabled();
    expect(within(dialog).getAllByRole("listitem")).toHaveLength(5);
  });

  it("en modo test avisa que el correo se envía de verdad", async () => {
    const user = userEvent.setup();
    arrange(emailable());

    await user.click(await screen.findByRole("button", { name: "Enviar por correo" }));
    expect(within(screen.getByRole("dialog", { name: "Enviar por correo" })).getByRole("alert")).toHaveTextContent("el correo se envía de verdad");
  });

  it("con el CFDI cancelado no ofrece el envío y explica por qué", async () => {
    // El backend ya responde can_send_email=false y email=null para una cancelada.
    arrange(fixture("canceled"));

    expect(await screen.findByText(/Las facturas canceladas no se envían por correo/)).toHaveTextContent("Facturapi mandaría el CFDI sin ninguna marca de cancelación");
    expect(screen.queryByRole("button", { name: /por correo/ })).not.toBeInTheDocument();
  });

  it("si el backend rechaza una cancelada, muestra el mismo motivo", async () => {
    const user = userEvent.setup();
    vi.mocked(api.sendInvoiceEmail).mockRejectedValue(new api.InvoiceApiError("409", 409, "INVOICE_EMAIL_CFDI_CANCELED"));
    arrange(emailable());

    await user.click(await screen.findByRole("button", { name: "Enviar por correo" }));
    await user.click(within(screen.getByRole("dialog", { name: "Enviar por correo" })).getByRole("button", { name: "Enviar por correo" }));

    expect((await screen.findAllByText(/Las facturas canceladas no se envían por correo/)).length).toBeGreaterThan(0);
  });

  it("un resultado incierto lo explica y recarga el historial", async () => {
    const user = userEvent.setup();
    vi.mocked(api.sendInvoiceEmail).mockRejectedValue(new api.InvoiceApiError("502", 502, "INVOICE_EMAIL_UNCERTAIN"));
    arrange(emailable());

    await user.click(await screen.findByRole("button", { name: "Enviar por correo" }));
    await user.click(within(screen.getByRole("dialog", { name: "Enviar por correo" })).getByRole("button", { name: "Enviar por correo" }));

    expect(await screen.findByText(/No se pudo confirmar si el correo se envió/)).toBeInTheDocument();
    expect(api.getInvoiceBilling).toHaveBeenCalledTimes(2);
  });

  it("sin can_send_email no hay botón de correo", async () => {
    arrange(fixture("valid"));
    expect(await screen.findByRole("button", { name: "Descargar PDF" })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: /por correo/ })).not.toBeInTheDocument();
  });
});

/** Fase 6.31: ambiente del PAC (pruebas / producción). */
describe("ambiente del PAC en el panel fiscal", () => {
  beforeEach(() => { vi.clearAllMocks(); });

  function live(value: InvoiceBilling): InvoiceBilling {
    return { ...value, pac: { ...value.pac, mode: "live" }, actions: { ...value.actions, cancellation_motives: value.actions.cancellation_mode === "pac" ? ["02", "03"] : [] } };
  }

  it("etiqueta la factura como Pruebas o Producción", async () => {
    const { unmount } = arrange();
    expect(await screen.findByText("Pruebas")).toBeInTheDocument();
    unmount();
    arrange(live(fixture("valid")));
    expect(await screen.findByText("Producción")).toBeInTheDocument();
  });

  it("en producción la emisión advierte la validez fiscal y el consumo de timbre", async () => {
    const user = userEvent.setup();
    arrange(live(fixture("unstamped")));
    await user.click(await screen.findByRole("button", { name: "Emitir factura" }));
    expect(within(screen.getByRole("dialog", { name: "Emitir factura" })).getByText(/validez fiscal ante el SAT/)).toBeInTheDocument();
  });

  it("en producción sólo ofrece los motivos 02 y 03 y explica el plazo del receptor", async () => {
    const user = userEvent.setup();
    arrange(live(fixture("valid")));
    await user.click(await screen.findByRole("button", { name: "Cancelar factura" }));
    const options = within(screen.getByLabelText("Motivo SAT")).getAllByRole("option").map((option) => option.getAttribute("value"));
    expect(options).toEqual(["02", "03"]);
    expect(screen.getByText(/tres días hábiles/)).toBeInTheDocument();
  });

  it("en pruebas el motivo 04 ya no aparece", async () => {
    const user = userEvent.setup();
    arrange();
    await user.click(await screen.findByRole("button", { name: "Cancelar factura" }));
    const options = within(screen.getByLabelText("Motivo SAT")).getAllByRole("option").map((option) => option.getAttribute("value"));
    expect(options).toEqual(["01", "02", "03"]);
  });

  it("explica una factura de otro ambiente", async () => {
    const value = fixture("valid");
    arrange({ ...value, pac: { ...value.pac, environment_status: "mismatch" } });
    expect(await screen.findByText("Factura de otro ambiente fiscal")).toBeInTheDocument();
  });

  it("avisa del correo de contacto faltante sin bloquear en pruebas", async () => {
    arrange({ ...fixture("unstamped"), issuer: { contact_email_issue: "missing" } });
    expect(await screen.findByText(/En producción será obligatorio/)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "Emitir factura" })).toBeEnabled();
  });

  it("traduce los errores nuevos de producción", async () => {
    const user = userEvent.setup();
    vi.mocked(api.cancelInvoiceBusiness).mockRejectedValue(new api.InvoiceApiError("raw omitido", 422, "CANCELLATION_MOTIVE_UNAVAILABLE"));
    arrange(live(fixture("valid")));
    await user.click(await screen.findByRole("button", { name: "Cancelar factura" }));
    await user.click(within(screen.getByRole("dialog", { name: "Cancelar factura" })).getByRole("button", { name: "Cancelar factura" }));
    expect(await screen.findByText(/sólo se puede cancelar con los motivos 02 y 03/)).toBeInTheDocument();
    expect(api.cancelInvoiceBusiness).toHaveBeenCalledWith(3, { motive: "02", confirm: true });
  });
});
