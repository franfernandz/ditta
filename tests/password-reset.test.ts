import { describe, expect, it } from "vitest";
import {
  buildPasswordResetEmail,
  createPasswordResetToken,
  hashPasswordResetToken,
  isPasswordResetExpired,
  isValidPassword,
  PASSWORD_MIN_LENGTH,
  PASSWORD_RESET_TTL_MINUTES,
  passwordResetExpiresAt,
  passwordResetUrl,
} from "@/lib/password-reset";

describe("token de recuperación", () => {
  it("genera tokens aleatorios y guarda solo el hash", () => {
    const first = createPasswordResetToken();
    const second = createPasswordResetToken();

    expect(first).not.toBe(second);
    expect(first).toMatch(/^[A-Za-z0-9_-]{40,}$/);

    const hash = hashPasswordResetToken(first);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(hash).not.toBe(first);
    expect(hashPasswordResetToken(first)).toBe(hash);
  });

  it("calcula el vencimiento a 30 minutos", () => {
    const now = Date.parse("2026-12-11T12:00:00.000Z");
    expect(passwordResetExpiresAt(now)).toBe("2026-12-11T12:30:00.000Z");
    expect(PASSWORD_RESET_TTL_MINUTES).toBe(30);
  });

  it("considera vencidos los enlaces sin fecha o con fecha pasada", () => {
    const now = Date.parse("2026-12-11T12:00:00.000Z");

    expect(isPasswordResetExpired(null, now)).toBe(true);
    expect(isPasswordResetExpired("no-es-fecha", now)).toBe(true);
    expect(
      isPasswordResetExpired("2026-12-11T11:59:59.000Z", now),
    ).toBe(true);
    expect(
      isPasswordResetExpired("2026-12-11T12:00:01.000Z", now),
    ).toBe(false);
  });

  it("exige la misma longitud mínima que el alta", () => {
    expect(isValidPassword("")).toBe(false);
    expect(isValidPassword("12345")).toBe(false);
    expect(isValidPassword("x".repeat(PASSWORD_MIN_LENGTH))).toBe(true);
  });

  it("arma el enlace y el email con el token codificado", () => {
    const token = "abc+/def";
    const url = passwordResetUrl(token);

    expect(url).toContain("/reset-password?token=");
    expect(url).toContain(encodeURIComponent(token));

    const email = buildPasswordResetEmail("demo@ditta.app", url);
    expect(email.to).toBe("demo@ditta.app");
    expect(email.subject).toContain("contraseña");
    expect(email.text).toContain(url);
    expect(email.html).toContain(url);
    expect(email.text).toContain("30 minutos");
  });
});
