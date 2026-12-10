import { afterEach, describe, expect, it, vi } from "vitest";
import {
  createSessionToken,
  hashSessionToken,
  isSessionExpired,
  SESSION_TTL_SECONDS,
} from "@/lib/session";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("token de sesión", () => {
  it("genera tokens opacos de 256 bits en base64url", () => {
    const token = createSessionToken();
    expect(token).toMatch(/^[A-Za-z0-9_-]{43}$/);
  });

  it("genera tokens distintos en cada llamada", () => {
    expect(createSessionToken()).not.toBe(createSessionToken());
  });

  it("guarda en la base solo un hash determinista del token", () => {
    const token = createSessionToken();
    const hash = hashSessionToken(token);

    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).toBe(hashSessionToken(token));
    expect(hash).not.toContain(token);
    expect(hash).not.toBe(hashSessionToken(createSessionToken()));
  });

  it("dura 24 horas", () => {
    expect(SESSION_TTL_SECONDS).toBe(60 * 60 * 24);
  });
});

describe("expiración de sesiones", () => {
  const now = Date.parse("2026-12-10T12:00:00.000Z");

  it("considera vigente una sesión con vencimiento futuro", () => {
    expect(isSessionExpired({ expiresAt: "2026-12-11T12:00:00.000Z" }, now)).toBe(
      false,
    );
  });

  it("considera vencida una sesión con vencimiento pasado o exacto", () => {
    expect(isSessionExpired({ expiresAt: "2026-12-10T11:59:59.000Z" }, now)).toBe(
      true,
    );
    expect(isSessionExpired({ expiresAt: "2026-12-10T12:00:00.000Z" }, now)).toBe(
      true,
    );
  });
});

describe("secreto de sesión", () => {
  const token = "token-de-prueba";

  it("exige SESSION_SECRET en producción", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "");

    expect(() => hashSessionToken(token)).toThrow(/SESSION_SECRET/);
  });

  it("rechaza secretos de menos de 32 caracteres en producción", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "corto");

    expect(() => hashSessionToken(token)).toThrow(/SESSION_SECRET/);
  });

  it("acepta un secreto de 32 caracteres o más en producción", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "x".repeat(32));

    expect(hashSessionToken(token)).toMatch(/^[a-f0-9]{64}$/);
  });

  it("cambiar el secreto cambia el hash e invalida las sesiones", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "a".repeat(32));
    const first = hashSessionToken(token);

    vi.stubEnv("SESSION_SECRET", "b".repeat(32));
    expect(hashSessionToken(token)).not.toBe(first);
  });
});
