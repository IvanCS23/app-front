import { afterEach, describe, expect, it, vi } from "vitest";
import { exchangeSocialCode, normalizeSocialError } from "./socialAuth.services";

afterEach(() => {
  vi.restoreAllMocks();
});

describe("error social de una cuenta que no entra por la app", () => {
  it("el código antiguo not_client se convierte al genérico (no queda en la URL de /login)", () => {
    expect(normalizeSocialError("not_client")).toBe("invalid_credentials");
    expect(normalizeSocialError("invalid_credentials")).toBe("invalid_credentials");
  });

  it.each(["INVALID_CREDENTIALS", "NOT_CLIENT"])("un canje rechazado con %s da el mensaje genérico", async (code) => {
    vi.spyOn(globalThis, "fetch").mockResolvedValue(new Response(JSON.stringify({ code }), { status: 422 }));

    await expect(exchangeSocialCode("codigo", "verifier")).rejects.toMatchObject({
      code: "invalid_credentials",
      message: "Las credenciales proporcionadas son incorrectas.",
    });
  });
});
