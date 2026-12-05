import { NextResponse } from "next/server";
import {
  createStore,
  createUser,
  findUserByEmail,
} from "@/lib/data/db";
import { getSession } from "@/lib/session";
import { hashPassword, isReservedSlug } from "@/lib/auth";
import { isThemeId } from "@/lib/themes";
import { slugify } from "@/lib/utils";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "platform") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const body = (await request.json()) as Record<string, string | undefined>;

    const name = body.name?.trim() ?? "";
    const slug = slugify(body.slug?.trim() || name);
    const profile = body.profile?.trim() ?? "";
    const address = body.address?.trim() ?? "";
    const category = body.category?.trim() ?? "";
    const neighborhood = body.neighborhood?.trim() ?? "";
    const province = body.province?.trim() ?? "";
    const contact = body.contact?.trim() ?? "";
    const whatsapp = (body.whatsapp ?? "").replace(/[^\d]/g, "");
    const email = body.email?.trim() || null;
    const photoUrl = body.photoUrl?.trim() || null;
    const themeId = body.themeId && isThemeId(body.themeId) ? body.themeId : "original";
    const ownerEmail = body.ownerEmail?.trim().toLowerCase() ?? "";
    const ownerName = body.ownerName?.trim() ?? "";
    const ownerPassword = body.ownerPassword ?? "";

    if (!name || !profile || !address || !contact) {
      return NextResponse.json(
        { error: "Completá nombre, perfil, domicilio y teléfono." },
        { status: 400 },
      );
    }

    if (!category || !neighborhood || !province) {
      return NextResponse.json(
        { error: "Completá categoría, barrio y provincia." },
        { status: 400 },
      );
    }

    if (!slug || isReservedSlug(slug)) {
      return NextResponse.json(
        { error: "La URL elegida no está disponible." },
        { status: 400 },
      );
    }

    if (whatsapp.length < 8) {
      return NextResponse.json(
        { error: "Ingresá un WhatsApp válido con código de país." },
        { status: 400 },
      );
    }

    if (ownerEmail) {
      if (!ownerName || ownerPassword.length < 6) {
        return NextResponse.json(
          {
            error:
              "Para asociar una cuenta, completá nombre y una contraseña de al menos 6 caracteres.",
          },
          { status: 400 },
        );
      }

      if (await findUserByEmail(ownerEmail)) {
        return NextResponse.json(
          { error: "Ya existe una cuenta con ese email." },
          { status: 409 },
        );
      }
    }

    const store = await createStore({
      slug,
      name,
      profile,
      photoUrl,
      address,
      category,
      neighborhood,
      province,
      contact,
      whatsapp,
      email: email ?? ownerEmail ?? null,
      instagramToken: null,
      mpAccessToken: null,
      ownerEmail: ownerEmail || null,
      deliveryNotes: null,
      status: "active",
      reserveOnHolidays: true,
      themeId,
    });

    if (ownerEmail) {
      await createUser({
        email: ownerEmail,
        name: ownerName,
        passwordHash: hashPassword(ownerPassword),
        role: "store",
        storeId: store.id,
      });
    }

    return NextResponse.json({ store });
  } catch (error) {
    const message =
      error instanceof Error ? error.message : "No pudimos crear la tienda.";
    console.error("platform create store error", error);
    return NextResponse.json({ error: message }, { status: 400 });
  }
}
