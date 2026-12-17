import type { ReactNode } from "react";
import { render, screen, waitFor } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AdminLayout from "@/app/admin/layout";
import AppLayout from "@/app/components/layout/AppLayout";
import { AuthProvider } from "@/src/context/AuthContext";
import { API_URL } from "@/src/config/api";

/*
 * Las dos consolas comparten localStorage: la sesión de un portal abierta en
 * el otro se cierra y se vuelve a su login, sin explicar el motivo.
 */
const navigation = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn(), pathname: "/admin/panel" }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation, usePathname: () => navigation.pathname }));
vi.mock("@/app/components/layout/Navbar", () => ({ default: () => <nav /> }));
vi.mock("@/app/components/layout/Sidebar", () => ({ default: () => <aside /> }));
vi.mock("@/app/components/layout/AdminSidebar", () => ({ default: () => <aside /> }));
vi.mock("@/app/components/registration/RegistrationNotices", () => ({ default: () => null }));

let calls: string[];

function openSession(role: string, extra: Record<string, unknown> = {}) {
  const user = { id: 7, name: "Persona", email: "persona@example.com", avatar: null, role, company: null, ...extra };
  localStorage.setItem("api_token", "token-abierto");
  localStorage.setItem("auth_user", JSON.stringify(user));
  vi.spyOn(globalThis, "fetch").mockImplementation(async (input, init) => {
    const authorization = new Headers(init?.headers).get("Authorization");
    calls.push(`${init?.method ?? "GET"} ${String(input).replace(API_URL, "")} ${authorization}`);
    return new Response(JSON.stringify({ user }), { status: 200 });
  });
}

function renderLayout(layout: ReactNode) {
  return render(<AuthProvider>{layout}</AuthProvider>);
}

async function expectSessionClosed(loginPath: string) {
  await waitFor(() => expect(navigation.replace).toHaveBeenCalledWith(loginPath));
  // También cuando ya respondió el GET /api/user que estaba en camino.
  await waitFor(() => expect(calls).toContain("POST /api/logout Bearer token-abierto"));
  await new Promise((resolve) => setTimeout(resolve, 0));
  expect(calls.filter((call) => call.startsWith("POST /api/logout"))).toHaveLength(1);
  expect(localStorage.getItem("api_token")).toBeNull();
  expect(localStorage.getItem("auth_user")).toBeNull();
  expect(new Set(navigation.replace.mock.calls.flat())).toEqual(new Set([loginPath]));
  expect(navigation.push).not.toHaveBeenCalled();
  expect(screen.queryByText("Contenido protegido")).not.toBeInTheDocument();
  expect(screen.queryByRole("alert")).not.toBeInTheDocument();
}

beforeEach(() => {
  calls = [];
  localStorage.clear();
  navigation.push.mockReset();
  navigation.replace.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("layout de /admin/*", () => {
  beforeEach(() => {
    navigation.pathname = "/admin/panel";
  });

  it.each(["client", "accountant", "sales", "employee"])("cierra la sesión de %s y manda a /admin/login", async (role) => {
    openSession(role);

    renderLayout(<AdminLayout><p>Contenido protegido</p></AdminLayout>);

    await expectSessionClosed("/admin/login");
  });

  it("deja pasar al admin", async () => {
    openSession("admin");

    renderLayout(<AdminLayout><p>Contenido protegido</p></AdminLayout>);

    expect(await screen.findByText("Contenido protegido")).toBeInTheDocument();
    expect(localStorage.getItem("api_token")).toBe("token-abierto");
    expect(navigation.replace).not.toHaveBeenCalled();
  });

  it("/admin/login no cierra la sesión de la app por sólo abrirla", async () => {
    navigation.pathname = "/admin/login";
    openSession("client");

    renderLayout(<AdminLayout><p>Formulario</p></AdminLayout>);

    expect(await screen.findByText("Formulario")).toBeInTheDocument();
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(localStorage.getItem("api_token")).toBe("token-abierto");
  });
});

describe("AppLayout", () => {
  beforeEach(() => {
    navigation.pathname = "/pages/dashboard";
  });

  it.each([
    ["admin", {}],
    ["admin con contraseña temporal", { must_change_password: true }],
  ])("cierra la sesión de un %s y manda a /login", async (_label, extra) => {
    openSession("admin", extra);

    renderLayout(<AppLayout><p>Contenido protegido</p></AppLayout>);

    await expectSessionClosed("/login");
  });

  it.each(["client", "accountant", "sales", "employee"])("deja pasar a %s", async (role) => {
    openSession(role);

    renderLayout(<AppLayout><p>Contenido protegido</p></AppLayout>);

    expect(await screen.findByText("Contenido protegido")).toBeInTheDocument();
    await waitFor(() => expect(calls).toHaveLength(1));
    expect(localStorage.getItem("api_token")).toBe("token-abierto");
    expect(navigation.replace).not.toHaveBeenCalled();
  });
});
