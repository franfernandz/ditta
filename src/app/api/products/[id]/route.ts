import { NextResponse } from "next/server";
import { archiveProduct, getProduct, updateProduct } from "@/lib/data/db";
import { getSession } from "@/lib/session";
import { normalizeAvailability } from "@/lib/availability";
import {
  assertCanAddProduct,
  isTrialLimitError,
} from "@/lib/trial-server";
import type { Product } from "@/lib/types";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || session.role !== "store") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { id } = await params;
  const product = await getProduct(id);

  if (!product || product.storeId !== session.storeId) {
    return NextResponse.json(
      { error: "Producto no encontrado." },
      { status: 404 },
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const patch: Partial<Omit<Product, "id" | "createdAt">> = {};

    if (typeof body.name === "string" && body.name.trim()) {
      patch.name = body.name.trim();
    }
    if (typeof body.description === "string") {
      patch.description = body.description.trim();
    }
    if (body.priceCents !== undefined) {
      patch.priceCents = Math.max(
        0,
        Math.round(Number(body.priceCents) || 0),
      );
    }
    if (body.stock !== undefined) {
      patch.stock = Math.max(0, Math.floor(Number(body.stock) || 0));
    }
    if (typeof body.imageUrl === "string") {
      patch.imageUrl = body.imageUrl.trim() || null;
    }
    if (body.type === "product" || body.type === "service") {
      patch.type = body.type;
      if (body.type === "product") patch.calendarEnabled = false;
    }
    if (typeof body.calendarEnabled === "boolean") {
      patch.calendarEnabled = body.calendarEnabled;
    }
    if (body.durationMinutes !== undefined) {
      patch.durationMinutes = Math.max(
        15,
        Math.floor(Number(body.durationMinutes) || 60),
      );
    }
    if (body.capacityPerSlot !== undefined) {
      patch.capacityPerSlot = Math.max(
        1,
        Math.floor(Number(body.capacityPerSlot) || 1),
      );
    }
    if ("availability" in body) {
      patch.availability = normalizeAvailability(body.availability);
    }
    if (
      body.status === "draft" ||
      body.status === "active" ||
      body.status === "archived"
    ) {
      patch.status = body.status;
    }

    if (
      product.status === "archived" &&
      patch.status &&
      patch.status !== "archived"
    ) {
      await assertCanAddProduct(session.storeId);
    }

    const updated = await updateProduct(id, patch);
    return NextResponse.json({ product: updated });
  } catch (error) {
    if (isTrialLimitError(error)) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

    console.error("update product error", error);
    return NextResponse.json(
      { error: "No pudimos actualizar el producto." },
      { status: 500 },
    );
  }
}

export async function DELETE(
  _request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || session.role !== "store") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { id } = await params;
  const product = await getProduct(id);

  if (!product || product.storeId !== session.storeId) {
    return NextResponse.json(
      { error: "Producto no encontrado." },
      { status: 404 },
    );
  }

  await archiveProduct(id);
  return NextResponse.json({ ok: true });
}
