/**
 * Demo mode keeps Mercado Pago usable without real credentials.
 *
 * Fail-closed: in production it is only enabled when DITTA_DEMO_MODE is
 * explicitly "true". In development it defaults to true for convenience.
 */
export function isDemoMode(): boolean {
  const value = process.env.DITTA_DEMO_MODE;

  if (value === "true") return true;
  if (value === "false") return false;

  return process.env.NODE_ENV !== "production";
}

export function checkoutEnabled(
  mpConnected: boolean,
  transferAvailable = false,
): boolean {
  return mpConnected || transferAvailable || isDemoMode();
}
