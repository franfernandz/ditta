import { afterEach, describe, expect, it, vi } from "vitest";
import {
  buildMpAuthorizationUrl,
  createOAuthState,
  decodeOAuthState,
  exchangeMpAuthorizationCode,
  refreshMpAccessToken,
} from "@/lib/mercadopago-oauth";
import {
  decryptSecret,
  encryptSecret,
  isEncryptedSecret,
} from "@/lib/secret-box";

function mockResponse(payload: unknown, ok = true, status = 200): Response {
  return {
    ok,
    status,
    json: async () => payload,
    text: async () => JSON.stringify(payload),
  } as Response;
}

function configureOAuth() {
  vi.stubEnv("MP_CLIENT_ID", "client-id");
  vi.stubEnv("MP_CLIENT_SECRET", "client-secret");
  vi.stubEnv("MP_REDIRECT_URI", "https://ditta.test/api/integrations/mercadopago/callback");
}

afterEach(() => {
  vi.unstubAllGlobals();
  vi.unstubAllEnvs();
  vi.useRealTimers();
});

describe("cifrado de secretos", () => {
  it("cifra y descifra un token", () => {
    vi.stubEnv("MP_TOKEN_ENCRYPTION_KEY", "x".repeat(32));
    const encrypted = encryptSecret("APP_USR-token-secreto");

    expect(encrypted).not.toContain("APP_USR");
    expect(isEncryptedSecret(encrypted)).toBe(true);
    expect(decryptSecret(encrypted)).toBe("APP_USR-token-secreto");
  });

  it("devuelve tokens viejos en texto plano", () => {
    expect(isEncryptedSecret("APP_USR-legacy")).toBe(false);
    expect(decryptSecret("APP_USR-legacy")).toBe("APP_USR-legacy");
  });

  it("trata un token cifrado corrupto como no disponible", () => {
    vi.stubEnv("MP_TOKEN_ENCRYPTION_KEY", "x".repeat(32));
    expect(decryptSecret("v1.a.b.c")).toBeNull();
  });
});

describe("state de OAuth", () => {
  it("firma y valida el state", () => {
    vi.stubEnv("SESSION_SECRET", "s".repeat(32));
    const { value, nonce } = createOAuthState("store-1");
    const state = decodeOAuthState(value);

    expect(state).toMatchObject({ storeId: "store-1", nonce });
    expect(state?.exp).toBeGreaterThan(Date.now());
  });

  it("rechaza un state manipulado", () => {
    vi.stubEnv("SESSION_SECRET", "s".repeat(32));
    const { value } = createOAuthState("store-1");
    const [encoded, signature] = value.split(".");

    expect(decodeOAuthState(`${encoded}.${signature.slice(0, -2)}xx`)).toBeNull();
  });

  it("rechaza un state vencido", () => {
    vi.stubEnv("SESSION_SECRET", "s".repeat(32));
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-09T12:00:00.000Z"));

    const { value } = createOAuthState("store-1");
    vi.setSystemTime(new Date("2026-12-09T12:20:00.000Z"));

    expect(decodeOAuthState(value)).toBeNull();
  });
});

describe("URL de autorización", () => {
  it("incluye client_id, platform_id, state y redirect_uri", () => {
    configureOAuth();
    const url = new URL(
      buildMpAuthorizationUrl("state-123", {
        clientId: "client-id",
        clientSecret: "client-secret",
        redirectUri: "https://ditta.test/callback",
      })!,
    );

    expect(url.origin).toBe("https://auth.mercadopago.com.ar");
    expect(url.searchParams.get("client_id")).toBe("client-id");
    expect(url.searchParams.get("response_type")).toBe("code");
    expect(url.searchParams.get("platform_id")).toBe("mp");
    expect(url.searchParams.get("state")).toBe("state-123");
    expect(url.searchParams.get("redirect_uri")).toBe(
      "https://ditta.test/callback",
    );
  });

  it("devuelve null sin configuración", () => {
    expect(buildMpAuthorizationUrl("state", null)).toBeNull();
  });
});

describe("intercambio de tokens", () => {
  it("envía el code y devuelve los tokens", async () => {
    configureOAuth();
    const fetchMock = vi.fn().mockResolvedValue(
      mockResponse({
        access_token: "APP_USR-new",
        refresh_token: "TG-new",
        expires_in: 15552000,
        user_id: 123456,
        scope: "offline_access",
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await exchangeMpAuthorizationCode("code-123");

    expect(result.ok).toBe(true);
    if (!result.ok) return;
    expect(result.tokens).toMatchObject({
      accessToken: "APP_USR-new",
      refreshToken: "TG-new",
      expiresIn: 15552000,
      userId: "123456",
      scope: "offline_access",
    });

    const [url, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("https://api.mercadopago.com/oauth/token");
    expect(JSON.parse(String(init.body))).toMatchObject({
      client_id: "client-id",
      client_secret: "client-secret",
      code: "code-123",
      grant_type: "authorization_code",
      redirect_uri:
        "https://ditta.test/api/integrations/mercadopago/callback",
    });
  });

  it("renueva con grant_type refresh_token", async () => {
    configureOAuth();
    const fetchMock = vi.fn().mockResolvedValue(
      mockResponse({
        access_token: "APP_USR-refreshed",
        refresh_token: "TG-rotated",
        expires_in: 15552000,
      }),
    );
    vi.stubGlobal("fetch", fetchMock);

    const result = await refreshMpAccessToken("TG-old");

    expect(result.ok).toBe(true);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    expect(JSON.parse(String(init.body))).toMatchObject({
      grant_type: "refresh_token",
      refresh_token: "TG-old",
    });
  });

  it("marca invalid_grant ante un rechazo de Mercado Pago", async () => {
    configureOAuth();
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        mockResponse({ error: "invalid_grant" }, false, 400),
      ),
    );

    const result = await refreshMpAccessToken("TG-old");

    expect(result).toEqual({ ok: false, error: "invalid_grant" });
  });
});
