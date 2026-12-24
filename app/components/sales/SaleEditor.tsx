"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { ChevronDown, ChevronUp, FileCheck2, Loader2, Save, Plus, X } from "lucide-react";
import BackLink from "@/app/components/ui/BackLink";
import AppLayout from "@/app/components/layout/AppLayout";
import Toast, { type ToastData } from "@/app/components/ui/Toast";
import SaleItems from "@/app/components/sales/SaleItems";
import SaleReadinessPanel from "@/app/components/sales/SaleReadinessPanel";
import { ROUNDING_NOTE, toCents, visibleLinesDifferFromTotal } from "@/src/lib/amounts";
import { formatInvoiceMoney } from "@/src/lib/invoice";
import {
  defaultTaxRateId,
  getSaleStatusClass,
  getSaleStatusText,
  isSaleEditable,
  paymentCombinationError,
  paymentFormOptions,
  paymentMethodOptions,
} from "@/src/lib/sale";
import { createClient, getClients, type Client } from "@/src/services/client.services";
import { getProducts, type Product } from "@/src/services/product.services";
import {
  addSaleItem,
  createSale,
  deleteSaleItem,
  getSale,
  getSaleBillingReadiness,
  getTaxRates,
  invoiceSale,
  SaleApiError,
  updateSale,
  updateSaleItem,
} from "@/src/services/sale.services";
import { getSatCatalogs } from "@/src/services/sat.services";
import { clientFiscalErrors, regimesFor, usesFor, type ClientFiscalInput } from "@/src/lib/sat";
import type { PaymentMethod, ReadinessIssue, Sale, SaleItem, TaxRate } from "@/src/types/sale";
import type { SatCatalogEntry, SatCatalogs } from "@/src/types/sat";

type HeaderForm = { clientId: string; paymentForm: string; paymentMethod: "" | PaymentMethod; notes: string };
type LineForm = { productId: string; quantity: string; unitPrice: string; taxRateId: string };

const emptyLine: LineForm = { productId: "", quantity: "1", unitPrice: "", taxRateId: "" };

const mexicanStates = [
  "Aguascalientes", "Baja California", "Baja California Sur", "Campeche", "Chiapas",
  "Chihuahua", "Ciudad de México", "Coahuila", "Colima", "Durango", "Guanajuato",
  "Guerrero", "Hidalgo", "Jalisco", "México", "Michoacán", "Morelos", "Nayarit",
  "Nuevo León", "Oaxaca", "Puebla", "Querétaro", "Quintana Roo", "San Luis Potosí",
  "Sinaloa", "Sonora", "Tabasco", "Tamaulipas", "Tlaxcala", "Veracruz", "Yucatán", "Zacatecas",
];

const countries = [
  "Afganistán", "Albania", "Alemania", "Andorra", "Angola", "Antigua y Barbuda",
  "Arabia Saudita", "Argelia", "Argentina", "Armenia", "Australia", "Austria",
  "Azerbaiyán", "Bahamas", "Bangladés", "Barbados", "Baréin", "Bélgica", "Belice",
  "Benín", "Bielorrusia", "Birmania", "Bolivia", "Bosnia y Herzegovina", "Botsuana",
  "Brasil", "Brunéi", "Bulgaria", "Burkina Faso", "Burundi", "Bután", "Cabo Verde",
  "Camboya", "Camerún", "Canadá", "Catar", "Chad", "Chile", "China", "Chipre",
  "Ciudad del Vaticano", "Colombia", "Comoras", "Corea del Norte", "Corea del Sur",
  "Costa de Marfil", "Costa Rica", "Croacia", "Cuba", "Dinamarca", "Dominica",
  "Ecuador", "Egipto", "El Salvador", "Emiratos Árabes Unidos", "Eritrea", "Eslovaquia",
  "Eslovenia", "España", "Estados Unidos", "Estonia", "Esuatini", "Etiopía", "Filipinas",
  "Finlandia", "Fiyi", "Francia", "Gabón", "Gambia", "Georgia", "Ghana", "Granada",
  "Grecia", "Guatemala", "Guinea", "Guinea-Bisáu", "Guinea Ecuatorial", "Guyana",
  "Haití", "Honduras", "Hungría", "India", "Indonesia", "Irak", "Irán", "Irlanda",
  "Islandia", "Islas Marshall", "Islas Salomón", "Israel", "Italia", "Jamaica",
  "Japón", "Jordania", "Kazajistán", "Kenia", "Kirguistán", "Kiribati", "Kuwait",
  "Laos", "Lesoto", "Letonia", "Líbano", "Liberia", "Libia", "Liechtenstein",
  "Lituania", "Luxemburgo", "Macedonia del Norte", "Madagascar", "Malasia", "Malaui",
  "Maldivas", "Malí", "Malta", "Marruecos", "Mauricio", "Mauritania", "México",
  "Micronesia", "Moldavia", "Mónaco", "Mongolia", "Montenegro", "Mozambique",
  "Namibia", "Nauru", "Nepal", "Nicaragua", "Níger", "Nigeria", "Noruega",
  "Nueva Zelanda", "Omán", "Países Bajos", "Pakistán", "Palaos", "Palestina",
  "Panamá", "Papúa Nueva Guinea", "Paraguay", "Perú", "Polonia", "Portugal",
  "Reino Unido", "República Centroafricana", "República Checa", "República del Congo",
  "República Democrática del Congo", "República Dominicana", "Ruanda", "Rumania",
  "Rusia", "Samoa", "San Cristóbal y Nieves", "San Marino", "San Vicente y las Granadinas",
  "Santa Lucía", "Santo Tomé y Príncipe", "Senegal", "Serbia", "Seychelles",
  "Sierra Leona", "Singapur", "Siria", "Somalia", "Sri Lanka", "Sudáfrica",
  "Sudán", "Sudán del Sur", "Suecia", "Suiza", "Surinam", "Tailandia", "Tanzania",
  "Tayikistán", "Timor Oriental", "Togo", "Tonga", "Trinidad y Tobago", "Túnez",
  "Turkmenistán", "Turquía", "Tuvalu", "Ucrania", "Uganda", "Uruguay", "Uzbekistán",
  "Vanuatu", "Venezuela", "Vietnam", "Yemen", "Yibuti", "Zambia", "Zimbabue",
];

