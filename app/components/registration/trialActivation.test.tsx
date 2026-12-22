import type { ReactNode } from "react";
import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { API_URL } from "@/src/config/api";
import type { AuthUser } from "@/src/services/auth.services";
import SubscriptionsPage from "@/app/pages/subscriptions/page";
import RegistrationNotices from "./RegistrationNotices";

/*
 * "Activar prueba" en el aviso del panel y en /pages/subscriptions, con la
 * API simulada: POST /api/billing/trial/activate y GET /api/billing/stamps.
 */
const auth = vi.hoisted(() => ({ user: null as AuthUser | null, setUser: vi.fn() }));
const navigation = vi.hoisted(() => ({ pathname: "/pages/dashboard" }));
vi.mock("@/src/hooks/useAuth", () => ({ useAuth: () => auth }));
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), back: vi.fn() }), usePathname: () => navigation.pathname }));
vi.mock("@/app/components/layout/AppLayout", async () => {
  const { default: Notices } = await import("./RegistrationNotices");
  return { default: ({ children }: { children: ReactNode }) => <><Notices />{children}</> };
});

const BUTTON = "Activar prueba";
const available = { active: false, status: "available", missing_requirements: [] as string[], total: 3, used: 0, remaining: 3, expires_at: null as string | null };
const active = { ...available, active: true, status: "active", expires_at: "2027-01-15" };

let trial: typeof available;
let activate: () => Response;
let calls: string[];

function json(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), { status, headers: { "Content-Type": "application/json" } });
}

function client(extra: Partial<AuthUser> = {}, company: Partial<NonNullable<AuthUser["company"]>> = {}): AuthUser {
  return {
    id: 1,
    name: "Ana López",
    email: "ana@example.com",
    avatar: null,
    role: "client",
    email_verified_at: "2026-12-09T10:00:00Z",
    company: {
      id: 7,
      nombre: "Ana López",
      rfc: "LORA800101AB1",
      plan: null,
      integration_status: "connected",
      fiscal_data_complete: true,
      pac_setup: { status: "ready", error_code: null, message: null, can_retry: false },
      ...company,
    },
    ...extra,
  };
}

beforeEach(() => {
  localStorage.setItem("api_token", "token-de-prueba");
  auth.user = client();
  navigation.pathname = "/pages/dashboard";
  trial = available;
  calls = [];
  activate = () => {
    trial = active;
    return json({ trial: active }, 201);
  };
  vi.stubGlobal("fetch", vi.fn(async (url: string, init?: RequestInit) => {
    const call = `${init?.method ?? "GET"} ${url.replace(API_URL, "")}`;
    calls.push(call);
    if (call === "GET /api/billing/stamps") return json({ stamp_balance: {}, trial });
    // Parte 2: /pages/subscriptions además lee el catálogo y el plan actual.
    if (call === "GET /api/billing/packages") return json({ data: [] });
    if (call === "GET /api/billing/me") return json({ balance: { unlimited: false, available: 0, subscription_ends_on: null, packages: [] }, subscription: null, orders: [] });
    if (call === "POST /api/billing/trial/activate") return activate();
    throw new Error(`Llamada inesperada: ${call}`);
  }));
});

afterEach(() => {
  vi.unstubAllGlobals();
  localStorage.clear();
});

const posts = () => calls.filter((call) => call.startsWith("POST"));
/** Lo que lee la prueba (y el saldo), sin el catálogo de paquetes. */
const trialCalls = () => calls.filter((call) => call !== "GET /api/billing/packages");

