import { describe, expect, it } from "vitest";
import { hashPassword, isReservedSlug, verifyPassword } from "@/lib/auth";

describe("hashPassword", () => {
  it("es determinístico y no expone la contraseña", () => {
    const hash = hashPassword("secreto");
    expect(hash).toBe(hashPassword("secreto"));
    expect(hash).not.toContain("secreto");
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
  });

  it("produce hashes distintos para contraseñas distintas", () => {
    expect(hashPassword("uno")).not.toBe(hashPassword("dos"));
  });
});

describe("verifyPassword", () => {
  it("acepta la contraseña correcta", () => {
    expect(verifyPassword("ditta-store", hashPassword("ditta-store"))).toBe(true);
  });

  it("rechaza la contraseña incorrecta", () => {
    expect(verifyPassword("otra", hashPassword("ditta-store"))).toBe(false);
  });

  it("rechaza hashes con longitud inválida sin lanzar errores", () => {
    expect(verifyPassword("ditta-store", "abc")).toBe(false);
    expect(verifyPassword("ditta-store", "")).toBe(false);
  });
});

describe("isReservedSlug", () => {
  it("bloquea slugs reservados del sistema", () => {
    expect(isReservedSlug("admin")).toBe(true);
    expect(isReservedSlug("PLATFORM")).toBe(true);
    expect(isReservedSlug("api")).toBe(true);
  });

  it("permite slugs de tiendas normales", () => {
    expect(isReservedSlug("estudio-luna")).toBe(false);
    expect(isReservedSlug("mi-tienda")).toBe(false);
  });
});