function headerFromSale(sale: Sale | null): HeaderForm {
  return {
    clientId: sale?.client_id ? String(sale.client_id) : "",
    paymentForm: sale?.payment_form ?? "",
    paymentMethod: sale?.payment_method ?? "",
    notes: sale?.notes ?? "",
  };
}

function errorMessage(error: unknown, fallback: string): string {
  return error instanceof Error ? error.message : fallback;
}

function normalizeClientSearch(text: string): string {
  return text.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase();
}

/**
 * Fase 6.25: crear y editar una venta y facturarla.
 * - Sin `saleId` crea el borrador y redirige a /pages/sales/{id}.
 * - Con `saleId` edita (borrador o pendiente), muestra lo que impide
 *   facturar y "Facturar" hace una sola llamada a POST /sales/{id}/invoice;
 *   con 201 o 200 lleva a /pages/invoices/{id}, que ya emite y cancela.
 */
export default function SaleEditor({ saleId }: { saleId?: number }) {
  const router = useRouter();
  const [clients, setClients] = useState<Client[]>([]);
  const [products, setProducts] = useState<Product[]>([]);
  const [taxRates, setTaxRates] = useState<TaxRate[]>([]);
  const [sale, setSale] = useState<Sale | null>(null);
  const [header, setHeader] = useState<HeaderForm>(headerFromSale(null));
  const [line, setLine] = useState<LineForm>(emptyLine);
  const [readiness, setReadiness] = useState<{ errors: ReadinessIssue[]; warnings: ReadinessIssue[] }>({ errors: [], warnings: [] });
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState<string | null>(null);
  const [readinessLoading, setReadinessLoading] = useState(Boolean(saleId));
  const [busy, setBusy] = useState<"header" | "line" | "invoice" | null>(null);
  const [busyItemId, setBusyItemId] = useState<number | null>(null);
  const [toast, setToast] = useState<ToastData | null>(null);
  const [paymentForms, setPaymentForms] = useState<SatCatalogEntry[]>([]);
  const [clientSearch, setClientSearch] = useState("");
  const [clientPickerOpen, setClientPickerOpen] = useState(false);
  const [activeClientIndex, setActiveClientIndex] = useState(-1);
  const [clientModalOpen, setClientModalOpen] = useState(false);
  const [satCatalogs, setSatCatalogs] = useState<SatCatalogs | null>(null);
  const [savingClient, setSavingClient] = useState(false);
  const [newClientName, setNewClientName] = useState("");
  const [newClientRfc, setNewClientRfc] = useState("");
  const [newClientEmail, setNewClientEmail] = useState("");
  const [newClientCp, setNewClientCp] = useState("");
  const [newClientRegime, setNewClientRegime] = useState("");
  const [newClientUse, setNewClientUse] = useState("");
  const [newClientEmailOptional1, setNewClientEmailOptional1] = useState("");
  const [newClientEmailOptional2, setNewClientEmailOptional2] = useState("");
  const [showOptionalClientFields, setShowOptionalClientFields] = useState(false);
  const [newClientStreet, setNewClientStreet] = useState("");
  const [newClientExteriorNumber, setNewClientExteriorNumber] = useState("");
  const [newClientInteriorNumber, setNewClientInteriorNumber] = useState("");
  const [newClientNeighborhood, setNewClientNeighborhood] = useState("");
  const [newClientLocality, setNewClientLocality] = useState("");
  const [newClientMunicipality, setNewClientMunicipality] = useState("");
  const [newClientState, setNewClientState] = useState("");
  const [newClientCountry, setNewClientCountry] = useState("México");

  // Fase 6.26: catálogo c_FormaPago completo. Aparte de la carga principal:
  // si falla, la venta se puede seguir editando con el pago de la empresa.
  useEffect(() => {
    getSatCatalogs()
      .then((catalogs) => {
        setSatCatalogs(catalogs);
        setPaymentForms(catalogs.payment_forms);
      })
      .catch(() => setToast({ type: "error", message: "No fue posible cargar las formas de pago del SAT." }));
  }, []);

  const refreshReadiness = useCallback(async (id: number) => {
    setReadinessLoading(true);
    try {
      const result = await getSaleBillingReadiness(id);
      setReadiness({ errors: result.errors, warnings: result.warnings });
    } catch (error) {
      setToast({ type: "error", message: errorMessage(error, "No fue posible revisar la factura.") });
    } finally {
      setReadinessLoading(false);
    }
  }, []);

  const refreshSale = useCallback(async (id: number) => {
    const fresh = await getSale(id);
    setSale(fresh);
    setHeader(headerFromSale(fresh));
    void refreshReadiness(id);
  }, [refreshReadiness]);

  useEffect(() => {
    const controller = new AbortController();

    void Promise.all([
      getClients(),
      getProducts(),
      getTaxRates(controller.signal),
      saleId ? getSale(saleId, controller.signal) : Promise.resolve(null),
    ])
      .then(([clientList, productList, rates, loaded]) => {
        setClients(clientList);
        setProducts(productList);
        setTaxRates(rates);
        setSale(loaded);
        setHeader(headerFromSale(loaded));
        if (loaded) void refreshReadiness(loaded.id);
      })
      .catch((error: unknown) => {
        if (!controller.signal.aborted) setLoadError(errorMessage(error, "No fue posible cargar la factura."));
      })
      .finally(() => {
        if (!controller.signal.aborted) setLoading(false);
      });

    return () => controller.abort();
  }, [saleId, refreshReadiness]);

  const editable = sale === null || isSaleEditable(sale.status);
  const canInvoice = sale !== null && sale.status !== "cancelled" && !sale.invoice && !readinessLoading && readiness.errors.length === 0;
  const paymentError = paymentCombinationError(header.paymentForm || null, header.paymentMethod || null);
  const selectedProduct = useMemo(() => products.find((product) => String(product.id) === line.productId), [products, line.productId]);
  const newClientRegimes = useMemo(
    () => satCatalogs ? regimesFor(satCatalogs, newClientRfc) : [],
    [satCatalogs, newClientRfc],
  );
  const newClientUses = useMemo(
    () => satCatalogs ? usesFor(satCatalogs, newClientRfc, newClientRegime) : [],
    [satCatalogs, newClientRfc, newClientRegime],
  );

  useEffect(() => {
    if (!header.clientId) return;
    const selectedClient = clients.find((client) => String(client.id) === header.clientId);
    if (selectedClient) setClientSearch(`${selectedClient.name} · ${selectedClient.rfc}`);
  }, [header.clientId, clients]);

  const filteredClients = useMemo(() => {
    const query = normalizeClientSearch(clientSearch.trim());
    if (!query) return clients;
    return clients.filter((client) => {
      const name = normalizeClientSearch(client.name);
      const rfc = normalizeClientSearch(client.rfc);
      return name.includes(query) || rfc.includes(query);
    });
  }, [clients, clientSearch]);

  const chooseClient = (client: Client) => {
    setHeader({ ...header, clientId: String(client.id) });
    setClientSearch(`${client.name} · ${client.rfc}`);
    setClientPickerOpen(false);
    setActiveClientIndex(-1);
  };

  const handleClientSearch = (text: string) => {
    setClientSearch(text);
    setHeader({ ...header, clientId: "" });
    setClientPickerOpen(true);
    setActiveClientIndex(-1);
  };

  const resetNewClientForm = () => {
    setNewClientName("");
    setNewClientRfc("");
    setNewClientEmail("");
    setNewClientEmailOptional1("");
    setNewClientEmailOptional2("");
    setNewClientCp("");
    setNewClientRegime("");
    setNewClientUse("");
    setShowOptionalClientFields(false);
    setNewClientStreet("");
    setNewClientExteriorNumber("");
    setNewClientInteriorNumber("");
    setNewClientNeighborhood("");
    setNewClientLocality("");
    setNewClientMunicipality("");
    setNewClientState("");
    setNewClientCountry("México");
  };

  const closeClientModal = () => {
    setClientModalOpen(false);
    resetNewClientForm();
  };

  const saveNewClient = async () => {
    if (!newClientName.trim()) {
      setToast({ type: "error", message: "El campo Nombre / Razón Social es obligatorio." });
      return;
    }
    if (!newClientRfc.trim()) {
      setToast({ type: "error", message: "El campo RFC es obligatorio." });
      return;
    }
    if (!newClientUse) {
      setToast({ type: "error", message: "El campo Uso de la factura es obligatorio." });
      return;
    }
    if (!newClientRegime) {
      setToast({ type: "error", message: "El campo Régimen fiscal es obligatorio." });
      return;
    }
    if (!newClientEmail.trim()) {
      setToast({ type: "error", message: "El campo E-Mail es obligatorio." });
      return;
    }
    if (!newClientCp.trim()) {
      setToast({ type: "error", message: "El campo C.P. es obligatorio." });
      return;
    }

    const fiscalInput: ClientFiscalInput = {
      rfc: newClientRfc,
      codigo_postal: newClientCp,
      regimen_fiscal: newClientRegime,
      uso_cfdi: newClientUse,
    };
    const fiscalErrors = clientFiscalErrors(fiscalInput, satCatalogs);
    const firstError = Object.values(fiscalErrors)[0];
    if (firstError) {
      setToast({ type: "error", message: firstError });
      return;
    }

    setSavingClient(true);
    const clientData: Client = {
      name: newClientName.trim(),
      rfc: newClientRfc.trim().toUpperCase(),
      email: newClientEmail.trim(),
      email_optional_1: newClientEmailOptional1.trim() || null,
      email_optional_2: newClientEmailOptional2.trim() || null,
      codigo_postal: newClientCp.trim(),
      regimen_fiscal: newClientRegime,
      uso_cfdi: newClientUse,
      calle: newClientStreet.trim(),
      no_exterior: newClientExteriorNumber.trim(),
      no_interior: newClientInteriorNumber.trim(),
      colonia: newClientNeighborhood.trim(),
      localidad: newClientLocality.trim(),
      municipio: newClientMunicipality.trim(),
      estado: newClientState,
      pais: newClientCountry,
    };

    try {
      const savedClient = await createClient(clientData);

      if (!savedClient.id) {
        throw new Error("El servidor no devolvió el cliente creado.");
      }

      setClients((current) => [...current, savedClient]);
      setHeader({ ...header, clientId: String(savedClient.id) });
      setClientSearch(`${savedClient.name} · ${savedClient.rfc}`);
      setToast({ type: "success", message: "Cliente agregado correctamente." });
      closeClientModal();
    } catch (error) {
      setToast({
        type: "error",
        message: errorMessage(error, "No fue posible guardar el cliente."),
      });
    } finally {
      setSavingClient(false);
    }
  };

  const headerPayload = () => ({
    client_id: Number(header.clientId),
    notes: header.notes.trim() || null,
    payment_form: header.paymentForm || null,
    payment_method: header.paymentMethod || null,
  });

  const saveHeader = async (event: React.FormEvent) => {
    event.preventDefault();
    if (busy || !header.clientId || paymentError) return;
    setBusy("header");
    try {
      if (sale) {
        await updateSale(sale.id, headerPayload());
        await refreshSale(sale.id);
        setToast({ type: "success", message: "Datos de la factura guardados." });
      } else {
        const created = await createSale(headerPayload());
        router.replace(`/pages/sales/${created.id}`);
      }
    } catch (error) {
      setToast({ type: "error", message: errorMessage(error, "No fue posible guardar la factura.") });
    } finally {
      setBusy(null);
    }
  };

  const chooseProduct = (productId: string) => {
    const product = products.find((candidate) => String(candidate.id) === productId);
    const taxRateId = product ? defaultTaxRateId(product, taxRates) : null;
    setLine({
      productId,
      quantity: line.quantity || "1",
      unitPrice: product ? String(product.precio_unitario) : "",
      taxRateId: taxRateId !== null ? String(taxRateId) : "",
    });
  };

  const addLine = async (event: React.FormEvent) => {
    event.preventDefault();
    if (!sale || busy || !line.productId || !(Number(line.quantity) > 0)) return;
    setBusy("line");
    try {
      await addSaleItem(sale.id, {
        product_id: Number(line.productId),
        quantity: Number(line.quantity),
        ...(line.unitPrice !== "" ? { unit_price: Number(line.unitPrice) } : {}),
        tax_rate_id: line.taxRateId ? Number(line.taxRateId) : null,
      });
      setLine(emptyLine);
      await refreshSale(sale.id);
    } catch (error) {
      setToast({ type: "error", message: errorMessage(error, "No fue posible agregar el concepto.") });
    } finally {
      setBusy(null);
    }
  };

  const updateQuantity = async (item: SaleItem, quantity: number) => {
    if (!sale || busyItemId !== null) return;
    setBusyItemId(item.id);
    try {
      await updateSaleItem(sale.id, item.id, { quantity });
      await refreshSale(sale.id);
    } catch (error) {
      setToast({ type: "error", message: errorMessage(error, "No fue posible actualizar el concepto.") });
    } finally {
      setBusyItemId(null);
    }
  };

  const removeLine = async (item: SaleItem) => {
    if (!sale || busyItemId !== null) return;
    setBusyItemId(item.id);
    try {
      await deleteSaleItem(sale.id, item.id);
      await refreshSale(sale.id);
    } catch (error) {
      setToast({ type: "error", message: errorMessage(error, "No fue posible quitar el concepto.") });
    } finally {
      setBusyItemId(null);
    }
  };

  const invoice = async () => {
    if (!sale || busy || !canInvoice) return;
    setBusy("invoice");
    try {
      const result = await invoiceSale(sale.id);
      router.push(`/pages/invoices/${result.invoice.id}`);
    } catch (error) {
      if (error instanceof SaleApiError && error.code === "SALE_NOT_BILLABLE") {
        setReadiness({ errors: error.issues, warnings: readiness.warnings });
      }
      setToast({ type: "error", message: errorMessage(error, "No fue posible facturar.") });
      setBusy(null);
    }
  };

  if (loading) {
    return <AppLayout><div className="flex min-h-[55vh] items-center justify-center" role="status" aria-label="Cargando factura"><Loader2 className="h-8 w-8 animate-spin text-blue-600" /></div></AppLayout>;
  }

  if (loadError) {
    return <AppLayout><div className="mx-auto max-w-xl py-16 text-center"><h1 className="text-xl font-bold text-[#0F172A]" role="alert">{loadError}</h1><Link href="/pages/sales" className="app-button-secondary mt-6">Volver a facturas</Link></div></AppLayout>;
  }

  return (
    <AppLayout>
      <main className="mx-auto max-w-5xl space-y-4 pb-24 sm:pb-2">
        <header className="flex items-start justify-between gap-3">
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <h1 className="text-2xl font-extrabold text-[#0F172A] sm:text-3xl">
                {sale ? sale.folio : "Nueva factura"}
              </h1>

              <BackLink href="/pages/sales" label="Volver" />
            </div>

            {sale && (
              <span className={`mt-3 ${getSaleStatusClass(sale.status)}`}>
                {getSaleStatusText(sale.status)}
              </span>
            )}
          </div>

          {sale?.invoice && (
            <Link
              href={`/pages/invoices/${sale.invoice.id}`}
              className="app-button-primary self-start"
            >
              <FileCheck2 className="h-4 w-4" />
              Ver factura {sale.invoice.folio}
            </Link>
          )}
        </header>

        <form onSubmit={saveHeader} className="app-card space-y-5 p-5 sm:p-6" aria-labelledby="sale-data-title">
          <div className="flex items-center justify-between gap-3">
            <h2 id="sale-data-title" className="font-bold text-[#0F172A]">Datos de la factura</h2>
            {editable && (
              <button type="button" onClick={() => setClientModalOpen(true)} className="app-button-primary shrink-0">
                <Plus className="h-4 w-4" />
                Agregar cliente
              </button>
            )}
          </div>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div id="sale-client" className="sm:col-span-2">
              <label htmlFor="sale-client-select" className="mb-2 block text-sm font-semibold text-[#0F172A]">Cliente</label>
              <div className="relative">
                <input
                  id="sale-client-select"
                  type="text"
                  role="combobox"
                  aria-expanded={clientPickerOpen}
                  aria-controls="sale-client-options"
                  aria-autocomplete="list"
                  value={clientSearch}
                  onChange={(event) => handleClientSearch(event.target.value)}
                  onFocus={() => setClientPickerOpen(true)}
                  onBlur={() => setClientPickerOpen(false)}
                  onKeyDown={(event) => {
                    if (!clientPickerOpen) return;
                    if (event.key === "ArrowDown") {
                      event.preventDefault();
                      setActiveClientIndex((current) => Math.min(current + 1, filteredClients.length - 1));
                    } else if (event.key === "ArrowUp") {
                      event.preventDefault();
                      setActiveClientIndex((current) => Math.max(current - 1, 0));
                    } else if (event.key === "Enter" && activeClientIndex >= 0 && filteredClients[activeClientIndex]) {
                      event.preventDefault();
                      chooseClient(filteredClients[activeClientIndex]);
                    } else if (event.key === "Escape") {
                      setClientPickerOpen(false);
                    }
                  }}
                  disabled={!editable}
                  className="box box-input"
                  placeholder="Busca por razón social o RFC"
                  autoComplete="off"
                  required
                />
                {clientPickerOpen && editable && (
                  <ul
                    id="sale-client-options"
                    role="listbox"
                    aria-label="Clientes encontrados"
                    className="absolute z-20 mt-1 max-h-64 w-full overflow-y-auto rounded-xl border border-[#E2E8F0] bg-white text-sm shadow-lg"
                  >
                    {filteredClients.length === 0 ? (
                      <li className="px-4 py-3 text-[#64748B]">No se encontraron clientes.</li>
                    ) : (
                      filteredClients.map((client, index) => (
                        <li key={client.id} role="option" aria-selected={header.clientId === String(client.id)}>
                          <button
                            type="button"
                            onMouseDown={(event) => event.preventDefault()}
                            onClick={() => chooseClient(client)}
                            className={`w-full px-4 py-2 text-left ${activeClientIndex === index ? "bg-blue-50" : "hover:bg-blue-50"}`}
                          >
                            <span className="font-semibold text-[#0F172A]">{client.name}</span>
                            <span className="ml-2 text-[#64748B]">· {client.rfc}</span>
                          </button>
                        </li>
                      ))
                    )}
                  </ul>
                )}
              </div>
            </div>
            <div id="sale-payment">
              <label htmlFor="sale-payment-form" className="mb-2 block text-sm font-semibold text-[#0F172A]">Forma de pago</label>
              <select id="sale-payment-form" value={header.paymentForm} onChange={(event) => setHeader({ ...header, paymentForm: event.target.value })} disabled={!editable} className="box box-input">
                <option value="">Predeterminada de la empresa</option>
                {paymentFormOptions(paymentForms, header.paymentForm).map((option) => <option key={option.value} value={option.value}>{option.label}</option>)}
              </select>
            </div>
            <div>
              <label htmlFor="sale-payment-method" className="mb-2 block text-sm font-semibold text-[#0F172A]">Método de pago</label>
              <select id="sale-payment-method" value={header.paymentMethod} onChange={(event) => setHeader({ ...header, paymentMethod: event.target.value as HeaderForm["paymentMethod"] })} disabled={!editable} className="box box-input">
                <option value="">Predeterminado de la empresa</option>
                {paymentMethodOptions.map((option) => <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>)}
              </select>
              <p className="mt-1 text-xs text-[#64748B]">PPD estará disponible cuando el sistema emita el complemento de pago.</p>
            </div>
            {paymentError && <p className="text-sm font-medium text-red-600 sm:col-span-2" role="alert">{paymentError}</p>}
            <div className="sm:col-span-2">
              <label htmlFor="sale-notes" className="mb-2 block text-sm font-semibold text-[#0F172A]">Notas</label>
              <textarea id="sale-notes" value={header.notes} onChange={(event) => setHeader({ ...header, notes: event.target.value })} disabled={!editable} maxLength={1000} rows={3} className="box box-input min-h-20 resize-y" />
            </div>
          </div>
          {editable && (
            <button type="submit" disabled={busy !== null || !header.clientId || Boolean(paymentError)} className="app-button-primary w-full sm:w-auto disabled:opacity-50">
              {busy === "header" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Save className="h-4 w-4" />}
              {sale ? "Guardar datos" : "Crear venta"}
            </button>
          )}
        </form>

        {sale && (
          <section id="sale-items" className="app-card overflow-hidden" aria-labelledby="sale-items-title">
            <div className="border-b border-[#E2E8F0] bg-[#F8FAFC] px-5 py-4 sm:px-6">
              <h2 id="sale-items-title" className="font-bold text-[#0F172A]">Conceptos</h2>
              <p className="mt-1 text-xs text-[#64748B]">Los importes los calcula el servidor.</p>
            </div>

            {editable && (
              <form onSubmit={addLine} className="grid grid-cols-1 gap-3 border-b border-[#E2E8F0] p-5 sm:grid-cols-2 sm:p-6 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)_minmax(0,1.4fr)_auto] lg:items-end" aria-label="Agregar concepto">
                <div>
                  <label htmlFor="line-product" className="mb-1 block text-xs font-semibold text-[#475569]">Producto</label>
                  <select id="line-product" value={line.productId} onChange={(event) => chooseProduct(event.target.value)} className="box box-input">
                    <option value="">Selecciona un producto</option>
                    {products.map((product) => <option key={product.id} value={product.id}>{product.name}</option>)}
                  </select>
                </div>
                <div>
                  <label htmlFor="line-quantity" className="mb-1 block text-xs font-semibold text-[#475569]">Cantidad</label>
                  <input id="line-quantity" type="number" min="0.001" step="any" inputMode="decimal" value={line.quantity} onChange={(event) => setLine({ ...line, quantity: event.target.value })} className="box box-input" />
                </div>
                <div>
                  <label htmlFor="line-price" className="mb-1 block text-xs font-semibold text-[#475569]">Precio unitario</label>
                  <input id="line-price" type="number" min="0" step="any" inputMode="decimal" value={line.unitPrice} onChange={(event) => setLine({ ...line, unitPrice: event.target.value })} placeholder={selectedProduct ? String(selectedProduct.precio_unitario) : ""} className="box box-input" />
                </div>
                <div>
                  <label htmlFor="line-tax" className="mb-1 block text-xs font-semibold text-[#475569]">Impuesto</label>
                  <select id="line-tax" value={line.taxRateId} onChange={(event) => setLine({ ...line, taxRateId: event.target.value })} className="box box-input">
                    <option value="">Sin impuesto</option>
                    {taxRates.map((taxRate) => <option key={taxRate.id} value={taxRate.id}>{taxRate.name}</option>)}
                  </select>
                </div>
                <button type="submit" disabled={busy !== null || !line.productId || !(Number(line.quantity) > 0)} className="app-button-primary disabled:opacity-50">
                  {busy === "line" ? <Loader2 className="h-4 w-4 animate-spin" /> : <Plus className="h-4 w-4" />}Agregar
                </button>
              </form>
            )}

            <SaleItems
              items={sale.items ?? []}
              currency={sale.currency}
              taxRates={taxRates}
              editable={editable}
              busyItemId={busyItemId}
              onUpdateQuantity={(item, quantity) => void updateQuantity(item, quantity)}
              onRemove={(item) => void removeLine(item)}
            />

            <dl className="space-y-2 border-t border-[#E2E8F0] p-5 text-sm sm:ml-auto sm:max-w-sm sm:p-6">
              <div className="flex justify-between"><dt className="text-[#64748B]">Subtotal</dt><dd className="tabular-nums">{formatInvoiceMoney(sale.subtotal, sale.currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-[#64748B]">Descuento</dt><dd className="tabular-nums">{formatInvoiceMoney(sale.discount_total, sale.currency)}</dd></div>
              <div className="flex justify-between"><dt className="text-[#64748B]">Impuestos</dt><dd className="tabular-nums">{formatInvoiceMoney(sale.tax_total, sale.currency)}</dd></div>
              {toCents(sale.taxes_withheld) !== 0 && (
                <div className="flex justify-between"><dt className="text-[#64748B]">Retenciones</dt><dd className="tabular-nums">−{formatInvoiceMoney(sale.taxes_withheld ?? "0", sale.currency)}</dd></div>
              )}
              <div className="flex justify-between border-t border-[#CBD5E1] pt-2 font-bold"><dt>Total</dt><dd className="tabular-nums text-emerald-600">{formatInvoiceMoney(sale.total, sale.currency)}</dd></div>
              {/* Fase 6.34: los totales son del backend (estilo CFDI); si la suma
                  visible de las líneas no coincide, se explica junto al total. */}
              {visibleLinesDifferFromTotal((sale.items ?? []).map((item) => item.total), sale.total) && (
                <p className="text-xs leading-snug text-[#64748B]" data-testid="rounding-note">{ROUNDING_NOTE}</p>
              )}
            </dl>
          </section>
        )}

        {sale && !sale.invoice && sale.status !== "cancelled" && (
          <SaleReadinessPanel errors={readiness.errors} warnings={readiness.warnings} items={sale.items ?? []} loading={readinessLoading} currency={sale.currency} />
        )}

        {sale && sale.status === "cancelled" && (
          <p className="app-card p-5 text-sm text-[#64748B]">La venta está cancelada y no puede facturarse.</p>
        )}

        {sale && !sale.invoice && sale.status !== "cancelled" && (
          <div className="sticky bottom-0 z-10 -mx-4 flex items-center justify-between gap-3 border-t border-[#E2E8F0] bg-white/95 p-4 backdrop-blur sm:static sm:mx-0 sm:justify-end sm:rounded-xl sm:border sm:bg-white">
            <p className="text-sm sm:hidden"><span className="text-[#64748B]">Total </span><span className="font-bold tabular-nums">{formatInvoiceMoney(sale.total, sale.currency)}</span></p>
            <button type="button" onClick={() => void invoice()} disabled={!canInvoice || busy !== null} className="app-button-primary disabled:opacity-50">
              {busy === "invoice" ? <><Loader2 className="h-4 w-4 animate-spin" />Facturando…</> : <><FileCheck2 className="h-4 w-4" />Facturar</>}
            </button>
          </div>
        )}
      </main>

      {clientModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4" role="dialog" aria-modal="true" aria-labelledby="new-client-title">
          <button type="button" aria-label="Cerrar modal" className="absolute inset-0 bg-black/70 backdrop-blur-sm" onClick={closeClientModal} disabled={savingClient} />
          <div className="relative max-h-[90vh] w-full max-w-4xl overflow-y-auto rounded-2xl border border-[#E2E8F0] bg-white shadow-2xl">
            <div className="sticky top-0 z-10 flex items-center justify-between border-b border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
              <h2 id="new-client-title" className="text-xl font-bold text-[#0F172A]">Agregar Nuevo Cliente</h2>
              <button type="button" aria-label="Cerrar" onClick={closeClientModal} disabled={savingClient} className="flex h-10 w-10 items-center justify-center rounded-xl text-slate-400 hover:bg-slate-100 hover:text-slate-700">
                <X className="h-5 w-5" />
              </button>
            </div>

            <div className="p-6">
              <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                <div className="md:col-span-2">
                  <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-name">Nombre / Razón Social:</label>
                  <input id="new-client-name" type="text" value={newClientName} onChange={(event) => setNewClientName(event.target.value)} placeholder="Nombre o razón social del cliente" className="box box-input" disabled={savingClient} />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-rfc">RFC:</label>
                  <input id="new-client-rfc" type="text" value={newClientRfc} onChange={(event) => {
                    setNewClientRfc(event.target.value.toUpperCase());
                    setNewClientRegime("");
                    setNewClientUse("");
                  }} placeholder="RFC del cliente" maxLength={13} className="box box-input" disabled={savingClient} />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-regime">Régimen fiscal:</label>
                  <div className="relative">
                    <select id="new-client-regime" aria-label="Régimen fiscal" value={newClientRegime} onChange={(event) => {
                      setNewClientRegime(event.target.value);
                      setNewClientUse("");
                    }} className="box box-input appearance-none" disabled={savingClient || !satCatalogs}>
                      <option value="">{satCatalogs ? "Seleccione un régimen" : "Cargando catálogo del SAT..."}</option>
                      {newClientRegimes.map((option) => <option key={option.code} value={option.code}>{option.code} - {option.description}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-use">Uso de la factura:</label>
                  <div className="relative">
                    <select id="new-client-use" aria-label="Uso de la factura" value={newClientUse} onChange={(event) => setNewClientUse(event.target.value)} className="box box-input appearance-none" disabled={savingClient || !satCatalogs}>
                      <option value="">{satCatalogs ? "Seleccione un uso" : "Cargando catálogo del SAT..."}</option>
                      {newClientUses.map((option) => <option key={option.code} value={option.code}>{option.code} - {option.description}</option>)}
                    </select>
                    <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                  </div>
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-email">E-Mail:</label>
                  <input id="new-client-email" type="email" value={newClientEmail} onChange={(event) => setNewClientEmail(event.target.value)} placeholder="correo@ejemplo.com" className="box box-input" disabled={savingClient} />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-email-optional-1">E-Mail opcional No.1:</label>
                  <input id="new-client-email-optional-1" type="email" value={newClientEmailOptional1} onChange={(event) => setNewClientEmailOptional1(event.target.value)} placeholder="correo@ejemplo.com" className="box box-input" disabled={savingClient} />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-email-optional-2">E-Mail opcional No.2:</label>
                  <input id="new-client-email-optional-2" type="email" value={newClientEmailOptional2} onChange={(event) => setNewClientEmailOptional2(event.target.value)} placeholder="correo@ejemplo.com" className="box box-input" disabled={savingClient} />
                </div>

                <div>
                  <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-cp">C.P.:</label>
                  <input id="new-client-cp" type="text" value={newClientCp} onChange={(event) => setNewClientCp(event.target.value)} placeholder="Código postal" maxLength={5} inputMode="numeric" className="box box-input" disabled={savingClient} />
                </div>

                <div className="md:col-span-2">
                  <button type="button" onClick={() => setShowOptionalClientFields((current) => !current)} className="flex items-center gap-2 text-[15px] font-semibold text-blue-600 hover:opacity-90 transition-opacity">
                    {showOptionalClientFields ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
                    {showOptionalClientFields ? "Ocultar datos opcionales" : "Agregar datos opcionales"}
                  </button>
                </div>

                {showOptionalClientFields && (
                  <div className="md:col-span-2">
                    <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-street">Calle</label>
                        <input id="new-client-street" type="text" value={newClientStreet} onChange={(event) => setNewClientStreet(event.target.value)} placeholder="Calle" className="box box-input" disabled={savingClient} />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-exterior">No. Exterior:</label>
                        <input id="new-client-exterior" type="text" value={newClientExteriorNumber} onChange={(event) => setNewClientExteriorNumber(event.target.value)} placeholder="Número exterior" className="box box-input" disabled={savingClient} />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-interior">No. Interior:</label>
                        <input id="new-client-interior" type="text" value={newClientInteriorNumber} onChange={(event) => setNewClientInteriorNumber(event.target.value)} placeholder="Número interior (opcional)" className="box box-input" disabled={savingClient} />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-neighborhood">Colonia:</label>
                        <input id="new-client-neighborhood" type="text" value={newClientNeighborhood} onChange={(event) => setNewClientNeighborhood(event.target.value)} placeholder="Colonia" className="box box-input" disabled={savingClient} />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-locality">Localidad:</label>
                        <input id="new-client-locality" type="text" value={newClientLocality} onChange={(event) => setNewClientLocality(event.target.value)} placeholder="Localidad (opcional)" className="box box-input" disabled={savingClient} />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-municipality">Municipio:</label>
                        <input id="new-client-municipality" type="text" value={newClientMunicipality} onChange={(event) => setNewClientMunicipality(event.target.value)} placeholder="Municipio" className="box box-input" disabled={savingClient} />
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-state">Estado:</label>
                        <div className="relative">
                          <select id="new-client-state" value={newClientState} onChange={(event) => setNewClientState(event.target.value)} className="box box-input appearance-none" disabled={savingClient}>
                            <option value="">Seleccione un estado</option>
                            {mexicanStates.map((state) => <option key={state} value={state}>{state}</option>)}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        </div>
                      </div>
                      <div>
                        <label className="mb-2 block text-sm font-semibold text-[#0F172A]" htmlFor="new-client-country">País:</label>
                        <div className="relative">
                          <select id="new-client-country" value={newClientCountry} onChange={(event) => setNewClientCountry(event.target.value)} className="box box-input appearance-none" disabled={savingClient}>
                            {countries.map((country) => <option key={country} value={country}>{country}</option>)}
                          </select>
                          <ChevronDown className="pointer-events-none absolute right-4 top-1/2 h-4 w-4 -translate-y-1/2 text-slate-400" />
                        </div>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </div>

            <div className="sticky bottom-0 flex justify-end gap-4 border-t border-[#E2E8F0] bg-[#F8FAFC] px-6 py-4">
              <button type="button" onClick={closeClientModal} disabled={savingClient} className="rounded-xl border border-red-100 bg-red-500 px-6 py-2 font-semibold text-white shadow-sm hover:bg-red-700">Cancelar</button>
              <button type="button" onClick={() => void saveNewClient()} disabled={savingClient} className="rounded-xl bg-blue-600 px-6 py-2 font-semibold text-white shadow-sm hover:bg-blue-700 disabled:cursor-not-allowed disabled:opacity-50">
                {savingClient ? <><Loader2 className="mr-2 h-4 w-4 animate-spin" />Guardando...</> : "Guardar Cliente"}
              </button>
            </div>
          </div>
        </div>
      )}

      {toast && <Toast {...toast} onClose={() => setToast(null)} />}
    </AppLayout>
  );
}
