import { createHash } from "node:crypto";
import { describe, expect, it } from "vitest";
import {
  hashPassword,
  isLegacyPasswordHash,
  isReservedSlug,
  needsPasswordRehash,
  verifyPassword,
} from "@/lib/auth";

function legacyHash(password: string): string {
  return createHash("sha256")
    .update(`ditta::v1::${password}`)
    .digest("hex");
}

describe("hashPassword", () => {
  it("usa scrypt con salt aleatorio y no expone la contraseña", () => {
    const hash = hashPassword("secreto");

    expect(hash).toMatch(/^scrypt\$16384\$8\$1\$[A-Za-z0-9_-]+\$[A-Za-z0-9_-]+$/);
    expect(hash).not.toContain("secreto");
  });

  it("produce hashes distintos para la misma contraseña por el salt", () => {
    expect(hashPassword("secreto")).not.toBe(hashPassword("secreto"));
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

  it("verifica hashes del esquema anterior (SHA-256 con salt fijo)", () => {
    const hash = legacyHash("ditta-admin");

    expect(verifyPassword("ditta-admin", hash)).toBe(true);
    expect(verifyPassword("otra", hash)).toBe(false);
  });

  it("rechaza hashes inválidos o manipulados sin lanzar errores", () => {
    expect(verifyPassword("ditta-store", "abc")).toBe(false);
    expect(verifyPassword("ditta-store", "")).toBe(false);
    expect(verifyPassword("ditta-store", "scrypt$16384$8$1$solo-cinco")).toBe(
      false,
    );
    expect(
      verifyPassword("ditta-store", "scrypt$abc$8$1$salt$digest"),
    ).toBe(false);
    expect(
      verifyPassword("ditta-store", "bcrypt$16384$8$1$salt$digest"),
    ).toBe(false);
  });
});

describe("migración de hashes", () => {
  it("detecta los hashes SHA-256 del esquema anterior", () => {
    expect(isLegacyPasswordHash(legacyHash("secreto"))).toBe(true);
    expect(isLegacyPasswordHash(hashPassword("secreto"))).toBe(false);
    expect(isLegacyPasswordHash("abc")).toBe(false);
  });

  it("pide rehash para hashes viejos o con parámetros distintos", () => {
    expect(needsPasswordRehash(legacyHash("secreto"))).toBe(true);
    expect(
      needsPasswordRehash("scrypt$1024$8$1$salt$digest"),
    ).toBe(true);
    expect(needsPasswordRehash(hashPassword("secreto"))).toBe(false);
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
