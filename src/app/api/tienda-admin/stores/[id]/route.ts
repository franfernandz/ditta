import { NextResponse } from "next/server";
import { getStoreById, updateStore } from "@/lib/data/db";
import { getSession } from "@/lib/session";

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> },
) {
  const session = await getSession();
  if (!session || session.role !== "platform") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  const { id } = await params;
  const store = await getStoreById(id);

  if (!store) {
    return NextResponse.json(
      { error: "Tienda no encontrada." },
      { status: 404 },
    );
  }

  try {
    const body = (await request.json()) as { status?: string };
    const status = body.status;

    if (status !== "active" && status !== "suspended") {
      return NextResponse.json(
        { error: "Estado inválido. Solo se permite activar o suspender." },
        { status: 400 },
      );
    }

    const updated = await updateStore(id, { status });
    return NextResponse.json({ ok: true, status: updated.status });
  } catch (error) {
    console.error("platform update store error", error);
    return NextResponse.json(
      { error: "No pudimos actualizar la tienda." },
      { status: 500 },
    );
  }
}