describe.each([
  ["el aviso del panel", "/pages/dashboard", () => <RegistrationNotices />],
  ["/pages/subscriptions", "/pages/subscriptions", () => <SubscriptionsPage />],
])("Activar prueba en %s", (_place, pathname, screenUnderTest) => {
  beforeEach(() => {
    navigation.pathname = pathname;
  });

  it("pide confirmación, activa una vez y recarga el saldo", async () => {
    const user = userEvent.setup();
    render(screenUnderTest());

    await user.click(await screen.findByRole("button", { name: BUTTON }));
    const dialog = screen.getByRole("dialog");
    expect(dialog).toHaveTextContent("sólo una vez");
    expect(posts()).toEqual([]);

    await user.click(within(dialog).getByRole("button", { name: "Activar prueba" }));

    expect(await screen.findByRole("note")).toHaveTextContent("Te quedan 3 de 3 facturas de prueba (vence el 15/01/2027)");
    expect(posts()).toEqual(["POST /api/billing/trial/activate"]);
    expect(calls.slice(calls.indexOf("POST /api/billing/trial/activate") + 1)).toContain("GET /api/billing/stamps");
    await waitFor(() => expect(screen.queryByRole("button", { name: BUTTON })).not.toBeInTheDocument());
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });

  it("cancelar no activa nada", async () => {
    const user = userEvent.setup();
    render(screenUnderTest());

    await user.click(await screen.findByRole("button", { name: BUTTON }));
    await user.click(screen.getByRole("button", { name: "Cancelar" }));

    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
    expect(posts()).toEqual([]);
  });

  it("con requisitos pendientes está deshabilitado y dice cuáles", async () => {
    trial = { ...available, missing_requirements: ["email_verified", "fiscal_data", "pac_setup"] };
    render(screenUnderTest());

    const button = await screen.findByRole("button", { name: BUTTON });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription(
      "Para activarla falta: confirmar tu correo, completar tus datos fiscales y terminar tu alta de facturación."
    );
  });

  it("si el backend la rechaza muestra el motivo y vuelve a leer los requisitos", async () => {
    const user = userEvent.setup();
    activate = () => {
      trial = { ...available, missing_requirements: ["pac_setup"] };
      return json({ code: "TRIAL_REQUIREMENTS_MISSING", message: "Todavía no puedes activar la prueba: faltan requisitos.", missing_requirements: ["pac_setup"] }, 422);
    };
    render(screenUnderTest());

    await user.click(await screen.findByRole("button", { name: BUTTON }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Activar prueba" }));

    expect(await screen.findByRole("alert")).toHaveTextContent("Todavía no puedes activar la prueba");
    await waitFor(() => expect(screen.getByRole("button", { name: BUTTON })).toBeDisabled());
    expect(screen.getByRole("button", { name: BUTTON })).toHaveAccessibleDescription("Para activarla falta: terminar tu alta de facturación.");
  });

  it("si ya se había activado en otra pestaña (409) muestra la prueba vigente", async () => {
    const user = userEvent.setup();
    activate = () => {
      trial = active;
      return json({ code: "TRIAL_ALREADY_USED", message: "Tu empresa ya activó su prueba; sólo se puede una vez." }, 409);
    };
    render(screenUnderTest());

    await user.click(await screen.findByRole("button", { name: BUTTON }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Activar prueba" }));

    expect(await screen.findByRole("note")).toHaveTextContent("Te quedan 3 de 3");
    expect(screen.queryByRole("button", { name: BUTTON })).not.toBeInTheDocument();
  });

  it.each(["expired", "used", "unavailable"])("con la prueba %s no se ofrece activarla", async (status) => {
    trial = { ...available, status };
    render(screenUnderTest());

    await waitFor(() => expect(calls).toContain("GET /api/billing/stamps"));
    await new Promise((resolve) => setTimeout(resolve, 0));
    expect(screen.queryByRole("button", { name: BUTTON })).not.toBeInTheDocument();
  });

  it("una empresa dada de alta por el operador también la puede activar", async () => {
    const user = userEvent.setup();
    auth.user = client({}, { pac_setup: null });
    render(screenUnderTest());

    await user.click(await screen.findByRole("button", { name: BUTTON }));
    await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Activar prueba" }));

    expect(await screen.findByRole("note")).toHaveTextContent("Te quedan 3 de 3");
    expect(posts()).toEqual(["POST /api/billing/trial/activate"]);
  });

  it("sin organización vinculada está deshabilitado y explica quién la vincula", async () => {
    auth.user = client({}, { pac_setup: null });
    trial = { ...available, missing_requirements: ["pac_organization"] };
    render(screenUnderTest());

    const button = await screen.findByRole("button", { name: BUTTON });
    expect(button).toBeDisabled();
    expect(button).toHaveAccessibleDescription("Para activarla falta: que soporte vincule tu organización de facturación.");
  });

  it("otro rol no la ve; el saldo sólo se lee para el plan de la empresa en /pages/subscriptions", async () => {
    auth.user = client({ role: "accountant" });
    render(screenUnderTest());

    await new Promise((resolve) => setTimeout(resolve, 0));
    const forPlan = pathname === "/pages/subscriptions" ? ["GET /api/billing/me", "GET /api/billing/stamps"] : [];
    expect([...trialCalls()].sort()).toEqual(forPlan);
    expect(screen.queryByRole("button", { name: BUTTON })).not.toBeInTheDocument();
  });
});

it("en /pages/subscriptions el botón aparece una sola vez, no también en el aviso", async () => {
  navigation.pathname = "/pages/subscriptions";
  render(<SubscriptionsPage />);

  expect(await screen.findAllByRole("button", { name: BUTTON })).toHaveLength(1);
});

it("en /pages/subscriptions el saldo se lee una sola vez para el aviso, la prueba y el plan, también al activar", async () => {
  const user = userEvent.setup();
  navigation.pathname = "/pages/subscriptions";
  render(<SubscriptionsPage />);

  await user.click(await screen.findByRole("button", { name: BUTTON }));
  await waitFor(() => expect(calls).toContain("GET /api/billing/me"));
  const stamps = () => calls.filter((call) => call === "GET /api/billing/stamps");
  expect(stamps()).toHaveLength(1);

  await user.click(within(screen.getByRole("dialog")).getByRole("button", { name: "Activar prueba" }));

  expect(await screen.findByRole("note")).toHaveTextContent("Te quedan 3 de 3");
  expect(stamps()).toHaveLength(2);
});
