import { NextResponse } from "next/server";
import { getStoreById, updateStore } from "@/lib/data/db";
import { getSession } from "@/lib/session";
import { isReservedSlug } from "@/lib/auth";
import { isThemeId } from "@/lib/themes";
import { slugify } from "@/lib/utils";
import type { Store } from "@/lib/types";

export async function PATCH(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "store") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const store = await getStoreById(session.storeId);
  if (!store) {
    return NextResponse.json(
      { error: "Tienda no encontrada." },
      { status: 404 },
    );
  }

  try {
    const body = (await request.json()) as Record<string, unknown>;
    const patch: Partial<Omit<Store, "id" | "createdAt">> = {};

    if (typeof body.name === "string" && body.name.trim()) {
      patch.name = body.name.trim();
    }
    if (typeof body.profile === "string") {
      patch.profile = body.profile.trim();
    }
    if (typeof body.photoUrl === "string") {
      patch.photoUrl = body.photoUrl.trim() || null;
    }
    if (typeof body.address === "string") {
      patch.address = body.address.trim();
    }
    if (typeof body.category === "string" && body.category.trim()) {
      patch.category = body.category.trim();
    }
    if (typeof body.neighborhood === "string") {
      patch.neighborhood = body.neighborhood.trim();
    }
    if (typeof body.province === "string") {
      patch.province = body.province.trim();
    }
    if (typeof body.contact === "string") {
      patch.contact = body.contact.trim();
    }
    if (typeof body.whatsapp === "string") {
      const digits = body.whatsapp.replace(/[^\d]/g, "");
      if (digits.length < 8) {
        return NextResponse.json(
          { error: "El WhatsApp debe incluir código de país." },
          { status: 400 },
        );
      }
      patch.whatsapp = digits;
    }
    if (typeof body.email === "string") {
      patch.email = body.email.trim() || null;
    }
    if (typeof body.deliveryNotes === "string") {
      patch.deliveryNotes = body.deliveryNotes.trim() || null;
    }
    if (typeof body.reserveOnHolidays === "boolean") {
      patch.reserveOnHolidays = body.reserveOnHolidays;
    }
    if (typeof body.transferAlias === "string") {
      patch.transferAlias = body.transferAlias.trim() || null;
    }
    if (body.transferAlias === null) {
      patch.transferAlias = null;
    }
    if (
      typeof body.transferDiscountPercent === "number" ||
      typeof body.transferDiscountPercent === "string"
    ) {
      const percent = Number(body.transferDiscountPercent);
      if (
        !Number.isInteger(percent) ||
        percent < 0 ||
        percent > 100
      ) {
        return NextResponse.json(
          { error: "El descuento por transferencia debe ser un entero entre 0 y 100." },
          { status: 400 },
        );
      }
      patch.transferDiscountPercent = percent;
    }

    const nextTransferAlias =
      "transferAlias" in patch ? patch.transferAlias : store.transferAlias;
    const nextTransferDiscount =
      "transferDiscountPercent" in patch
        ? patch.transferDiscountPercent
        : store.transferDiscountPercent;

    if ((nextTransferDiscount ?? 0) > 0 && !nextTransferAlias?.trim()) {
      return NextResponse.json(
        {
          error:
            "Ingresá el alias de la cuenta para ofrecer un descuento por transferencia.",
        },
        { status: 400 },
      );
    }
    if (typeof body.instagramToken === "string") {
      patch.instagramToken = body.instagramToken.trim() || null;
    }
    if (body.instagramToken === null) {
      patch.instagramToken = null;
    }
    if (typeof body.mpAccessToken === "string") {
      patch.mpAccessToken = body.mpAccessToken.trim() || null;
    }
    if (body.mpAccessToken === null) {
      patch.mpAccessToken = null;
    }
    if (typeof body.themeId === "string") {
      if (!isThemeId(body.themeId)) {
        return NextResponse.json(
          { error: "El tema elegido no existe." },
          { status: 400 },
        );
      }
      patch.themeId = body.themeId;
    }
    if (typeof body.slug === "string" && body.slug.trim()) {
      const slug = slugify(body.slug);
      if (!slug || isReservedSlug(slug)) {
        return NextResponse.json(
          { error: "Esa URL no está disponible." },
          { status: 400 },
        );
      }
      patch.slug = slug;
    }

    const updated = await updateStore(store.id, patch);
    return NextResponse.json({
      ok: true,
      store: {
        ...updated,
        mpAccessToken: updated.mpAccessToken ? "connected" : null,
        instagramToken: updated.instagramToken ? "connected" : null,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No pudimos guardar los cambios.";
    console.error("update store error", error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
