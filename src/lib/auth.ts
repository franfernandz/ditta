import {
  createHash,
  randomBytes,
  scryptSync,
  timingSafeEqual,
} from "node:crypto";

/**
 * Parámetros de scrypt. Se guardan dentro del hash para poder verificar
 * contraseñas antiguas y migrarlas sin perder el acceso.
 */
const SCRYPT_N = 16384;
const SCRYPT_R = 8;
const SCRYPT_P = 1;
const KEY_LENGTH = 64;
const LEGACY_SALT = "ditta::v1::";

function legacyHash(password: string): string {
  return createHash("sha256").update(`${LEGACY_SALT}${password}`).digest("hex");
}

export function hashPassword(password: string): string {
  const salt = randomBytes(16).toString("base64url");
  const derived = scryptSync(password, salt, KEY_LENGTH, {
    N: SCRYPT_N,
    r: SCRYPT_R,
    p: SCRYPT_P,
  });

  return [
    "scrypt",
    SCRYPT_N,
    SCRYPT_R,
    SCRYPT_P,
    salt,
    derived.toString("base64url"),
  ].join("$");
}

/** Hashes SHA-256 del esquema anterior (salt fijo). Se migran al iniciar sesión. */
export function isLegacyPasswordHash(hash: string): boolean {
  return /^[a-f0-9]{64}$/.test(hash);
}

export function needsPasswordRehash(hash: string): boolean {
  if (isLegacyPasswordHash(hash)) return true;

  const [scheme, n, r, p] = hash.split("$");
  return (
    scheme !== "scrypt" ||
    Number(n) !== SCRYPT_N ||
    Number(r) !== SCRYPT_R ||
    Number(p) !== SCRYPT_P
  );
}

export function verifyPassword(password: string, hash: string): boolean {
  if (isLegacyPasswordHash(hash)) {
    const candidate = Buffer.from(legacyHash(password));
    const expected = Buffer.from(hash);
    return (
      candidate.length === expected.length &&
      timingSafeEqual(candidate, expected)
    );
  }

  const parts = hash.split("$");
  if (parts.length !== 6 || parts[0] !== "scrypt") return false;

  const [, nRaw, rRaw, pRaw, salt, digest] = parts;
  const n = Number(nRaw);
  const r = Number(rRaw);
  const p = Number(pRaw);

  // Límites defensivos: un hash manipulado no debe consumir recursos excesivos.
  if (
    !Number.isInteger(n) ||
    !Number.isInteger(r) ||
    !Number.isInteger(p) ||
    n < 1024 ||
    n > 1048576 ||
    r < 1 ||
    r > 32 ||
    p < 1 ||
    p > 16 ||
    !salt ||
    !digest
  ) {
    return false;
  }

  try {
    const expected = Buffer.from(digest, "base64url");
    const candidate = scryptSync(password, salt, expected.length, {
      N: n,
      r,
      p,
    });

    return (
      candidate.length === expected.length &&
      timingSafeEqual(candidate, expected)
    );
  } catch {
    return false;
  }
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
