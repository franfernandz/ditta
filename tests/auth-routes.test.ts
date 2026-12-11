import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/data/db", () => ({
  findUserByEmail: vi.fn(),
  getLoginAttempt: vi.fn(),
  saveLoginAttempt: vi.fn(),
  deleteLoginAttempt: vi.fn(),
  updateUserPassword: vi.fn(),
  setUserPasswordReset: vi.fn(),
  findUserByPasswordResetHash: vi.fn(),
  deleteSessionsForUser: vi.fn(),
}));

vi.mock("@/lib/session", () => ({ setSession: vi.fn() }));
vi.mock("@/lib/email", () => ({ sendEmail: vi.fn() }));

import * as db from "@/lib/data/db";
import { hashPassword, verifyPassword } from "@/lib/auth";
import { sendEmail } from "@/lib/email";
import {
  hashPasswordResetToken,
  passwordResetExpiresAt,
} from "@/lib/password-reset";
import { setSession } from "@/lib/session";
import type { User } from "@/lib/types";
import { POST as login } from "@/app/api/auth/login/route";
import { POST as forgotPassword } from "@/app/api/auth/forgot-password/route";
import { POST as resetPassword } from "@/app/api/auth/reset-password/route";

const passwordHash = hashPassword("secreto");

function makeUser(overrides: Partial<User> = {}): User {
  return {
    id: "user-1",
    email: "demo@ditta.app",
    name: "Demo",
    passwordHash,
    role: "store",
    storeId: "store-1",
    passwordResetHash: null,
    passwordResetExpiresAt: null,
    createdAt: "2026-11-01T12:00:00.000Z",
    ...overrides,
  };
}

function post(url: string, body: unknown, ip = "203.0.113.7"): Request {
  return new Request(`http://localhost${url}`, {
    method: "POST",
    headers: {
      "Content-Type": "application/json",
      "x-forwarded-for": ip,
    },
    body: JSON.stringify(body),
  });
}

beforeEach(() => {
  vi.clearAllMocks();
  vi.mocked(db.findUserByEmail).mockResolvedValue(null);
  vi.mocked(db.getLoginAttempt).mockResolvedValue(null);
  vi.mocked(db.saveLoginAttempt).mockResolvedValue(undefined);
  vi.mocked(db.deleteLoginAttempt).mockResolvedValue(undefined);
  vi.mocked(db.updateUserPassword).mockImplementation(async (id, hash) =>
    makeUser({ id, passwordHash: hash }),
  );
  vi.mocked(db.setUserPasswordReset).mockImplementation(
    async (id, hash, expiresAt) =>
      makeUser({
        id,
        passwordResetHash: hash,
        passwordResetExpiresAt: expiresAt,
      }),
  );
  vi.mocked(db.findUserByPasswordResetHash).mockResolvedValue(null);
  vi.mocked(db.deleteSessionsForUser).mockResolvedValue(undefined);
  vi.mocked(setSession).mockResolvedValue(undefined);
  vi.mocked(sendEmail).mockResolvedValue(true);
});

afterEach(() => {
  vi.unstubAllEnvs();
});

describe("POST /api/auth/login", () => {
  it("inicia sesión, limpia el throttle y migra el hash si hace falta", async () => {
    vi.mocked(db.findUserByEmail).mockResolvedValue(makeUser());

    const response = await login(
      post("/api/auth/login", {
        email: "Demo@Ditta.App",
        password: "secreto",
      }),
    );
    const data = (await response.json()) as { redirect?: string };

    expect(response.status).toBe(200);
    expect(data.redirect).toBe("/admin");
    expect(db.deleteLoginAttempt).toHaveBeenCalledTimes(1);
    expect(setSession).toHaveBeenCalledWith(
      { role: "store", email: "demo@ditta.app", storeId: "store-1" },
      "user-1",
    );
  });

  it("cuenta el fallo y devuelve los intentos restantes", async () => {
    const response = await login(
      post("/api/auth/login", {
        email: "demo@ditta.app",
        password: "mala",
      }),
    );
    const data = (await response.json()) as {
      error: string;
      attemptsRemaining: number;
    };

    expect(response.status).toBe(401);
    expect(data.error).toBe("Email o contraseña incorrectos.");
    expect(data.attemptsRemaining).toBe(3);
    expect(db.saveLoginAttempt).toHaveBeenCalledWith(
      expect.objectContaining({ failures: 1, lockedUntil: null }),
    );
  });

  it("bloquea al cuarto fallo durante 2 minutos", async () => {
    vi.mocked(db.getLoginAttempt).mockResolvedValue({
      key: "clave",
      failures: 3,
      windowStartedAt: new Date().toISOString(),
      lockedUntil: null,
      updatedAt: new Date().toISOString(),
    });

    const response = await login(
      post("/api/auth/login", {
        email: "demo@ditta.app",
        password: "mala",
      }),
    );
    const data = (await response.json()) as { error: string };

    expect(response.status).toBe(429);
    expect(response.headers.get("Retry-After")).toBe("120");
    expect(data.error).toContain("2 minutos");
    expect(db.saveLoginAttempt).toHaveBeenCalledWith(
      expect.objectContaining({
        failures: 0,
        lockedUntil: expect.any(String),
      }),
    );
  });

  it("rechaza sin verificar contraseña mientras está bloqueado", async () => {
    vi.mocked(db.getLoginAttempt).mockResolvedValue({
      key: "clave",
      failures: 0,
      windowStartedAt: new Date().toISOString(),
      lockedUntil: new Date(Date.now() + 60_000).toISOString(),
      updatedAt: new Date().toISOString(),
    });

    const response = await login(
      post("/api/auth/login", {
        email: "demo@ditta.app",
        password: "secreto",
      }),
    );

    expect(response.status).toBe(429);
    expect(db.findUserByEmail).not.toHaveBeenCalled();
    expect(setSession).not.toHaveBeenCalled();
  });

  it("rechaza pedidos incompletos sin contar intentos", async () => {
    const response = await login(post("/api/auth/login", { email: "" }));

    expect(response.status).toBe(400);
    expect(db.getLoginAttempt).not.toHaveBeenCalled();
    expect(db.saveLoginAttempt).not.toHaveBeenCalled();
  });
});

