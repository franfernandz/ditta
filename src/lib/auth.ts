import { createHash, timingSafeEqual } from "node:crypto";

const SALT = "ditta::v1::";

export function hashPassword(password: string): string {
  return createHash("sha256").update(`${SALT}${password}`).digest("hex");
}

export function verifyPassword(password: string, hash: string): boolean {
  const candidate = Buffer.from(hashPassword(password));
  const expected = Buffer.from(hash);

  if (candidate.length !== expected.length) return false;
  return timingSafeEqual(candidate, expected);
}

export const RESERVED_SLUGS = new Set([
  "admin",
  "api",
  "carrito",
  "demo",
  "login",
  "logout",
  "order",
  "p",
  "platform",
  "tienda-admin",
  "register",
  "registro",
  "favicon",
  "_next",
  "public",
  "assets",
]);

export function isReservedSlug(slug: string): boolean {
  return RESERVED_SLUGS.has(slug.toLowerCase());
}
