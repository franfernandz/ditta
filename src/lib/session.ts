import { createHmac, randomBytes } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  createSession as createSessionRecord,
  deleteExpiredSessions,
  deleteSession as deleteSessionRecord,
  getSessionById,
} from "@/lib/data/db";
import type { UserSession } from "@/lib/types";

const COOKIE_NAME = "ditta_session";

/** Duración de la sesión: 24 horas, tanto en la cookie como en la base. */
export const SESSION_TTL_SECONDS = 60 * 60 * 24;

export type Session =
  | { role: "platform"; email: string }
  | { role: "store"; email: string; storeId: string };

function secret(): string {
  const value = process.env.SESSION_SECRET;

  if (value && value.length >= 32) return value;

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET debe estar definido y tener al menos 32 caracteres en producción.",
    );
  }

  return value || "ditta-dev-secret";
}

/** Token opaco de 256 bits. Es lo único que viaja en la cookie. */
export function createSessionToken(): string {
  return randomBytes(32).toString("base64url");
}

/**
 * La base guarda solo el hash del token. Se usa HMAC con SESSION_SECRET para
 * que, incluso con acceso de lectura a la tabla, no se pueda reconstruir la
 * cookie. Rotar el secreto invalida todas las sesiones.
 */
export function hashSessionToken(token: string): string {
  return createHmac("sha256", secret()).update(token).digest("hex");
}

export function isSessionExpired(
  session: Pick<UserSession, "expiresAt">,
  now: number = Date.now(),
): boolean {
  return new Date(session.expiresAt).getTime() <= now;
}

function toSession(record: UserSession): Session | null {
  if (record.role === "platform") {
    return { role: "platform", email: record.email };
  }

  if (!record.storeId) return null;
  return { role: "store", email: record.email, storeId: record.storeId };
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;
  if (!token) return null;

  const id = hashSessionToken(token);

  try {
    const record = await getSessionById(id);
    if (!record) return null;

    if (isSessionExpired(record)) {
      await deleteSessionRecord(id).catch(() => undefined);
      return null;
    }

    return toSession(record);
  } catch (error) {
    console.error("session lookup error", error);
    return null;
  }
}

export async function setSession(
  session: Session,
  userId: string,
): Promise<void> {
  const store = await cookies();
  const previous = store.get(COOKIE_NAME)?.value;

  // Al iniciar sesión se revoca la sesión anterior de este navegador.
  if (previous) {
    await deleteSessionRecord(hashSessionToken(previous)).catch(() => undefined);
  }

  const token = createSessionToken();
  const expiresAt = new Date(
    Date.now() + SESSION_TTL_SECONDS * 1000,
  ).toISOString();

  await createSessionRecord({
    id: hashSessionToken(token),
    userId,
    email: session.email,
    role: session.role,
    storeId: session.role === "store" ? session.storeId : null,
    expiresAt,
  });

  // Limpieza oportunista de sesiones vencidas.
  await deleteExpiredSessions().catch(() => undefined);

  store.set(COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: SESSION_TTL_SECONDS,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
  const token = store.get(COOKIE_NAME)?.value;

  if (token) {
    await deleteSessionRecord(hashSessionToken(token)).catch((error) => {
      console.error("session delete error", error);
    });
  }

  store.delete(COOKIE_NAME);
}

export async function requirePlatform(): Promise<{
  role: "platform";
  email: string;
}> {
  const session = await getSession();
  if (!session || session.role !== "platform") {
    redirect("/login?next=/tienda-admin");
  }
  return session;
}

export async function requireStore(): Promise<{
  role: "store";
  email: string;
  storeId: string;
}> {
  const session = await getSession();
  if (!session || session.role !== "store" || !session.storeId) {
    redirect("/login?next=/admin");
  }
  return session;
}
