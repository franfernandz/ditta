import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { updateStore } from "@/lib/data/db";
import {
  MP_OAUTH_COOKIE,
  MP_OAUTH_COOKIE_PATH,
  decodeOAuthState,
  exchangeMpAuthorizationCode,
  getMpOAuthConfig,
} from "@/lib/mercadopago-oauth";
import { encryptSecret } from "@/lib/secret-box";
import { getSession } from "@/lib/session";
import { absoluteUrl } from "@/lib/utils";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

function settings(params: Record<string, string>): URL {
  const url = new URL(absoluteUrl("/admin/settings"));
  for (const [key, value] of Object.entries(params)) {
    url.searchParams.set(key, value);
  }
  return url;
}

export async function GET(request: Request) {
  const url = new URL(request.url);
  const code = url.searchParams.get("code");
  const stateValue = url.searchParams.get("state");
  const mpError = url.searchParams.get("error");

  if (mpError) {
    return NextResponse.redirect(settings({ mp: "error", reason: "denied" }));
  }

  const session = await getSession();
  if (!session || session.role !== "store") {
    return NextResponse.redirect(
      new URL(absoluteUrl("/login?next=/admin/settings")),
    );
  }

  const cookieStore = await cookies();
  const expectedNonce = cookieStore.get(MP_OAUTH_COOKIE)?.value;
  cookieStore.set(MP_OAUTH_COOKIE, "", {
    httpOnly: true,
    sameSite: "lax",
    path: MP_OAUTH_COOKIE_PATH,
    maxAge: 0,
    secure: process.env.NODE_ENV === "production",
  });

  const state = decodeOAuthState(stateValue);
  if (
    !state ||
    state.storeId !== session.storeId ||
    !expectedNonce ||
    state.nonce !== expectedNonce
  ) {
    return NextResponse.redirect(settings({ mp: "error", reason: "state" }));
  }

  if (!code) {
    return NextResponse.redirect(settings({ mp: "error", reason: "code" }));
  }

  const config = getMpOAuthConfig();
  if (!config) {
    return NextResponse.redirect(settings({ mp: "unavailable" }));
  }

  const result = await exchangeMpAuthorizationCode(code, config);
  if (!result.ok) {
    return NextResponse.redirect(
      settings({
        mp: "error",
        reason: result.error === "invalid_grant" ? "exchange" : "unavailable",
      }),
    );
  }

  const tokens = result.tokens;
  const connectedAt = new Date().toISOString();
  const expiresAt = new Date(
    Date.now() + tokens.expiresIn * 1000,
  ).toISOString();

  try {
    await updateStore(session.storeId, {
      mpAccessToken: encryptSecret(tokens.accessToken),
      mpRefreshToken: tokens.refreshToken
        ? encryptSecret(tokens.refreshToken)
        : null,
      mpUserId: tokens.userId,
      mpTokenExpiresAt: expiresAt,
      mpScope: tokens.scope,
      mpConnectedAt: connectedAt,
      mpConnectionStatus: "connected",
    });
  } catch (error) {
    console.error("No pudimos guardar la conexión de Mercado Pago", error);
    return NextResponse.redirect(settings({ mp: "error", reason: "save" }));
  }

  return NextResponse.redirect(settings({ mp: "connected" }));
}
