import { beforeEach, describe, expect, it, vi } from "vitest";
import { encryptSecret } from "@/lib/secret-box";
import { makeStore } from "./helpers";

const mocks = vi.hoisted(() => ({
  updateStore: vi.fn(),
  refresh: vi.fn(),
}));

vi.mock("@/lib/data/db", () => ({ updateStore: mocks.updateStore }));
vi.mock("@/lib/mercadopago-oauth", () => ({
  refreshMpAccessToken: mocks.refresh,
}));

import { getValidMpToken, hasMpConnection } from "@/lib/mercadopago-token";

function storeWithTokens(expiresAt: string) {
  return makeStore({
    id: "store-1",
    mpAccessToken: encryptSecret("APP_USR-old"),
    mpRefreshToken: encryptSecret("TG-old"),
    mpTokenExpiresAt: expiresAt,
    mpConnectionStatus: "connected",
  });
}

beforeEach(() => {
  vi.stubEnv("MP_TOKEN_ENCRYPTION_KEY", "k".repeat(32));
  mocks.updateStore.mockReset();
  mocks.refresh.mockReset();
  mocks.updateStore.mockResolvedValue(undefined);
});

describe("getValidMpToken", () => {
  it("usa el token actual si todavía no vence", async () => {
    const store = storeWithTokens(
      new Date(Date.now() + 60 * 60 * 1000).toISOString(),
    );

    await expect(getValidMpToken(store)).resolves.toBe("APP_USR-old");
    expect(mocks.refresh).not.toHaveBeenCalled();
  });

  it("renueva y persiste los tokens cuando está por vencer", async () => {
    const store = storeWithTokens(new Date(Date.now() - 1000).toISOString());
    mocks.refresh.mockResolvedValue({
      ok: true,
      tokens: {
        accessToken: "APP_USR-new",
        refreshToken: "TG-new",
        expiresIn: 3600,
        userId: "123",
        scope: "offline_access",
      },
    });

    await expect(getValidMpToken(store)).resolves.toBe("APP_USR-new");

    expect(mocks.refresh).toHaveBeenCalledWith("TG-old");
    expect(mocks.updateStore).toHaveBeenCalledWith(
      "store-1",
      expect.objectContaining({
        mpConnectionStatus: "connected",
      }),
    );

    const patch = mocks.updateStore.mock.calls[0][1] as {
      mpAccessToken: string;
      mpRefreshToken: string;
    };
    expect(patch.mpAccessToken).not.toContain("APP_USR-new");
    expect(patch.mpRefreshToken).not.toContain("TG-new");
  });

  it("marca la conexión como revocada si Mercado Pago rechaza el refresh", async () => {
    const store = storeWithTokens(new Date(Date.now() - 1000).toISOString());
    mocks.refresh.mockResolvedValue({ ok: false, error: "invalid_grant" });

    await expect(getValidMpToken(store)).resolves.toBeNull();
    expect(mocks.updateStore).toHaveBeenCalledWith("store-1", {
      mpConnectionStatus: "revoked",
    });
  });

  it("marca la conexión como vencida si el refresh falla y el token ya expiró", async () => {
    const store = storeWithTokens(new Date(Date.now() - 1000).toISOString());
    mocks.refresh.mockResolvedValue({ ok: false, error: "unavailable" });

    await expect(getValidMpToken(store)).resolves.toBeNull();
    expect(mocks.updateStore).toHaveBeenCalledWith("store-1", {
      mpConnectionStatus: "expired",
    });
  });

  it("deduplica refreshes simultáneos", async () => {
    const store = storeWithTokens(new Date(Date.now() - 1000).toISOString());
    mocks.refresh.mockResolvedValue({
      ok: true,
      tokens: {
        accessToken: "APP_USR-new",
        refreshToken: "TG-new",
        expiresIn: 3600,
        userId: null,
        scope: null,
      },
    });

    const [first, second] = await Promise.all([
      getValidMpToken(store),
      getValidMpToken(store),
    ]);

    expect(first).toBe("APP_USR-new");
    expect(second).toBe("APP_USR-new");
    expect(mocks.refresh).toHaveBeenCalledTimes(1);
  });
});

describe("hasMpConnection", () => {
  it("considera access o refresh token", () => {
    expect(hasMpConnection(makeStore())).toBe(false);
    expect(
      hasMpConnection(makeStore({ mpAccessToken: "APP_USR-token" })),
    ).toBe(true);
    expect(
      hasMpConnection(makeStore({ mpRefreshToken: "TG-token" })),
    ).toBe(true);
  });
});
