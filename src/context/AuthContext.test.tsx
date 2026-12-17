import { fireEvent, render, screen, waitFor } from "@testing-library/react";
import { useContext } from "react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { AuthContext, AuthProvider } from "./AuthContext";
import { DASHBOARD_TIP_DISMISSED_KEY } from "@/src/data/dashboardTip";

vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn(), replace: vi.fn() }) }));

const cachedUser = { id: 7, name: "Admin E2E", email: "admin@example.com", must_change_password: false };

function Probe() {
  const auth = useContext(AuthContext);
  return <p data-testid="probe">{auth?.loading ? "cargando" : (auth?.user?.name ?? "sin usuario")}</p>;
}

function LoginProbe() {
  const auth = useContext(AuthContext);
  return <button onClick={() => void auth?.login({ email: "admin@example.com", password: "password" })}>Iniciar sesión</button>;
}

// AuthProvider envuelve window.fetch (aviso de contraseña temporal, 6.32): se
// verifica sobre el espía original.
let fetchSpy: ReturnType<typeof vi.fn>;

function mockMe(response: (() => Promise<Response>) | Response) {
  fetchSpy = vi.fn(async () => (typeof response === "function" ? response() : response));
  vi.stubGlobal("fetch", fetchSpy);
}

beforeEach(() => {
  localStorage.setItem("api_token", "token-valido");
  localStorage.setItem("auth_user", JSON.stringify(cachedUser));
});

afterEach(() => {
  localStorage.clear();
  vi.unstubAllGlobals();
});

describe("GET /api/user al cargar (Fase 6.35, D10)", () => {
  it.each([
    ["429 (límite de peticiones)", () => mockMe(new Response(JSON.stringify({ message: "Too Many Attempts." }), { status: 429 }))],
    ["500", () => mockMe(new Response(JSON.stringify({ message: "Server Error" }), { status: 500 }))],
    ["error de red", () => mockMe(() => Promise.reject(new TypeError("Failed to fetch")))],
  ])("con %s conserva el token y el usuario guardado", async (_label, arrange) => {
    arrange();
    render(<AuthProvider><Probe /></AuthProvider>);

    await waitFor(() => expect(fetchSpy).toHaveBeenCalled());
    await waitFor(() => expect(screen.getByTestId("probe")).toHaveTextContent("Admin E2E"));
    expect(localStorage.getItem("api_token")).toBe("token-valido");
    expect(localStorage.getItem("auth_user")).not.toBeNull();
  });

  it("con 401 cierra la sesión", async () => {
    mockMe(new Response(JSON.stringify({ message: "Unauthenticated." }), { status: 401 }));
    render(<AuthProvider><Probe /></AuthProvider>);

    await waitFor(() => expect(localStorage.getItem("api_token")).toBeNull());
    expect(localStorage.getItem("auth_user")).toBeNull();
    expect(screen.getByTestId("probe")).toHaveTextContent("sin usuario");
  });

  it("con 200 actualiza el usuario", async () => {
    mockMe(new Response(JSON.stringify({ user: { ...cachedUser, name: "Nombre nuevo" } }), { status: 200 }));
    render(<AuthProvider><Probe /></AuthProvider>);

    await waitFor(() => expect(screen.getByTestId("probe")).toHaveTextContent("Nombre nuevo"));
    expect(localStorage.getItem("api_token")).toBe("token-valido");
  });

  it.each([
    ["200", () => new Response(JSON.stringify({ user: { ...cachedUser, name: "Sesión anterior" } }), { status: 200 })],
    ["401", () => new Response(JSON.stringify({ message: "Unauthenticated." }), { status: 401 })],
  ])("un %s tardío de la sesión anterior no toca la sesión nueva", async (_label, lateResponse) => {
    let answerMe: (response: Response) => void = () => {};
    vi.stubGlobal("fetch", vi.fn((url: string) =>
      url.endsWith("/api/user")
        ? new Promise<Response>((resolve) => { answerMe = resolve; })
        : Promise.resolve(new Response(JSON.stringify({ token: "nuevo-token", user: { ...cachedUser, name: "Sesión nueva" } }), { status: 200 }))
    ));
    render(<AuthProvider><Probe /><LoginProbe /></AuthProvider>);
    fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));
    await waitFor(() => expect(screen.getByTestId("probe")).toHaveTextContent("Sesión nueva"));

    answerMe(lateResponse());
    await new Promise((resolve) => setTimeout(resolve, 0));

    expect(screen.getByTestId("probe")).toHaveTextContent("Sesión nueva");
    expect(localStorage.getItem("api_token")).toBe("nuevo-token");
    expect(JSON.parse(localStorage.getItem("auth_user")!).name).toBe("Sesión nueva");
  });

  it("un nuevo inicio de sesión permite mostrar el tip otra vez", async () => {
    localStorage.removeItem("api_token");
    localStorage.setItem(DASHBOARD_TIP_DISMISSED_KEY, "true");
    mockMe(new Response(JSON.stringify({ token: "nuevo-token", user: cachedUser }), { status: 200 }));
    render(<AuthProvider><LoginProbe /></AuthProvider>);

    fireEvent.click(screen.getByRole("button", { name: "Iniciar sesión" }));

    await waitFor(() => expect(localStorage.getItem("api_token")).toBe("nuevo-token"));
    expect(localStorage.getItem(DASHBOARD_TIP_DISMISSED_KEY)).toBeNull();
  });
});
