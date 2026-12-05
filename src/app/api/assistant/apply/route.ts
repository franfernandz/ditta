import { NextResponse } from "next/server";
import {
  createCoupon,
  createProduct,
  getAnalytics,
  getCoupon,
  getProduct,
  getStoreById,
  listCoupons,
  setCouponActive,
  updateProduct,
  updateStore,
} from "@/lib/data/db";
import { getSession } from "@/lib/session";
import { formatARS } from "@/lib/currency";
import { describeCouponDiscount } from "@/lib/coupons";
import { formatCouponForMessage } from "@/lib/assistant";
import { isThemeId, THEMES } from "@/lib/themes";
import { normalizeAvailability } from "@/lib/availability";
import { assertCanAddProduct, isTrialLimitError } from "@/lib/trial-server";
import type { Coupon, Product } from "@/lib/types";

interface Payload {
  name?: string;
  type?: "product" | "service";
  priceCents?: number;
  stock?: number;
  description?: string;
  calendarEnabled?: boolean;
  productId?: string;
  themeId?: string;
  availability?: unknown;
  reserveOnHolidays?: boolean;
  status?: Product["status"];
  couponId?: string;
  code?: string;
  discountType?: Coupon["discountType"];
  discountValue?: number;
  scope?: Coupon["scope"];
  productIds?: string[];
  expiresAt?: string | null;
  maxUses?: number | null;
}

interface UndoAction {
  type: string;
  payload: Record<string, unknown>;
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

        if (
          typeof payload.priceCents !== "number" ||
          !Number.isFinite(payload.priceCents) ||
          payload.priceCents < 0 ||
          typeof payload.stock !== "number" ||
          !Number.isInteger(payload.stock) ||
          payload.stock < 0
        ) {
          return NextResponse.json(
            { error: "Indicá un precio y un stock válidos para crear el ítem." },
            { status: 400 },
          );
        }

        const type = payload.type === "service" ? "service" : "product";

        await assertCanAddProduct(session.storeId);

        const product = await createProduct({
          storeId: session.storeId,
          name,
          description: payload.description?.trim() ?? "",
          priceCents: Math.round(payload.priceCents),
          stock: payload.stock,
          imageUrl: null,
          type,
          calendarEnabled:
            type === "service" ? Boolean(payload.calendarEnabled) : false,
          durationMinutes: 60,
          capacityPerSlot: 1,
          status: "active",
        });

