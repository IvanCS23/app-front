import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, describe, expect, it, vi } from "vitest";
import AdminLoginPage from "./page";

const authMocks = vi.hoisted(() => ({
  loginAdmin: vi.fn(),
  push: vi.fn(),
  replace: vi.fn(),
  user: null as null | { role: string; must_change_password?: boolean },
  loading: false,
}));

vi.mock("next/navigation", () => ({
  useRouter: () => ({ push: authMocks.push, replace: authMocks.replace }),
}));

vi.mock("@/src/hooks/useAuth", () => ({
  useAuth: () => ({
    loginAdmin: authMocks.loginAdmin,
    user: authMocks.user,
    loading: authMocks.loading,
  }),
}));

beforeEach(() => {
  vi.clearAllMocks();
  authMocks.user = null;
  authMocks.loading = false;
});

describe("AdminLoginPage", () => {
  it("sends administrator credentials and opens the admin panel", async () => {
    const user = userEvent.setup();
    authMocks.loginAdmin.mockResolvedValue({
      role: "admin",
      must_change_password: false,
    });

    render(<AdminLoginPage />);
    await user.type(
      screen.getByLabelText(/Correo de administrador/),
      "admin@example.com",
    );
    await user.type(screen.getByLabelText("Contraseña"), "secret");
    await user.click(
      screen.getByRole("button", { name: /Acceder a Consola Administrativa/ }),
    );

    await waitFor(() =>
      expect(authMocks.loginAdmin).toHaveBeenCalledWith({
        email: "admin@example.com",
        password: "secret",
      }),
    );
    expect(authMocks.push).toHaveBeenCalledWith("/admin/panel");
  });

  it("routes admins with a temporary password to the password change page", async () => {
    const user = userEvent.setup();
    authMocks.loginAdmin.mockResolvedValue({
      role: "admin",
      must_change_password: true,
    });

    render(<AdminLoginPage />);
    await user.type(
      screen.getByLabelText(/Correo de administrador/),
      "admin@example.com",
    );
    await user.type(screen.getByLabelText("Contraseña"), "temporary");
    await user.click(
      screen.getByRole("button", { name: /Acceder a Consola Administrativa/ }),
    );

    await waitFor(() =>
      expect(authMocks.push).toHaveBeenCalledWith("/cambiar-contrasena"),
    );
  });

  it("shows only the generic backend message when authentication is rejected", async () => {
    const user = userEvent.setup();
    authMocks.loginAdmin.mockRejectedValue(
      new Error("Las credenciales proporcionadas son incorrectas."),
    );

    render(<AdminLoginPage />);
    await user.type(
      screen.getByLabelText(/Correo de administrador/),
      "member@example.com",
    );
    await user.type(screen.getByLabelText("Contraseña"), "secret");
    await user.click(
      screen.getByRole("button", { name: /Acceder a Consola Administrativa/ }),
    );

    expect((await screen.findByRole("alert")).textContent).toBe(
      "Las credenciales proporcionadas son incorrectas.",
    );
    expect(authMocks.push).not.toHaveBeenCalled();
  });
});
