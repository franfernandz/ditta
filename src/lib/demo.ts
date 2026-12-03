/**
 * Demo mode keeps Mercado Pago usable without real credentials.
 * Set DITTA_DEMO_MODE=false in production to require Mercado Pago or a
 * configured bank transfer alias before enabling checkout.
 */
export function isDemoMode(): boolean {
  return process.env.DITTA_DEMO_MODE !== "false";
}

export function checkoutEnabled(
  mpConnected: boolean,
  transferAvailable = false,
): boolean {
  return mpConnected || transferAvailable || isDemoMode();
}
