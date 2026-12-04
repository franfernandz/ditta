import { createHmac, timingSafeEqual } from "node:crypto";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";

const COOKIE_NAME = "ditta_session";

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

function sign(payload: string): string {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function encodeSession(session: Session): string {
  const payload = Buffer.from(JSON.stringify(session)).toString("base64url");
  return `${payload}.${sign(payload)}`;
}

export function decodeSession(value: string | undefined): Session | null {
  if (!value) return null;

  const [payload, signature] = value.split(".");
  if (!payload || !signature) return null;

  const expected = sign(payload);
  if (
    signature.length !== expected.length ||
    !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  ) {
    return null;
  }

  try {
    return JSON.parse(
      Buffer.from(payload, "base64url").toString("utf8"),
    ) as Session;
  } catch {
    return null;
  }
}

export async function getSession(): Promise<Session | null> {
  const store = await cookies();
  return decodeSession(store.get(COOKIE_NAME)?.value);
}

export async function setSession(session: Session): Promise<void> {
  const store = await cookies();
  store.set(COOKIE_NAME, encodeSession(session), {
    httpOnly: true,
    sameSite: "lax",
    path: "/",
    maxAge: 60 * 60 * 24 * 7,
    secure: process.env.NODE_ENV === "production",
  });
}

export async function clearSession(): Promise<void> {
  const store = await cookies();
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
