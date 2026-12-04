import { afterEach, describe, expect, it, vi } from "vitest";
import { checkoutEnabled, isDemoMode } from "@/lib/demo";

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("isDemoMode", () => {
  it("en producción solo se activa con DITTA_DEMO_MODE=true", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DITTA_DEMO_MODE", "true");
    expect(isDemoMode()).toBe(true);
  });

  it("en producción queda desactivado si la variable no está definida", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DITTA_DEMO_MODE", "");
    expect(isDemoMode()).toBe(false);
  });

  it("en producción respeta DITTA_DEMO_MODE=false", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DITTA_DEMO_MODE", "false");
    expect(isDemoMode()).toBe(false);
  });

  it("en desarrollo se activa por defecto", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DITTA_DEMO_MODE", "");
    expect(isDemoMode()).toBe(true);
  });

  it("en desarrollo respeta DITTA_DEMO_MODE=false", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DITTA_DEMO_MODE", "false");
    expect(isDemoMode()).toBe(false);
  });
});

describe("checkoutEnabled", () => {
  it("habilita el checkout con Mercado Pago conectado", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DITTA_DEMO_MODE", "");
    expect(checkoutEnabled(true)).toBe(true);
  });

  it("habilita el checkout con transferencia disponible", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DITTA_DEMO_MODE", "");
    expect(checkoutEnabled(false, true)).toBe(true);
  });

  it("en producción sin pagos configurados ni demo lo bloquea", () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("DITTA_DEMO_MODE", "");
    expect(checkoutEnabled(false, false)).toBe(false);
  });

  it("en desarrollo lo habilita por el modo demo", () => {
    vi.stubEnv("NODE_ENV", "development");
    vi.stubEnv("DITTA_DEMO_MODE", "");
    expect(checkoutEnabled(false, false)).toBe(true);
  });
});
