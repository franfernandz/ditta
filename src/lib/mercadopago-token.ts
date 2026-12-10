import { updateStore } from "@/lib/data/db";
import { refreshMpAccessToken } from "@/lib/mercadopago-oauth";
import { decryptSecret, encryptSecret } from "@/lib/secret-box";
import type { Store } from "@/lib/types";

/**
 * Resolución del access token de Mercado Pago.
 *
 * - Los tokens guardados con OAuth están cifrados; los manuales viejos siguen
 *   en texto plano y se devuelven igual.
 * - Si el access token está por vencer y hay refresh token, se renueva antes
 *   de usarlo y se persisten los tokens nuevos.
 * - La renovación se deduplica en memoria para que dos requests simultáneos no
 *   roten el refresh token al mismo tiempo.
 */

const REFRESH_MARGIN_MS = 5 * 60 * 1000;
const inFlight = new Map<string, Promise<string | null>>();

export function resolveMpAccessToken(
  store: Pick<Store, "mpAccessToken">,
): string | null {
  return decryptSecret(store.mpAccessToken);
}

export function hasMpConnection(
  store: Pick<Store, "mpAccessToken" | "mpRefreshToken">,
): boolean {
  return Boolean(store.mpAccessToken || store.mpRefreshToken);
}

function accessTokenExpired(store: Pick<Store, "mpTokenExpiresAt">): boolean {
  if (!store.mpTokenExpiresAt) return false;

  const expires = Date.parse(store.mpTokenExpiresAt);
  return Number.isFinite(expires) && expires <= Date.now();
}

function needsRefresh(store: Store): boolean {
  if (!store.mpRefreshToken || !store.mpTokenExpiresAt) return false;

  const expires = Date.parse(store.mpTokenExpiresAt);
  if (!Number.isFinite(expires)) return false;

  return expires - Date.now() <= REFRESH_MARGIN_MS;
}

export async function getValidMpToken(store: Store): Promise<string | null> {
  const current = resolveMpAccessToken(store);

  // Si Mercado Pago revocó el refresh token, no insistimos: la tienda tiene
  // que reconectar. Mientras el access token siga vigente, se puede usar.
  if (store.mpConnectionStatus === "revoked") {
    return current && !accessTokenExpired(store) ? current : null;
  }

  if (!needsRefresh(store)) return current;

  const refreshToken = decryptSecret(store.mpRefreshToken);
  if (!refreshToken) return current;

  const existing = inFlight.get(store.id);
  if (existing) return existing;

  const pending = (async (): Promise<string | null> => {
    const result = await refreshMpAccessToken(refreshToken);

    if (!result.ok) {
      if (result.error === "invalid_grant") {
        await updateStore(store.id, { mpConnectionStatus: "revoked" }).catch(
          (error) => {
            console.error("No pudimos marcar Mercado Pago como revocado", error);
          },
        );
        return current && !accessTokenExpired(store) ? current : null;
      }

      // Falla transitoria: si el token actual ya venció no hay nada que usar.
      if (accessTokenExpired(store)) {
        await updateStore(store.id, { mpConnectionStatus: "expired" }).catch(
          (error) => {
            console.error("No pudimos marcar Mercado Pago como vencido", error);
          },
        );
        return null;
      }

      return current;
    }

    const tokens = result.tokens;
    const expiresAt = new Date(
      Date.now() + tokens.expiresIn * 1000,
    ).toISOString();

    try {
      await updateStore(store.id, {
        mpAccessToken: encryptSecret(tokens.accessToken),
        mpRefreshToken: tokens.refreshToken
          ? encryptSecret(tokens.refreshToken)
          : store.mpRefreshToken,
        mpTokenExpiresAt: expiresAt,
        mpScope: tokens.scope ?? store.mpScope,
        mpConnectionStatus: "connected",
      });
    } catch (error) {
      // El pago puede seguir: el access token nuevo es válido aunque no se
      // haya podido persistir. En el próximo request se reintenta el refresh.
      console.error("No pudimos guardar el token renovado de Mercado Pago", error);
    }

    return tokens.accessToken;
  })();

  inFlight.set(store.id, pending);

  try {
    return await pending;
  } finally {
    inFlight.delete(store.id);
  }
}
