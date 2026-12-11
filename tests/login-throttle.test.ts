import { describe, expect, it } from "vitest";
import {
  checkLoginThrottle,
  LOGIN_LOCK_SECONDS,
  LOGIN_WINDOW_SECONDS,
  loginAttemptKey,
  loginLockMessage,
  MAX_LOGIN_FAILURES,
  recordLoginFailure,
} from "@/lib/login-throttle";
import type { LoginAttempt } from "@/lib/types";

const now = Date.parse("2026-12-11T12:00:00.000Z");

function makeAttempt(overrides: Partial<LoginAttempt> = {}): LoginAttempt {
  return {
    key: "clave",
    failures: 0,
    windowStartedAt: new Date(now).toISOString(),
    lockedUntil: null,
    updatedAt: new Date(now).toISOString(),
    ...overrides,
  };
}

describe("loginAttemptKey", () => {
  it("normaliza el email y separa por IP sin guardar datos en claro", () => {
    const key = loginAttemptKey("  Demo@Ditta.App ", "203.0.113.7");
    expect(key).toMatch(/^[a-f0-9]{64}$/);
    expect(key).not.toContain("demo");
    expect(key).not.toContain("203.0.113.7");
    expect(loginAttemptKey("demo@ditta.app", "203.0.113.7")).toBe(key);
    expect(loginAttemptKey("demo@ditta.app", "203.0.113.8")).not.toBe(key);
  });

  it("usa 'unknown' cuando falta la IP", () => {
    expect(loginAttemptKey("demo@ditta.app", "  ")).toBe(
      loginAttemptKey("demo@ditta.app", "unknown"),
    );
  });
});

describe("checkLoginThrottle", () => {
  it("permite los 4 intentos cuando no hay registros", () => {
    expect(checkLoginThrottle(null, now)).toEqual({
      locked: false,
      retryAfterSeconds: 0,
      attemptsRemaining: MAX_LOGIN_FAILURES,
    });
  });

  it("cuenta los fallos dentro de la ventana", () => {
    expect(checkLoginThrottle(makeAttempt({ failures: 3 }), now)).toEqual({
      locked: false,
      retryAfterSeconds: 0,
      attemptsRemaining: 1,
    });
  });

  it("bloquea mientras lockedUntil está en el futuro", () => {
    const status = checkLoginThrottle(
      makeAttempt({
        failures: 0,
        lockedUntil: new Date(now + 60_000).toISOString(),
      }),
      now,
    );

    expect(status.locked).toBe(true);
    expect(status.retryAfterSeconds).toBe(60);
    expect(status.attemptsRemaining).toBe(0);
  });

  it("vuelve a habilitar los intentos cuando expira el bloqueo", () => {
    const status = checkLoginThrottle(
      makeAttempt({
        failures: 0,
        lockedUntil: new Date(now - 1).toISOString(),
      }),
      now,
    );

    expect(status.locked).toBe(false);
    expect(status.attemptsRemaining).toBe(MAX_LOGIN_FAILURES);
  });

  it("descarta fallos fuera de la ventana", () => {
    const status = checkLoginThrottle(
      makeAttempt({
        failures: 3,
        windowStartedAt: new Date(
          now - LOGIN_WINDOW_SECONDS * 1000 - 1,
        ).toISOString(),
      }),
      now,
    );

    expect(status.locked).toBe(false);
    expect(status.attemptsRemaining).toBe(MAX_LOGIN_FAILURES);
  });
});

describe("recordLoginFailure", () => {
  it("incrementa el contador sin bloquear antes del cuarto fallo", () => {
    const first = recordLoginFailure("clave", null, now);
    expect(first.failures).toBe(1);
    expect(first.lockedUntil).toBeNull();

    const second = recordLoginFailure("clave", first, now + 1_000);
    expect(second.failures).toBe(2);
    expect(second.lockedUntil).toBeNull();

    const third = recordLoginFailure("clave", second, now + 2_000);
    expect(third.failures).toBe(3);
    expect(third.lockedUntil).toBeNull();
  });

  it("bloquea 2 minutos al cuarto fallo y reinicia el contador", () => {
    let attempt: LoginAttempt | null = null;

    for (let index = 0; index < MAX_LOGIN_FAILURES; index += 1) {
      attempt = recordLoginFailure("clave", attempt, now + index * 1_000);
    }

    expect(attempt).toMatchObject({
      key: "clave",
      failures: 0,
      lockedUntil: new Date(now + 3_000 + LOGIN_LOCK_SECONDS * 1000)
        .toISOString(),
    });

    const locked = checkLoginThrottle(attempt, now + 4_000);
    expect(locked.locked).toBe(true);
    expect(locked.retryAfterSeconds).toBe(LOGIN_LOCK_SECONDS - 1);
  });

  it("entrega intentos nuevos al terminar el bloqueo", () => {
    let attempt: LoginAttempt | null = null;

    for (let index = 0; index < MAX_LOGIN_FAILURES; index += 1) {
      attempt = recordLoginFailure("clave", attempt, now + index * 1_000);
    }

    const afterLock = now + 3_000 + LOGIN_LOCK_SECONDS * 1000;
    expect(checkLoginThrottle(attempt, afterLock).attemptsRemaining).toBe(
      MAX_LOGIN_FAILURES,
    );

    const next = recordLoginFailure("clave", attempt, afterLock);
    expect(next.failures).toBe(1);
    expect(next.lockedUntil).toBeNull();
    expect(next.windowStartedAt).toBe(new Date(afterLock).toISOString());
  });

  it("reinicia el contador si pasó la ventana de conteo", () => {
    const stale = makeAttempt({
      failures: 3,
      windowStartedAt: new Date(
        now - LOGIN_WINDOW_SECONDS * 1000 - 1,
      ).toISOString(),
    });

    const next = recordLoginFailure("clave", stale, now);
    expect(next.failures).toBe(1);
    expect(next.windowStartedAt).toBe(new Date(now).toISOString());
  });
});

describe("loginLockMessage", () => {
  it("muestra segundos o minutos según el tiempo restante", () => {
    expect(loginLockMessage(1)).toContain("1 segundo");
    expect(loginLockMessage(30)).toContain("30 segundos");
    expect(loginLockMessage(60)).toContain("1 minuto");
    expect(loginLockMessage(LOGIN_LOCK_SECONDS)).toContain("2 minutos");
  });
});
