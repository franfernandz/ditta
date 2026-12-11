import { NextResponse } from "next/server";
import { createProduct } from "@/lib/data/db";
import { getSession } from "@/lib/session";
import { normalizeAvailability } from "@/lib/availability";
import {
  normalizeProductType,
  readDigitalMetadata,
  type DigitalMetadata,
} from "@/lib/product-digital";
import {
  assertCanAddProduct,
  isTrialLimitError,
} from "@/lib/trial-server";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "store") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const name = String(body.name ?? "").trim();

    if (!name) {
      return NextResponse.json(
        { error: "El nombre es obligatorio." },
        { status: 400 },
      );
    }

    const type = normalizeProductType(body.type) ?? "product";
    const priceCents = Math.max(
      0,
      Math.round(Number(body.priceCents ?? 0) || 0),
    );
    const stock = Math.max(0, Math.floor(Number(body.stock ?? 0) || 0));
    const status = ["draft", "active", "archived"].includes(
      String(body.status),
    )
      ? (body.status as "draft" | "active" | "archived")
      : "active";

    let digital: DigitalMetadata | null = null;
    if (type === "digital") {
      const result = readDigitalMetadata(body, session.storeId);
      if ("error" in result) {
        return NextResponse.json({ error: result.error }, { status: 400 });
      }
      digital = result.value;
    }

    await assertCanAddProduct(session.storeId);

    const product = await createProduct({
      storeId: session.storeId,
      name,
      description: String(body.description ?? "").trim(),
      priceCents,
      stock: type === "digital" ? 0 : stock,
      imageUrl: String(body.imageUrl ?? "").trim() || null,
      type,
      ...(digital ?? {}),
      calendarEnabled: type === "service" && Boolean(body.calendarEnabled),
      durationMinutes: Math.max(
        15,
        Math.floor(Number(body.durationMinutes ?? 60) || 60),
      ),
      capacityPerSlot: Math.max(
        1,
        Math.floor(Number(body.capacityPerSlot ?? 1) || 1),
      ),
      availability: normalizeAvailability(body.availability),
      status,
    });

    return NextResponse.json({ product });
  } catch (error) {
    if (isTrialLimitError(error)) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    console.error("create product error", error);
    return NextResponse.json(
      { error: "No pudimos crear el producto." },
      { status: 500 },
    );
  }
}
