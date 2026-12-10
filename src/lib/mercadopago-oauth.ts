import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";
import { absoluteUrl } from "@/lib/utils";

/**
 * OAuth de Mercado Pago.
 *
 * El flujo es el estándar de aplicación de plataforma:
 * 1. La tienda entra a `start`, se genera un `state` firmado y se redirige a MP.
 * 2. MP vuelve al `callback` con un `code`.
 * 3. El servidor intercambia el `code` por `access_token` + `refresh_token`.
 *
 * Este módulo no toca la base de datos: solo firma el state y habla con la API
 * de OAuth. La persistencia vive en `mercadopago-token.ts`.
 */

export const MP_OAUTH_COOKIE = "ditta_mp_oauth";
export const MP_OAUTH_COOKIE_PATH = "/api/integrations/mercadopago";

const STATE_TTL_MS = 10 * 60 * 1000;
const DEFAULT_AUTH_URL = "https://auth.mercadopago.com.ar/authorization";
const TOKEN_URL = "https://api.mercadopago.com/oauth/token";
const DEFAULT_EXPIRES_IN = 180 * 24 * 60 * 60;

export interface MpOAuthConfig {
  clientId: string;
  clientSecret: string;
  redirectUri: string;
}

export interface MpTokenSet {
  accessToken: string;
  refreshToken: string | null;
  expiresIn: number;
  userId: string | null;
  scope: string | null;
}

export type MpTokenResult =
  | { ok: true; tokens: MpTokenSet }
  | { ok: false; error: "invalid_grant" | "unavailable" };

function stateSecret(): string {
  const value =
    process.env.MP_OAUTH_STATE_SECRET?.trim() ||
    process.env.SESSION_SECRET?.trim() ||
    "";

  if (value.length >= 32) return value;

  if (process.env.NODE_ENV === "production") {
    throw new Error(
      "Configurá MP_OAUTH_STATE_SECRET (o SESSION_SECRET) con al menos 32 caracteres.",
    );
  }

  return value || "ditta-mp-oauth-dev-secret";
}

export function getMpOAuthConfig(): MpOAuthConfig | null {
  const clientId = process.env.MP_CLIENT_ID?.trim();
  const clientSecret = process.env.MP_CLIENT_SECRET?.trim();
  const redirectUri =
    process.env.MP_REDIRECT_URI?.trim() ||
    absoluteUrl("/api/integrations/mercadopago/callback");

  if (!clientId || !clientSecret || !redirectUri) return null;

  return { clientId, clientSecret, redirectUri };
}

export function isMpOAuthConfigured(): boolean {
  return getMpOAuthConfig() !== null;
}

export interface OAuthState {
  storeId: string;
  nonce: string;
  exp: number;
}

function sign(value: string): string {
  return createHmac("sha256", stateSecret()).update(value).digest("base64url");
}

export function createOAuthState(storeId: string): {
  value: string;
  nonce: string;
} {
  const nonce = randomBytes(18).toString("base64url");
  const payload: OAuthState = {
    storeId,
    nonce,
    exp: Date.now() + STATE_TTL_MS,
  };
  const encoded = Buffer.from(JSON.stringify(payload)).toString("base64url");

  return { value: `${encoded}.${sign(encoded)}`, nonce };
}

export function decodeOAuthState(value: string | null | undefined): OAuthState | null {
  if (!value) return null;

  const [encoded, signature] = value.split(".");
  if (!encoded || !signature) return null;

  const expected = sign(encoded);
  if (
    signature.length !== expected.length ||
    !timingSafeEqual(Buffer.from(signature), Buffer.from(expected))
  ) {
    return null;
  }

  try {
    const payload = JSON.parse(
      Buffer.from(encoded, "base64url").toString("utf8"),
    ) as Partial<OAuthState>;

    if (
      typeof payload.storeId !== "string" ||
      typeof payload.nonce !== "string" ||
      typeof payload.exp !== "number" ||
      payload.exp <= Date.now()
    ) {
      return null;
    }

    return {
      storeId: payload.storeId,
      nonce: payload.nonce,
      exp: payload.exp,
    };
  } catch {
    return null;
  }
}

export function buildMpAuthorizationUrl(
  state: string,
  config: MpOAuthConfig | null = getMpOAuthConfig(),
): string | null {
  if (!config) return null;

  const base = process.env.MP_AUTH_URL?.trim() || DEFAULT_AUTH_URL;
  const url = new URL(base);
  url.searchParams.set("client_id", config.clientId);
  url.searchParams.set("response_type", "code");
  url.searchParams.set("platform_id", "mp");
  url.searchParams.set("state", state);
  url.searchParams.set("redirect_uri", config.redirectUri);

  const scope = process.env.MP_OAUTH_SCOPE?.trim();
  if (scope) url.searchParams.set("scope", scope);

  return url.toString();
}

interface RawTokenResponse {
  access_token?: string;
  refresh_token?: string | null;
  expires_in?: number | string;
  user_id?: string | number | null;
  scope?: string | null;
}

async function requestToken(
  body: Record<string, string>,
): Promise<MpTokenResult> {
  try {
    const response = await fetch(TOKEN_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(body),
      cache: "no-store",
    });

    if (!response.ok) {
      console.error(
        "Mercado Pago OAuth token error",
        response.status,
        await response.text(),
      );

      return {
        ok: false,
        error:
          response.status === 400 ||
          response.status === 401 ||
          response.status === 403
            ? "invalid_grant"
            : "unavailable",
      };
    }

    const data = (await response.json()) as RawTokenResponse;
    if (!data.access_token) {
      console.error("Mercado Pago OAuth token response sin access_token");
      return { ok: false, error: "unavailable" };
    }

    const expires = Number(data.expires_in);

    return {
      ok: true,
      tokens: {
        accessToken: data.access_token,
        refreshToken: data.refresh_token ?? null,
        expiresIn:
          Number.isFinite(expires) && expires > 0
            ? expires
            : DEFAULT_EXPIRES_IN,
        userId: data.user_id != null ? String(data.user_id) : null,
        scope: data.scope ?? null,
      },
    };
  } catch (error) {
    console.error("Mercado Pago OAuth token exception", error);
    return { ok: false, error: "unavailable" };
  }
}

export async function exchangeMpAuthorizationCode(
  code: string,
  config: MpOAuthConfig | null = getMpOAuthConfig(),
): Promise<MpTokenResult> {
  if (!config) return { ok: false, error: "unavailable" };

  return requestToken({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    code,
    grant_type: "authorization_code",
    redirect_uri: config.redirectUri,
  });
}

export async function refreshMpAccessToken(
  refreshToken: string,
  config: MpOAuthConfig | null = getMpOAuthConfig(),
): Promise<MpTokenResult> {
  if (!config) return { ok: false, error: "unavailable" };

  return requestToken({
    client_id: config.clientId,
    client_secret: config.clientSecret,
    grant_type: "refresh_token",
    refresh_token: refreshToken,
  });
}
