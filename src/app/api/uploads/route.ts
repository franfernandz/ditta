import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  imageExtension,
  validateImageFile,
  type ImageFileLike,
} from "@/lib/images";
import { saveImage } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || (session.role !== "store" && session.role !== "platform")) {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "Elegí una imagen para subir." },
        { status: 400 },
      );
    }

    const upload = file as unknown as ImageFileLike & { arrayBuffer: () => Promise<ArrayBuffer> };
    const validationError = validateImageFile(upload);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const extension = imageExtension(upload.name, upload.type);
    if (!extension) {
      return NextResponse.json(
        { error: "El formato no es válido. Usá JPG, JPEG, PNG o AVIF." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await upload.arrayBuffer());
    const url = await saveImage(buffer, extension);

    return NextResponse.json({ url });
  } catch (error) {
    console.error("upload image error", error);
    return NextResponse.json(
      { error: "No pudimos subir la imagen. Intentá de nuevo." },
      { status: 500 },
    );
  }
}
