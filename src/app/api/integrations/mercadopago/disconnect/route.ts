import { NextResponse } from "next/server";
import { updateStore } from "@/lib/data/db";
import { getSession } from "@/lib/session";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function POST() {
  const session = await getSession();
  if (!session || session.role !== "store") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    await updateStore(session.storeId, {
      mpAccessToken: null,
      mpRefreshToken: null,
      mpUserId: null,
      mpTokenExpiresAt: null,
      mpScope: null,
      mpConnectedAt: null,
      mpConnectionStatus: null,
    });
  } catch (error) {
    console.error("No pudimos desconectar Mercado Pago", error);
    return NextResponse.json(
      { error: "No pudimos desconectar Mercado Pago." },
      { status: 500 },
    );
  }

  return NextResponse.json({ ok: true });
}
