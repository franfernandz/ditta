import { timingSafeEqual } from "node:crypto";
import { NextResponse } from "next/server";
import { pruneExpiredData } from "@/lib/prune-server";

export const dynamic = "force-dynamic";
export const runtime = "nodejs";

function authorized(request: Request, secret: string): boolean {
  const header = request.headers.get("authorization") ?? "";
  const expected = `Bearer ${secret}`;
  const actual = Buffer.from(header);
  const wanted = Buffer.from(expected);

  if (actual.length !== wanted.length) return false;
  return timingSafeEqual(actual, wanted);
}

/**
 * Cron de retención.
 *
 * Vercel Cron envía `Authorization: Bearer $CRON_SECRET` cuando la variable
 * está configurada. Sin secreto la ruta falla cerrada con 503. También sirve
 * para un cron externo:
 *
 *   curl -H "Authorization: Bearer $CRON_SECRET" \
 *     https://dominio/api/cron/prune
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET?.trim();
  if (!secret) {
    return NextResponse.json(
      { error: "CRON_SECRET no está configurado." },
      { status: 503 },
    );
  }

  if (!authorized(request, secret)) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const result = await pruneExpiredData();
    return NextResponse.json({ ok: true, ...result });
  } catch (error) {
    console.error("cron prune error", error);
    return NextResponse.json(
      { error: "No pudimos limpiar los datos." },
      { status: 500 },
    );
  }
}
