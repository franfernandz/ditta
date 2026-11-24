/**
 * Demo mode keeps the whole flow usable without a real Mercado Pago account.
 * Set DITTA_DEMO_MODE=false in production to require every store to connect
 * its own Mercado Pago account before enabling checkout.
 */
export function isDemoMode(): boolean {
  return process.env.DITTA_DEMO_MODE !== "false";
}

export function checkoutEnabled(mpConnected: boolean): boolean {
  return mpConnected || isDemoMode();
}
