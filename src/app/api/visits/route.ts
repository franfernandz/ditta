import { NextResponse } from "next/server";
import { getStoreById, recordVisit } from "@/lib/data/db";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      storeId?: string;
      sessionId?: string;
      path?: string;
    };

    if (!body.storeId || !body.sessionId) {
      return NextResponse.json({ ok: false }, { status: 400 });
    }

    const store = await getStoreById(body.storeId);
    if (!store) {
      return NextResponse.json({ ok: false }, { status: 404 });
    }

    await recordVisit(
      store.id,
      body.sessionId.slice(0, 120),
      (body.path ?? `/${store.slug}`).slice(0, 300),
    );

    return NextResponse.json({ ok: true });
  } catch (error) {
    console.error("visit error", error);
    return NextResponse.json({ ok: false }, { status: 500 });
  }
}
