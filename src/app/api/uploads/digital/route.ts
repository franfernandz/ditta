import { NextResponse } from "next/server";
import { getSession } from "@/lib/session";
import {
  digitalExtension,
  digitalFileName,
  digitalContentType,
  validateDigitalFile,
  type DigitalFileLike,
} from "@/lib/digital-files";
import { saveDigitalFile } from "@/lib/storage";

export const runtime = "nodejs";

export async function POST(request: Request) {
  const session = await getSession();
  if (!session || session.role !== "store") {
    return NextResponse.json({ error: "No autorizado." }, { status: 401 });
  }

  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!file || typeof file === "string") {
      return NextResponse.json(
        { error: "Elegí el archivo digital para subir." },
        { status: 400 },
      );
    }

    const upload = file as unknown as DigitalFileLike & {
      arrayBuffer: () => Promise<ArrayBuffer>;
    };
    const validationError = validateDigitalFile(upload);
    if (validationError) {
      return NextResponse.json({ error: validationError }, { status: 400 });
    }

    const extension = digitalExtension(upload.name, upload.type);
    if (!extension) {
      return NextResponse.json(
        { error: "El formato del archivo no es válido." },
        { status: 400 },
      );
    }

    const buffer = Buffer.from(await upload.arrayBuffer());
    if (buffer.byteLength === 0) {
      return NextResponse.json(
        { error: "El archivo está vacío." },
        { status: 400 },
      );
    }

    const path = await saveDigitalFile(buffer, extension, session.storeId);

    return NextResponse.json({
      path,
      name: digitalFileName(upload.name),
      size: buffer.byteLength,
      type: digitalContentType(extension),
    });
  } catch (error) {
    console.error("upload digital file error", error);
    return NextResponse.json(
      { error: "No pudimos subir el archivo digital." },
      { status: 500 },
    );
  }
}
