import { NextResponse } from "next/server";
import { getStoreById, updateStore } from "@/lib/data/db";
import { getSession } from "@/lib/session";
import { isReservedSlug } from "@/lib/auth";
import { isThemeId } from "@/lib/themes";
import {
  isValidPostalCode,
  packageFromStore,
  validatePackageDimensions,
} from "@/lib/shipping";
import { slugify } from "@/lib/utils";
import { encryptSecret } from "@/lib/secret-box";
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

    // Solo escribimos las columnas de MiCorreo y del paquete cuando cambian.
    // Así una edición de perfil no toca columnas que pueden no existir todavía
    // en instalaciones creadas antes de la integración.
    if (
      typeof body.miCorreoEnabled === "boolean" &&
      body.miCorreoEnabled !== store.miCorreoEnabled
    ) {
      patch.miCorreoEnabled = body.miCorreoEnabled;
    }
    if (
      (body.miCorreoEnvironment === "test" ||
        body.miCorreoEnvironment === "production") &&
      body.miCorreoEnvironment !== store.miCorreoEnvironment
    ) {
      patch.miCorreoEnvironment = body.miCorreoEnvironment;
    }
    for (const field of [
      "miCorreoCustomerId",
      "miCorreoUser",
      "miCorreoOriginPostalCode",
    ] as const) {
      const value = body[field];
      const normalized =
        typeof value === "string"
          ? value.trim() || null
          : value === null
            ? null
            : undefined;

      if (normalized === undefined) continue;
      if ((store[field] ?? null) !== normalized) patch[field] = normalized;
    }
    if (typeof body.miCorreoPassword === "string" && body.miCorreoPassword.trim()) {
      patch.miCorreoPassword = body.miCorreoPassword.trim();
    }
    if (body.clearMiCorreoPassword === true) {
      patch.miCorreoPassword = null;
    }

    const currentPackage = packageFromStore(store);
    const packageFields = [
      ["packageWeightGrams", "weightGrams"],
      ["packageHeightCm", "heightCm"],
      ["packageWidthCm", "widthCm"],
      ["packageLengthCm", "lengthCm"],
    ] as const;

    for (const [field, key] of packageFields) {
      if (body[field] === undefined) continue;
      const value = Number(body[field]);
      if (!Number.isInteger(value) || value < 1) {
        return NextResponse.json(
          { error: "Las medidas del paquete deben ser enteros mayores a 0." },
          { status: 400 },
        );
      }
      if (value !== currentPackage[key]) patch[field] = value;
    }

    const nextPackage = {
      weightGrams: patch.packageWeightGrams ?? currentPackage.weightGrams,
      heightCm: patch.packageHeightCm ?? currentPackage.heightCm,
      widthCm: patch.packageWidthCm ?? currentPackage.widthCm,
      lengthCm: patch.packageLengthCm ?? currentPackage.lengthCm,
    };
    const packageError = validatePackageDimensions(nextPackage);
    if (packageError) {
      return NextResponse.json({ error: packageError }, { status: 400 });
    }

    const nextMiCorreoEnabled =
      "miCorreoEnabled" in patch
        ? patch.miCorreoEnabled
        : store.miCorreoEnabled;

    if (nextMiCorreoEnabled) {
      const nextCustomerId =
        "miCorreoCustomerId" in patch
          ? patch.miCorreoCustomerId
          : store.miCorreoCustomerId;
      const nextUser =
        "miCorreoUser" in patch ? patch.miCorreoUser : store.miCorreoUser;
      const nextPassword =
        "miCorreoPassword" in patch
          ? patch.miCorreoPassword
          : store.miCorreoPassword;
      const nextOrigin =
        "miCorreoOriginPostalCode" in patch
          ? patch.miCorreoOriginPostalCode
          : store.miCorreoOriginPostalCode;

      if (
        !nextCustomerId?.trim() ||
        !nextUser?.trim() ||
        !nextPassword?.trim()
      ) {
        return NextResponse.json(
          {
            error:
              "Para activar Correo Argentino completá customer ID, usuario y contraseña.",
          },
          { status: 400 },
        );
      }

      if (!isValidPostalCode(nextOrigin ?? "")) {
        return NextResponse.json(
          {
            error:
              "Ingresá el código postal de origen con 4 dígitos o formato CPA.",
          },
          { status: 400 },
        );
      }
    }
    if (typeof body.instagramToken === "string") {
      patch.instagramToken = body.instagramToken.trim() || null;
    }
    if (body.instagramToken === null) {
      patch.instagramToken = null;
    }
    if (typeof body.mpAccessToken === "string" || body.mpAccessToken === null) {
      const token =
        typeof body.mpAccessToken === "string"
          ? body.mpAccessToken.trim()
          : "";

      patch.mpAccessToken = token ? encryptSecret(token) : null;
      patch.mpRefreshToken = null;
      patch.mpUserId = null;
      patch.mpTokenExpiresAt = null;
      patch.mpScope = null;
      patch.mpConnectedAt = null;
      patch.mpConnectionStatus = token ? "connected" : null;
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
        miCorreoPassword: updated.miCorreoPassword ? "saved" : null,
      },
    });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No pudimos guardar los cambios.";
    console.error("update store error", error);

    const missingColumn =
      /could not find the '.*' column|column .* does not exist|schema cache/i.test(
        message,
      );

    return NextResponse.json(
      {
        error: missingColumn
          ? "La base de datos todavía no tiene las columnas de las integraciones. Aplicá la migración de supabase/schema.sql en Supabase y volvé a intentar."
          : message,
      },
      { status: 400 },
    );
  }
}
