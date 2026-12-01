import { NextResponse } from "next/server";
import { getAnalytics, listCoupons, listProducts } from "@/lib/data/db";
import { getSession } from "@/lib/session";
import { parseAssistantCommand } from "@/lib/assistant";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "store") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as { message?: string };
    const message = body.message?.trim() ?? "";

    if (!message) {
      return NextResponse.json(
        { error: "Escribí un pedido para el asistente." },
        { status: 400 },
      );
    }

    const [products, coupons] = await Promise.all([
      listProducts(session.storeId, true),
      listCoupons(session.storeId),
    ]);
    const proposal = parseAssistantCommand(message, products, coupons);
    const analytics =
      proposal.type === "analytics"
        ? await getAnalytics(session.storeId)
        : undefined;

    return NextResponse.json({
      proposal,
      analytics,
      coupons: proposal.type === "list_coupons" ? coupons : undefined,
    });
  } catch (error) {
    console.error("assistant error", error);
    return NextResponse.json(
      { error: "No pude procesar el pedido." },
      { status: 500 },
    );
  }
}
