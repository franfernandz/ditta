import { createCipheriv, createDecipheriv, createHash, randomBytes } from "node:crypto";

/**
 * Cifrado simétrico para secretos de integraciones (tokens de Mercado Pago).
 *
 * Formato: `v1.<iv>.<tag>.<ciphertext>` con base64url. Los valores sin el
 * prefijo `v1.` se devuelven tal cual para no romper tokens cargados a mano
 * antes de esta versión.
 *
 * La clave sale de `MP_TOKEN_ENCRYPTION_KEY` o, como fallback, de
 * `SESSION_SECRET`. En producción `SESSION_SECRET` ya es obligatorio.
 */

const PREFIX = "v1";
const IV_BYTES = 12;

function encryptionKey(): Buffer {
  const raw =
    process.env.MP_TOKEN_ENCRYPTION_KEY?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    "";

  if (!raw) {
    if (process.env.NODE_ENV === "production") {
      throw new Error(
        "Configurá MP_TOKEN_ENCRYPTION_KEY (o SESSION_SECRET) para cifrar tokens.",
      );
    }
    return createHash("sha256").update("ditta-secret-box-dev").digest();
  }

  return createHash("sha256").update(raw).digest();
}

export function isEncryptedSecret(value: string | null | undefined): boolean {
  return Boolean(value?.startsWith(`${PREFIX}.`));
}

export function encryptSecret(plain: string): string {
  const iv = randomBytes(IV_BYTES);
  const cipher = createCipheriv("aes-256-gcm", encryptionKey(), iv);
  const encrypted = Buffer.concat([cipher.update(plain, "utf8"), cipher.final()]);
  const tag = cipher.getAuthTag();

  return [
    PREFIX,
    iv.toString("base64url"),
    tag.toString("base64url"),
    encrypted.toString("base64url"),
  ].join(".");
}

export function decryptSecret(value: string | null | undefined): string | null {
  if (!value) return null;
  if (!isEncryptedSecret(value)) return value;

  const [, ivPart, tagPart, dataPart] = value.split(".");
  if (!ivPart || !tagPart || !dataPart) return null;

  try {
    const decipher = createDecipheriv(
      "aes-256-gcm",
      encryptionKey(),
      Buffer.from(ivPart, "base64url"),
    );
    decipher.setAuthTag(Buffer.from(tagPart, "base64url"));
    const decrypted = Buffer.concat([
      decipher.update(Buffer.from(dataPart, "base64url")),
      decipher.final(),
    ]);
    return decrypted.toString("utf8");
  } catch {
    // Token corrupto o clave distinta: se trata como no disponible.
    return null;
  }
}
