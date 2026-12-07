import { NextResponse } from "next/server";
import { getStoreBySlug } from "@/lib/data/db";
import {
  MiCorreoError,
  listMiCorreoAgencies,
  miCorreoConfigFromStore,
} from "@/lib/micorreo";
import { isMiCorreoConfigured, provinceCodeFor } from "@/lib/shipping";

export async function GET(request: Request) {
  try {
    const { searchParams } = new URL(request.url);
    const slug = searchParams.get("storeSlug")?.trim() ?? "";
    const province = searchParams.get("province")?.trim() ?? "";
    const store = slug ? await getStoreBySlug(slug) : null;

    if (!store) {
      return NextResponse.json(
        { error: "Tienda no encontrada." },
        { status: 404 },
      );
    }

    if (!isMiCorreoConfigured(store)) {
      return NextResponse.json(
        { error: "La tienda no tiene Correo Argentino configurado." },
        { status: 400 },
      );
    }

    const provinceCode = provinceCodeFor(province);
    if (!provinceCode) {
      return NextResponse.json(
        { error: "Elegí una provincia válida." },
        { status: 400 },
      );
    }

    const config = miCorreoConfigFromStore(store);
    if (!config) {
      return NextResponse.json(
        { error: "Correo Argentino no está configurado." },
        { status: 400 },
      );
    }

    const agencies = await listMiCorreoAgencies(config, provinceCode);
    return NextResponse.json({ agencies });
  } catch (error) {
    if (error instanceof MiCorreoError) {
      return NextResponse.json(
        { error: error.message },
        { status: error.status },
      );
    }

    console.error("shipping agencies error", error);
    return NextResponse.json(
      { error: "No pudimos leer las sucursales de Correo Argentino." },
      { status: 500 },
    );
  }
}