describe("POST /api/auth/forgot-password", () => {
  it("responde igual si el email no existe", async () => {
    const response = await forgotPassword(
      post("/api/auth/forgot-password", { email: "nadie@example.com" }),
    );
    const data = (await response.json()) as {
      ok: boolean;
      message: string;
      resetUrl?: string;
    };

    expect(response.status).toBe(200);
    expect(data.ok).toBe(true);
    expect(data.resetUrl).toBeUndefined();
    expect(db.setUserPasswordReset).not.toHaveBeenCalled();
    expect(sendEmail).not.toHaveBeenCalled();
  });

  it("genera un token hasheado y devuelve el enlace solo en desarrollo", async () => {
    vi.mocked(db.findUserByEmail).mockResolvedValue(makeUser());

    const response = await forgotPassword(
      post("/api/auth/forgot-password", { email: "Demo@Ditta.App" }),
    );
    const data = (await response.json()) as { resetUrl?: string };

    expect(response.status).toBe(200);
    expect(data.resetUrl).toContain("/reset-password?token=");

    const token = new URL(data.resetUrl as string).searchParams.get("token");
    expect(token).toBeTruthy();

    expect(db.setUserPasswordReset).toHaveBeenCalledWith(
      "user-1",
      hashPasswordResetToken(token as string),
      expect.any(String),
    );
    expect(sendEmail).toHaveBeenCalledTimes(1);
  });

  it("no expone el enlace en producción", async () => {
    vi.stubEnv("NODE_ENV", "production");
    vi.stubEnv("SESSION_SECRET", "x".repeat(32));
    vi.mocked(db.findUserByEmail).mockResolvedValue(makeUser());

    const response = await forgotPassword(
      post("/api/auth/forgot-password", { email: "demo@ditta.app" }),
    );
    const data = (await response.json()) as { resetUrl?: string };

    expect(response.status).toBe(200);
    expect(data.resetUrl).toBeUndefined();
  });

  it("ignora emails con formato inválido sin consultar la base", async () => {
    const response = await forgotPassword(
      post("/api/auth/forgot-password", { email: "no-es-email" }),
    );

    expect(response.status).toBe(200);
    expect(db.findUserByEmail).not.toHaveBeenCalled();
  });

  it("exige un email", async () => {
    const response = await forgotPassword(
      post("/api/auth/forgot-password", {}),
    );
    expect(response.status).toBe(400);
  });
});

describe("POST /api/auth/reset-password", () => {
  it("cambia la contraseña, invalida sesiones y consume el token", async () => {
    const token = "token-de-prueba";
    vi.mocked(db.findUserByPasswordResetHash).mockResolvedValue(
      makeUser({
        passwordResetHash: hashPasswordResetToken(token),
        passwordResetExpiresAt: passwordResetExpiresAt(),
      }),
    );

    const response = await resetPassword(
      post("/api/auth/reset-password", {
        token,
        password: "nueva-clave",
      }),
    );
    const data = (await response.json()) as {
      ok: boolean;
      redirect: string;
    };

    expect(response.status).toBe(200);
    expect(data).toEqual({ ok: true, redirect: "/login?reset=ok" });
    expect(db.deleteSessionsForUser).toHaveBeenCalledWith("user-1");

    const [, newHash] = vi.mocked(db.updateUserPassword).mock.calls[0];
    expect(verifyPassword("nueva-clave", newHash)).toBe(true);
  });

  it("rechaza tokens vencidos sin tocar la contraseña", async () => {
    const token = "token-vencido";
    vi.mocked(db.findUserByPasswordResetHash).mockResolvedValue(
      makeUser({
        passwordResetHash: hashPasswordResetToken(token),
        passwordResetExpiresAt: "2020-01-01T00:00:00.000Z",
      }),
    );

    const response = await resetPassword(
      post("/api/auth/reset-password", {
        token,
        password: "nueva-clave",
      }),
    );

    expect(response.status).toBe(400);
    expect(db.updateUserPassword).not.toHaveBeenCalled();
    expect(db.deleteSessionsForUser).not.toHaveBeenCalled();
  });

  it("rechaza tokens desconocidos", async () => {
    const response = await resetPassword(
      post("/api/auth/reset-password", {
        token: "no-existe",
        password: "nueva-clave",
      }),
    );

    expect(response.status).toBe(400);
    expect(db.updateUserPassword).not.toHaveBeenCalled();
  });

  it("rechaza contraseñas cortas antes de consultar la base", async () => {
    const response = await resetPassword(
      post("/api/auth/reset-password", {
        token: "token",
        password: "123",
      }),
    );

    expect(response.status).toBe(400);
    expect(db.findUserByPasswordResetHash).not.toHaveBeenCalled();
  });

  it("exige token y contraseña", async () => {
    const response = await resetPassword(
      post("/api/auth/reset-password", {}),
    );
    expect(response.status).toBe(400);
  });
});
