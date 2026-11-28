import { promises as fs } from "node:fs";
import path from "node:path";
import { imageContentType, imageExtension } from "@/lib/images";
import { uploadsDirectory } from "@/lib/storage";

export const runtime = "nodejs";

const NAME_PATTERN = /^[a-zA-Z0-9-]+\.(?:jpg|jpeg|png|avif)$/;

export async function GET(
  _request: Request,
  { params }: { params: Promise<{ name: string }> },
) {
  const { name } = await params;

  if (!NAME_PATTERN.test(name)) {
    return new Response("No encontrado", { status: 404 });
  }

  const extension = imageExtension(name);
  if (!extension) {
    return new Response("No encontrado", { status: 404 });
  }

  try {
    const file = await fs.readFile(path.join(uploadsDirectory(), name));
    return new Response(new Uint8Array(file), {
      headers: {
        "Content-Type": imageContentType(extension),
        "Cache-Control": "public, max-age=31536000, immutable",
      },
    });
  } catch {
    return new Response("No encontrado", { status: 404 });
  }
}
