import { createHmac, randomBytes } from "node:crypto";
import { getAppSecret } from "@/lib/app-secret";
import type { EmailMessage } from "@/lib/email";
import { absoluteUrl } from "@/lib/utils";

/** Vigencia del enlace de recuperación: 30 minutos. */
export const PASSWORD_RESET_TTL_MINUTES = 30;
export const PASSWORD_RESET_TTL_SECONDS = PASSWORD_RESET_TTL_MINUTES * 60;

/** Misma política que el alta de tienda. */
export const PASSWORD_MIN_LENGTH = 6;

/** Token opaco de 256 bits. Solo viaja en el enlace del email. */
export function createPasswordResetToken(): string {
  return randomBytes(32).toString("base64url");
}

/** La base guarda únicamente el HMAC del token, nunca el valor crudo. */
export function hashPasswordResetToken(token: string): string {
  return createHmac("sha256", getAppSecret()).update(token).digest("hex");
}

export function passwordResetExpiresAt(
  now: number = Date.now(),
): string {
  return new Date(now + PASSWORD_RESET_TTL_SECONDS * 1000).toISOString();
}

export function isPasswordResetExpired(
  expiresAt: string | null | undefined,
  now: number = Date.now(),
): boolean {
  if (!expiresAt) return true;

  const limit = Date.parse(expiresAt);
  if (!Number.isFinite(limit)) return true;

  return limit <= now;
}

export function isValidPassword(password: string): boolean {
  return password.length >= PASSWORD_MIN_LENGTH;
}

export function passwordResetUrl(token: string): string {
  return absoluteUrl(
    `/reset-password?token=${encodeURIComponent(token)}`,
  );
}

export function buildPasswordResetEmail(
  email: string,
  resetUrl: string,
): EmailMessage {
  const subject = "Recuperá tu contraseña de Ditta";
  const text = [
    "Recibimos una solicitud para cambiar la contraseña de tu cuenta de Ditta.",
    "",
    `Abrí este enlace para elegir una nueva contraseña: ${resetUrl}`,
    "",
    `El enlace vence en ${PASSWORD_RESET_TTL_MINUTES} minutos y se puede usar una sola vez.`,
    "Si no fuiste vos, ignorá este mensaje: tu contraseña actual sigue funcionando.",
  ].join("\n");

  const html = `
    <div style="font-family: Arial, sans-serif; line-height: 1.5; color: #171717;">
      <h1 style="font-size: 20px;">Recuperá tu contraseña de Ditta</h1>
      <p>Recibimos una solicitud para cambiar la contraseña de tu cuenta.</p>
      <p>
        <a href="${resetUrl}" style="display: inline-block; background: #171717; color: #ffffff; padding: 12px 20px; border-radius: 10px; text-decoration: none;">
          Elegir una nueva contraseña
        </a>
      </p>
      <p>El enlace vence en ${PASSWORD_RESET_TTL_MINUTES} minutos y se puede usar una sola vez.</p>
      <p>Si no fuiste vos, ignorá este mensaje: tu contraseña actual sigue funcionando.</p>
    </div>
  `.trim();

  return { to: email, subject, text, html };
}
