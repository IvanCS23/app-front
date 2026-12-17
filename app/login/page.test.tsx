import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthProvider } from "@/src/context/AuthContext";
import { API_URL } from "@/src/config/api";
import LoginPage from "./page";

const navigation = vi.hoisted(() => ({ push: vi.fn(), replace: vi.fn() }));
vi.mock("next/navigation", () => ({ useRouter: () => navigation, usePathname: () => "/login" }));

const GENERIC_ERROR = "Las credenciales proporcionadas son incorrectas.";

function mockLogin(body: unknown, status: number) {
  return vi.spyOn(globalThis, "fetch").mockImplementation(async () => new Response(JSON.stringify(body), { status }));
}

async function submitLogin() {
  const user = userEvent.setup();
  render(<AuthProvider><LoginPage /></AuthProvider>);
  await user.type(screen.getByLabelText("Correo electrónico"), "alguien@example.com");
  await user.type(screen.getByLabelText("Contraseña"), "Clave-2026");
  const form = screen.getByLabelText("Contraseña").closest("form")!;
  await user.click(within(form).getByRole("button", { name: "Iniciar sesión" }));
}

beforeEach(() => {
  localStorage.clear();
  navigation.push.mockReset();
  navigation.replace.mockReset();
});

afterEach(() => {
  vi.restoreAllMocks();
  window.history.replaceState(null, "", "/");
});

describe("/login", () => {
  it("manda el portal app y entra al panel", async () => {
    const fetchSpy = mockLogin({ token: "t", user: { id: 1, name: "Cliente", role: "client" } }, 200);

    await submitLogin();

    await waitFor(() => expect(navigation.push).toHaveBeenCalledWith("/pages/dashboard"));
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe(`${API_URL}/api/login`);
    expect(JSON.parse(String(init?.body))).toEqual({ email: "alguien@example.com", password: "Clave-2026", portal: "app" });
  });

  it("al fallar muestra sólo el mensaje genérico del backend y no guarda sesión", async () => {
    mockLogin({ message: GENERIC_ERROR, errors: { email: [GENERIC_ERROR] } }, 422);

    await submitLogin();

    expect((await screen.findByRole("alert")).textContent).toBe(GENERIC_ERROR);
    expect(localStorage.getItem("api_token")).toBeNull();
    expect(navigation.push).not.toHaveBeenCalled();
  });

  it.each(["invalid_credentials", "not_client"])("el error social %s muestra el mismo mensaje genérico", (code) => {
    window.history.replaceState(null, "", `/login?social_error=${code}`);

    render(<AuthProvider><LoginPage /></AuthProvider>);

    expect(screen.getByRole("alert").textContent).toBe(GENERIC_ERROR);
  });
});
