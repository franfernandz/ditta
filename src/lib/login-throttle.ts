import { createHmac } from "node:crypto";
import { getAppSecret } from "@/lib/app-secret";
import type { LoginAttempt } from "@/lib/types";

/** Cantidad de fallos consecutivos que dispara el bloqueo. */
export const MAX_LOGIN_FAILURES = 4;

/** Duración del bloqueo: 2 minutos. */
export const LOGIN_LOCK_SECONDS = 2 * 60;

/**
 * Ventana de conteo. Si el usuario no volvió a fallar en este lapso, los
 * intentos anteriores dejan de contar.
 */
export const LOGIN_WINDOW_SECONDS = 15 * 60;

export interface LoginThrottleStatus {
  locked: boolean;
  retryAfterSeconds: number;
  attemptsRemaining: number;
}

export function normalizeLoginEmail(email: string): string {
  return email.trim().toLowerCase();
}

/**
 * Clave opaca por email + IP. Se usa HMAC para no persistir datos personales
 * ni permitir que, con acceso de lectura a la tabla, se reconstruya el email.
 */
export function loginAttemptKey(email: string, ip: string): string {
  const normalizedEmail = normalizeLoginEmail(email);
  const normalizedIp = ip.trim() || "unknown";

  return createHmac("sha256", getAppSecret())
    .update(`${normalizedEmail}\n${normalizedIp}`)
    .digest("hex");
}

function toTimestamp(value: string | null | undefined): number {
  if (!value) return Number.NaN;
  const parsed = Date.parse(value);
  return Number.isFinite(parsed) ? parsed : Number.NaN;
}

/** Estado efectivo del throttle, sin modificar el registro. */
export function checkLoginThrottle(
  attempt: LoginAttempt | null,
  now: number = Date.now(),
): LoginThrottleStatus {
  if (!attempt) {
    return {
      locked: false,
      retryAfterSeconds: 0,
      attemptsRemaining: MAX_LOGIN_FAILURES,
    };
  }

  const lockedUntil = toTimestamp(attempt.lockedUntil);
  if (Number.isFinite(lockedUntil) && lockedUntil > now) {
    return {
      locked: true,
      retryAfterSeconds: Math.ceil((lockedUntil - now) / 1000),
      attemptsRemaining: 0,
    };
  }

  const windowStartedAt = toTimestamp(attempt.windowStartedAt);
  const windowExpired =
    !Number.isFinite(windowStartedAt) ||
    now - windowStartedAt >= LOGIN_WINDOW_SECONDS * 1000;
  const lockExpired = Number.isFinite(lockedUntil) && lockedUntil <= now;
  const failures =
    windowExpired || lockExpired ? 0 : Math.max(0, attempt.failures);

  return {
    locked: false,
    retryAfterSeconds: 0,
    attemptsRemaining: Math.max(0, MAX_LOGIN_FAILURES - failures),
  };
}

/**
 * Registra un fallo y devuelve el estado a persistir.
 *
 * Al llegar al cuarto fallo se fija `lockedUntil` y el contador vuelve a cero.
 * Así, cuando termina el bloqueo, el usuario recupera la cantidad completa de
 * intentos en lugar de quedar bloqueado hasta que expire la ventana.
 */
export function recordLoginFailure(
  key: string,
  previous: LoginAttempt | null,
  now: number = Date.now(),
): LoginAttempt {
  const status = checkLoginThrottle(previous, now);
  const fresh =
    !previous || status.attemptsRemaining >= MAX_LOGIN_FAILURES;
  const failures = (fresh ? 0 : previous.failures) + 1;
  const locked = failures >= MAX_LOGIN_FAILURES;

  return {
    key,
    failures: locked ? 0 : failures,
    windowStartedAt:
      fresh || !previous
        ? new Date(now).toISOString()
        : previous.windowStartedAt,
    lockedUntil: locked
      ? new Date(now + LOGIN_LOCK_SECONDS * 1000).toISOString()
      : null,
    updatedAt: new Date(now).toISOString(),
  };
}

export function loginLockMessage(retryAfterSeconds: number): string {
  const seconds = Math.max(1, Math.ceil(retryAfterSeconds));

  if (seconds < 60) {
    return `Demasiados intentos fallidos. Probá de nuevo en ${seconds} ${
      seconds === 1 ? "segundo" : "segundos"
    }.`;
  }

  const minutes = Math.ceil(seconds / 60);
  return `Demasiados intentos fallidos. Probá de nuevo en ${minutes} ${
    minutes === 1 ? "minuto" : "minutos"
  }.`;
}
