import { afterEach, describe, expect, it, vi } from "vitest";
import { API_URL } from "@/src/config/api";
import { adminLoginRequest } from "./adminAuth.services";

function jsonResponse(body: unknown, status = 200): Response {
  return new Response(JSON.stringify(body), {
    status,
    headers: { "Content-Type": "application/json" },
  });
}

afterEach(() => {
  vi.unstubAllGlobals();
});

describe("adminLoginRequest", () => {
  it("logs in through the existing API login with the admin portal", async () => {
    const fetchMock = vi.fn().mockResolvedValue(
      jsonResponse({
        token: "admin-token",
        user: { id: 1, role: "admin" },
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      adminLoginRequest({ email: "admin@example.com", password: "secret" }),
    ).resolves.toMatchObject({
      token: "admin-token",
      user: { role: "admin" },
    });
    expect(fetchMock).toHaveBeenCalledTimes(1);
    const [url, init] = fetchMock.mock.calls[0];
    expect(url).toBe(`${API_URL}/api/login`);
    expect(init.method).toBe("POST");
    expect(JSON.parse(init.body)).toEqual({
      email: "admin@example.com",
      password: "secret",
      portal: "admin",
    });
  });

  it("fails with the backend's generic message only", async () => {
    const message = "Las credenciales proporcionadas son incorrectas.";
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(jsonResponse({ message, errors: { email: [message] } }, 422)),
    );

    await expect(
      adminLoginRequest({ email: "member@example.com", password: "secret" }),
    ).rejects.toThrow(new Error(message));
  });
});
