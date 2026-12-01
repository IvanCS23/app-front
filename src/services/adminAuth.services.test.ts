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
  it("allows admin accounts through the existing API login", async () => {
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
    expect(fetchMock).toHaveBeenCalledWith(
      `${API_URL}/api/login`,
      expect.objectContaining({ method: "POST" }),
    );
  });

  it("rejects and revokes sessions for non-admin roles", async () => {
    const fetchMock = vi
      .fn()
      .mockResolvedValueOnce(
        jsonResponse({
          token: "member-token",
          user: { id: 2, role: "sales" },
        }),
      )
      .mockResolvedValueOnce(new Response(null, { status: 204 }));
    vi.stubGlobal("fetch", fetchMock);

    await expect(
      adminLoginRequest({ email: "member@example.com", password: "secret" }),
    ).rejects.toThrow("Esta cuenta no tiene permisos");
    expect(fetchMock).toHaveBeenNthCalledWith(
      2,
      `${API_URL}/api/logout`,
      expect.objectContaining({
        method: "POST",
        headers: expect.objectContaining({
          Authorization: "Bearer member-token",
        }),
      }),
    );
  });
});