        return NextResponse.json({
          message: `Listo. Creé ${type === "service" ? "el servicio" : "el producto"} “${product.name}” a ${formatARS(product.priceCents)} con stock ${product.stock}. ¿Querés agregarle una foto?`,
          productId: product.id,
          askForImage: true,
          undo: {
            type: "delete_product",
            payload: { productId: product.id },
          } satisfies UndoAction,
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

        if (
          typeof payload.priceCents !== "number" ||
          !Number.isFinite(payload.priceCents) ||
          payload.priceCents < 0
        ) {
          return NextResponse.json(
            { error: "Indicá un precio válido." },
            { status: 400 },
          );
        }

        const priceCents = Math.round(payload.priceCents);
        const previousPriceCents = product.priceCents;
        await updateProduct(product.id, { priceCents });
        return NextResponse.json({
          message: `Listo. “${product.name}” ahora cuesta ${formatARS(priceCents)}.`,
          undo: {
            type: "update_price",
            payload: { productId: product.id, priceCents: previousPriceCents },
          } satisfies UndoAction,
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

        if (
          typeof payload.stock !== "number" ||
          !Number.isInteger(payload.stock) ||
          payload.stock < 0
        ) {
          return NextResponse.json(
            { error: "Indicá un stock válido." },
            { status: 400 },
          );
        }

        const previousStock = product.stock;
        await updateProduct(product.id, { stock: payload.stock });
        return NextResponse.json({
          message: `Listo. “${product.name}” ahora tiene stock ${payload.stock}.`,
          undo: {
            type: "update_stock",
            payload: { productId: product.id, stock: previousStock },
          } satisfies UndoAction,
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
        const previousDescription = product.description;
        await updateProduct(product.id, { description });
        return NextResponse.json({
          message: `Listo. Actualicé la descripción de “${product.name}”.`,
          undo: {
            type: "update_description",
            payload: { productId: product.id, description: previousDescription },
          } satisfies UndoAction,
        });
      }

      case "delete_product": {
        const product = await ownedProduct(session.storeId, payload.productId);
        if (!product) {
          return NextResponse.json(
            { error: "Producto no encontrado." },
            { status: 404 },
          );
        }

        if (product.status === "archived") {
          return NextResponse.json({
            message: `“${product.name}” ya estaba archivado.`,
          });
        }

        const previousStatus = product.status;
        await updateProduct(product.id, { status: "archived" });
        return NextResponse.json({
          message: `Listo. Archivé “${product.name}”. Los pedidos, visitas y ventas históricas se conservan.`,
          undo: {
            type: "restore_product",
            payload: { productId: product.id, status: previousStatus },
          } satisfies UndoAction,
        });
      }

      case "restore_product": {
        const product = await ownedProduct(session.storeId, payload.productId);
        if (!product) {
          return NextResponse.json(
            { error: "Producto no encontrado." },
            { status: 404 },
          );
        }

        const status: Product["status"] =
          payload.status === "draft" ? "draft" : "active";

        if (product.status === "archived") {
          await assertCanAddProduct(session.storeId);
        }

        await updateProduct(product.id, { status });
        return NextResponse.json({
          message: `Listo. Restauré “${product.name}” en tu catálogo.`,
        });
      }

      case "set_availability": {
        const product = await ownedProduct(session.storeId, payload.productId);
        if (!product) {
          return NextResponse.json(
            { error: "Producto no encontrado." },
            { status: 404 },
          );
        }

        if (
          !payload.availability ||
          typeof payload.availability !== "object" ||
          Array.isArray(payload.availability)
        ) {
          return NextResponse.json(
            { error: "Indicá la disponibilidad semanal." },
            { status: 400 },
          );
        }

        const availability = normalizeAvailability(payload.availability);
        const previousAvailability = product.availability;
        await updateProduct(product.id, { availability });
        return NextResponse.json({
          message: `Listo. Actualicé la disponibilidad de “${product.name}”.`,
          undo: {
            type: "set_availability",
            payload: {
              productId: product.id,
              availability: previousAvailability,
            },
          } satisfies UndoAction,
        });
      }

      case "set_holidays": {
        if (typeof payload.reserveOnHolidays !== "boolean") {
          return NextResponse.json(
            { error: "Indicá si querés reservar en feriados." },
            { status: 400 },
          );
        }

        const store = await getStoreById(session.storeId);
        if (!store) {
          return NextResponse.json(
            { error: "Tienda no encontrada." },
            { status: 404 },
          );
        }

        const previousReserveOnHolidays = store.reserveOnHolidays;
        await updateStore(session.storeId, {
          reserveOnHolidays: payload.reserveOnHolidays,
        });
        return NextResponse.json({
          message: `Listo. Las reservas en feriados quedaron ${payload.reserveOnHolidays ? "habilitadas" : "deshabilitadas"}.`,
          undo: {
            type: "set_holidays",
            payload: { reserveOnHolidays: previousReserveOnHolidays },
          } satisfies UndoAction,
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
        const previousCalendarEnabled = product.calendarEnabled;
        const previousType = product.type;
        await updateProduct(product.id, {
          calendarEnabled: enabled,
          type: enabled ? "service" : product.type,
        });
        return NextResponse.json({
          message: `Listo. El calendario de “${product.name}” quedó ${enabled ? "activado" : "desactivado"}.`,
          undo: {
            type: "toggle_calendar",
            payload: {
              productId: product.id,
              calendarEnabled: previousCalendarEnabled,
              type: previousType,
            },
          } satisfies UndoAction,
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

        const store = await getStoreById(session.storeId);
        if (!store) {
          return NextResponse.json(
            { error: "Tienda no encontrada." },
            { status: 404 },
          );
        }

        const previousThemeId = store.themeId;
        await updateStore(session.storeId, { themeId });
        return NextResponse.json({
          message: `Listo. Apliqué el tema ${THEMES[themeId].name} a tu tienda.`,
          undo: {
            type: "set_theme",
            payload: { themeId: previousThemeId },
          } satisfies UndoAction,
        });
      }

      case "create_coupon": {
        const code = payload.code?.trim() ?? "";
        const discountType = payload.discountType;
        const scope = payload.scope === "items" ? "items" : "store";
        const productIds = payload.productIds ?? [];

        if (
          !code ||
          (discountType !== "percent" && discountType !== "fixed") ||
          typeof payload.discountValue !== "number" ||
          !Number.isFinite(payload.discountValue)
        ) {
          return NextResponse.json(
            { error: "Indicá código, descuento y alcance del cupón." },
            { status: 400 },
          );
        }

        if (scope === "items" && productIds.length === 0) {
          return NextResponse.json(
            { error: "Elegí al menos un ítem para el cupón." },
            { status: 400 },
          );
        }

        for (const id of productIds) {
          const product = await getProduct(id);
          if (!product || product.storeId !== session.storeId) {
            return NextResponse.json(
              { error: "Alguno de los ítems del cupón no pertenece a tu tienda." },
              { status: 400 },
            );
          }
        }

        const coupon = await createCoupon({
          storeId: session.storeId,
          code,
          discountType,
          discountValue: Math.round(payload.discountValue),
          scope,
          productIds,
          expiresAt: payload.expiresAt ?? null,
          maxUses: payload.maxUses ?? null,
        });

        const expiry = coupon.expiresAt
          ? ` Vence el ${new Date(coupon.expiresAt).toLocaleDateString("es-AR", { timeZone: "America/Argentina/Buenos_Aires" })}.`
          : "";
        const uses =
          coupon.maxUses !== null
            ? ` Hasta ${coupon.maxUses} usos.`
            : " Sin límite de usos.";

        return NextResponse.json({
          message: `Listo. Creé el cupón ${coupon.code} con ${describeCouponDiscount(coupon)} de descuento ${coupon.scope === "store" ? "para toda la tienda" : "para los ítems elegidos"}.${expiry}${uses}`,
          undo: {
            type: "delete_coupon",
            payload: { couponId: coupon.id },
          } satisfies UndoAction,
        });
      }

      case "delete_coupon": {
        const coupon = await ownedCoupon(session.storeId, payload.couponId);
        if (!coupon) {
          return NextResponse.json(
            { error: "Cupón no encontrado." },
            { status: 404 },
          );
        }

        await setCouponActive(coupon.id, false);
        return NextResponse.json({
          message: `Listo. Desactivé el cupón ${coupon.code}. Ya no se aplica en el checkout.`,
          undo: {
            type: "restore_coupon",
            payload: { couponId: coupon.id },
          } satisfies UndoAction,
        });
      }

      case "restore_coupon": {
        const coupon = await ownedCoupon(session.storeId, payload.couponId);
        if (!coupon) {
          return NextResponse.json(
            { error: "Cupón no encontrado." },
            { status: 404 },
          );
        }

        await setCouponActive(coupon.id, true);
        return NextResponse.json({
          message: `Listo. Reactivé el cupón ${coupon.code}.`,
          undo: {
            type: "delete_coupon",
            payload: { couponId: coupon.id },
          } satisfies UndoAction,
        });
      }

      case "list_coupons": {
        const coupons = await listCoupons(session.storeId);
        return NextResponse.json({
          message:
            coupons.length === 0
              ? "Todavía no tenés cupones. Podés crear uno desde el asistente."
              : "Estos son tus cupones.",
          coupons,
          couponSummary: coupons.map(formatCouponForMessage),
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
    if (isTrialLimitError(error)) {
      return NextResponse.json({ error: error.message }, { status: 403 });
    }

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

async function ownedCoupon(storeId: string, couponId?: string) {
  if (!couponId) return null;
  const coupon = await getCoupon(couponId);
  if (!coupon || coupon.storeId !== storeId) return null;
  return coupon;
}
