import { NextResponse } from "next/server";
import { getOrder } from "@/lib/data/db";
import { createDigitalSignedUrl } from "@/lib/data/supabase/storage";
import {
  digitalContentType,
  digitalFileName,
  isDigitalPathForStore,
} from "@/lib/digital-files";
import {
  isSupabaseStorageConfigured,
  readDigitalFile,
} from "@/lib/storage";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ id: string; itemId: string }> },
) {
  const { id, itemId } = await params;
  const order = await getOrder(id);

  if (!order) {
    return NextResponse.json(
      { error: "Pedido no encontrado." },
      { status: 404 },
    );
  }

  const item = order.items.find((entry) => entry.id === itemId);

  if (!item || !item.digitalFilePath) {
    return NextResponse.json(
      { error: "El pedido no tiene ese archivo digital." },
      { status: 404 },
    );
  }

  if (order.status !== "paid") {
    return NextResponse.json(
      { error: "El pago todavía no está confirmado." },
      { status: 403 },
    );
  }

  if (!isDigitalPathForStore(item.digitalFilePath, order.storeId)) {
    return NextResponse.json(
      { error: "El archivo digital no está disponible." },
      { status: 404 },
    );
  }

  const fileName =
    digitalFileName(item.digitalFileName ?? "") ||
    `pedido-${order.id.slice(0, 8)}.${item.digitalFilePath.split(".").pop()}`;

  try {
    if (isSupabaseStorageConfigured()) {
      const signedUrl = await createDigitalSignedUrl(
        item.digitalFilePath,
        fileName,
      );
      return NextResponse.redirect(signedUrl);
    }

    const buffer = await readDigitalFile(item.digitalFilePath, order.storeId);

    if (!buffer) {
      return NextResponse.json(
        { error: "El archivo digital no está disponible." },
        { status: 404 },
      );
    }

    const asciiName = fileName.replace(/[^\x20-\x7E]/g, "_").replace(/"/g, "'");
    const extension = item.digitalFilePath.split(".").pop() ?? "";

    return new Response(new Uint8Array(buffer), {
      headers: {
        "Content-Type": digitalContentType(extension),
        "Content-Disposition": `attachment; filename="${asciiName}"; filename*=UTF-8''${encodeURIComponent(fileName)}`,
        "Content-Length": String(buffer.byteLength),
        "Cache-Control": "private, no-store",
      },
    });
  } catch (error) {
    console.error("digital download error", error);
    return NextResponse.json(
      { error: "No pudimos preparar la descarga." },
      { status: 500 },
    );
  }
}
