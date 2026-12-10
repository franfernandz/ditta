import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { getStoreById } from "@/lib/data/db";
import {
  MP_OAUTH_COOKIE,
  MP_OAUTH_COOKIE_PATH,
  buildMpAuthorizationUrl,
  createOAuthState,
  isMpOAuthConfigured,
} from "@/lib/mercadopago-oauth";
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

export async function GET() {
  const session = await getSession();
  if (!session || session.role !== "store") {
    return NextResponse.redirect(
      new URL(absoluteUrl("/login?next=/admin/settings")),
    );
  }

  const store = await getStoreById(session.storeId);
  if (!store) {
    return NextResponse.redirect(new URL(absoluteUrl("/login")));
  }

  if (!isMpOAuthConfigured()) {
    return NextResponse.redirect(settings({ mp: "unavailable" }));
  }

  let state: { value: string; nonce: string };
  try {
    state = createOAuthState(store.id);
  } catch (error) {
    console.error("Mercado Pago OAuth state error", error);
    return NextResponse.redirect(settings({ mp: "unavailable" }));
  }

  const authorizationUrl = buildMpAuthorizationUrl(state.value);
  if (!authorizationUrl) {
    return NextResponse.redirect(settings({ mp: "unavailable" }));
  }

  const cookieStore = await cookies();
  cookieStore.set(MP_OAUTH_COOKIE, state.nonce, {
    httpOnly: true,
    sameSite: "lax",
    path: MP_OAUTH_COOKIE_PATH,
    maxAge: 10 * 60,
    secure: process.env.NODE_ENV === "production",
  });

  return NextResponse.redirect(new URL(authorizationUrl));
}
