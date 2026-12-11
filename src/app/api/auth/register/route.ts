import { NextResponse } from "next/server";
import {
  createProduct,
  createStore,
  createUser,
  findUserByEmail,
} from "@/lib/data/db";
import { hashPassword, isReservedSlug } from "@/lib/auth";
import { setSession } from "@/lib/session";
import { QUICK_PRODUCTS_LIMIT } from "@/lib/product-input";
import { slugify } from "@/lib/utils";
import { sendEmail } from "@/lib/email";
import {
  buildStoreConfirmationEmail,
  buildWelcomeEmail,
} from "@/lib/registration-emails";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as Record<string, string | undefined>;

    const storeName = body.storeName?.trim() ?? "";
    const ownerName = body.ownerName?.trim() ?? "";
    const email = body.email?.trim().toLowerCase() ?? "";
    const password = body.password ?? "";
    const profile = body.profile?.trim() ?? "";
    const address = body.address?.trim() ?? "";
    const category = body.category?.trim() ?? "";
    const neighborhood = body.neighborhood?.trim() ?? "";
    const province = body.province?.trim() ?? "";
    const contact = body.contact?.trim() ?? "";
    const whatsapp = (body.whatsapp ?? "").replace(/[^\d]/g, "");
    const contactEmail = body.contactEmail?.trim() || null;
    const photoUrl = body.photoUrl?.trim() || null;
    const deliveryNotes = body.deliveryNotes?.trim() || null;
    const slug = slugify(body.slug?.trim() || storeName);

    if (!storeName || !ownerName || !email || !password || !profile) {
      return NextResponse.json(
        { error: "Completá los datos obligatorios de la tienda y la cuenta." },
        { status: 400 },
      );
    }

    if (!address || !contact) {
      return NextResponse.json(
        { error: "El domicilio y el teléfono de contacto son obligatorios." },
        { status: 400 },
      );
    }

    if (!category || !neighborhood || !province) {
      return NextResponse.json(
        { error: "Completá la categoría, el barrio y la provincia de la tienda." },
        { status: 400 },
      );
    }

    if (whatsapp.length < 8) {
      return NextResponse.json(
        { error: "Ingresá un WhatsApp válido con código de país." },
        { status: 400 },
      );
    }

    if (password.length < 6) {
      return NextResponse.json(
        { error: "La contraseña debe tener al menos 6 caracteres." },
        { status: 400 },
      );
    }

    if (!slug) {
      return NextResponse.json(
        { error: "No pudimos generar la URL. Probá con otro nombre." },
        { status: 400 },
      );
    }

    if (isReservedSlug(slug)) {
      return NextResponse.json(
        { error: "Esa URL está reservada. Elegí otra." },
        { status: 400 },
      );
    }

    const rawProducts = Array.isArray(body.products) ? body.products : [];
    if (rawProducts.length > QUICK_PRODUCTS_LIMIT) {
      return NextResponse.json(
        { error: `Podés cargar hasta ${QUICK_PRODUCTS_LIMIT} productos iniciales.` },
        { status: 400 },
      );
    }

    const initialProducts: Array<{
      name: string;
      priceCents: number;
      stock: number;
    }> = [];

    for (const raw of rawProducts) {
      const item = raw as {
        name?: unknown;
        priceCents?: unknown;
        stock?: unknown;
      };
      const name = typeof item.name === "string" ? item.name.trim() : "";

      if (!name) {
        return NextResponse.json(
          { error: "Revisá los productos iniciales: todos necesitan un nombre." },
          { status: 400 },
        );
      }

      initialProducts.push({
        name,
        priceCents: Math.max(0, Math.round(Number(item.priceCents) || 0)),
        stock: Math.max(0, Math.floor(Number(item.stock) || 0)),
      });
    }

    if (await findUserByEmail(email)) {
      return NextResponse.json(
        { error: "Ya existe una cuenta con ese email." },
        { status: 409 },
      );
    }

    const store = await createStore({
      slug,
      name: storeName,
      profile,
      photoUrl,
      address,
      category,
      neighborhood,
      province,
      contact,
      whatsapp,
      email: contactEmail ?? email,
      instagramToken: null,
      mpAccessToken: null,
      ownerEmail: email,
      deliveryNotes,
      status: "active",
      reserveOnHolidays: true,
      themeId: "original",
    });

    const user = await createUser({
      email,
      name: ownerName,
      passwordHash: hashPassword(password),
      role: "store",
      storeId: store.id,
    });

    for (const product of initialProducts) {
      await createProduct({
        storeId: store.id,
        name: product.name,
        description: "",
        priceCents: product.priceCents,
        stock: product.stock,
        imageUrl: null,
        type: "product",
        calendarEnabled: false,
        durationMinutes: 60,
        capacityPerSlot: 1,
        status: "active",
      });
    }

    await setSession({ role: "store", email, storeId: store.id }, user.id);

    // Enviar correos de bienvenida y confirmación
    try {
      const storeConfirmationSent = await sendEmail(
        buildStoreConfirmationEmail(
          email,
          store.name,
          store.slug,
        ),
      );

      const welcomeSent = await sendEmail(
        buildWelcomeEmail(email, ownerName),
      );

      console.log(
        `Registration emails - store confirmation: ${storeConfirmationSent}, welcome: ${welcomeSent}`,
      );
    } catch (emailError) {
      console.error("Registration email error", emailError);
    }

    return NextResponse.json({ redirect: "/admin" });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No pudimos crear la tienda.";
    console.error("register error", error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
