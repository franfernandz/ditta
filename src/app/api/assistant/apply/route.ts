import { NextResponse } from "next/server";
import {
  createProduct,
  getAnalytics,
  getProduct,
  updateProduct,
  updateStore,
} from "@/lib/data/db";
import { getSession } from "@/lib/session";
import { formatARS } from "@/lib/currency";
import { isThemeId, THEMES } from "@/lib/themes";

interface Payload {
  name?: string;
  type?: "product" | "service";
  priceCents?: number;
  stock?: number;
  description?: string;
  calendarEnabled?: boolean;
  productId?: string;
  themeId?: string;
}

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "store") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as {
      type?: string;
      payload?: Payload;
    };
    const payload = body.payload ?? {};

    switch (body.type) {
      case "create_product": {
        const name = payload.name?.trim() ?? "";
        if (!name) {
          return NextResponse.json(
            { error: "El producto necesita un nombre." },
            { status: 400 },
          );
        }

        const type = payload.type === "service" ? "service" : "product";
        const priceCents = Math.max(0, Math.round(payload.priceCents ?? 0));
        const stock = Math.max(0, Math.floor(payload.stock ?? 0));

        const product = await createProduct({
          storeId: session.storeId,
          name,
          description: payload.description?.trim() ?? "",
          priceCents,
          stock,
          imageUrl: null,
          type,
          calendarEnabled:
            type === "service" ? Boolean(payload.calendarEnabled) : false,
          durationMinutes: 60,
          capacityPerSlot: 1,
          status: "active",
        });

        return NextResponse.json({
          message: `Listo. Creé ${type === "service" ? "el servicio" : "el producto"} “${product.name}” a ${formatARS(product.priceCents)} con stock ${product.stock}.`,
        });
      }

      case "update_price": {
        const product = await ownedProduct(session.storeId, payload.productId);
        if (!product) {
          return NextResponse.json(
            { error: "Producto no encontrado." },
            { status: 404 },
          );
        }

        const priceCents = Math.max(0, Math.round(payload.priceCents ?? 0));
        await updateProduct(product.id, { priceCents });
        return NextResponse.json({
          message: `Listo. “${product.name}” ahora cuesta ${formatARS(priceCents)}.`,
        });
      }

      case "update_stock": {
        const product = await ownedProduct(session.storeId, payload.productId);
        if (!product) {
          return NextResponse.json(
            { error: "Producto no encontrado." },
            { status: 404 },
          );
        }

        const stock = Math.max(0, Math.floor(payload.stock ?? 0));
        await updateProduct(product.id, { stock });
        return NextResponse.json({
          message: `Listo. “${product.name}” ahora tiene stock ${stock}.`,
        });
      }

      case "update_description": {
        const product = await ownedProduct(session.storeId, payload.productId);
        if (!product) {
          return NextResponse.json(
            { error: "Producto no encontrado." },
            { status: 404 },
          );
        }

        if (typeof payload.description !== "string") {
          return NextResponse.json(
            { error: "Escribí la nueva descripción." },
            { status: 400 },
          );
        }

        const description = payload.description.trim();
        await updateProduct(product.id, { description });
        return NextResponse.json({
          message: `Listo. Actualicé la descripción de “${product.name}”.`,
        });
      }

      case "toggle_calendar": {
        const product = await ownedProduct(session.storeId, payload.productId);
        if (!product) {
          return NextResponse.json(
            { error: "Producto no encontrado." },
            { status: 404 },
          );
        }

        const enabled = Boolean(payload.calendarEnabled);
        await updateProduct(product.id, {
          calendarEnabled: enabled,
          type: "service",
        });
        return NextResponse.json({
          message: `Listo. El calendario de “${product.name}” quedó ${enabled ? "activado" : "desactivado"}.`,
        });
      }

      case "set_theme": {
        const themeId = payload.themeId ?? "";
        if (!isThemeId(themeId)) {
          return NextResponse.json(
            { error: "Ese tema no existe." },
            { status: 400 },
          );
        }

        await updateStore(session.storeId, { themeId });
        return NextResponse.json({
          message: `Listo. Apliqué el tema ${THEMES[themeId].name} a tu tienda.`,
        });
      }

      case "analytics": {
        const analytics = await getAnalytics(session.storeId);
        return NextResponse.json({
          message: "Este es el resumen de tu tienda.",
          analytics,
        });
      }

      default:
        return NextResponse.json(
          { error: "Acción no reconocida." },
          { status: 400 },
        );
    }
  } catch (error) {
    console.error("assistant apply error", error);
    return NextResponse.json(
      { error: "No pude aplicar el cambio." },
      { status: 500 },
    );
  }
}

async function ownedProduct(storeId: string, productId?: string) {
  if (!productId) return null;
  const product = await getProduct(productId);
  if (!product || product.storeId !== storeId) return null;
  return product;
}
