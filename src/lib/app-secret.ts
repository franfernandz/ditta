/**
 * Secreto compartido para firmar tokens (sesiones, recuperación de contraseña
 * e intentos de login). Sale de `SESSION_SECRET`.
 *
 * En producción es obligatorio y debe tener al menos 32 caracteres; en
 * desarrollo se usa un valor fijo para no frenar el trabajo local. Rotarlo
 * invalida las sesiones abiertas y los enlaces de recuperación pendientes.
 */
export function getAppSecret(): string {
  const value = process.env.SESSION_SECRET;

  if (value && value.length >= 32) return value;

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "SESSION_SECRET debe estar definido y tener al menos 32 caracteres en producción.",
    );
  }

  return value || "ditta-dev-secret";
}
