import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";
import { imageContentType, type ImageExtension } from "@/lib/images";

export const IMAGE_BUCKET = "ditta-images";
const UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");

export function isSupabaseStorageConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

/**
 * Guarda una imagen y devuelve su URL pública.
 * En producción usa Supabase Storage; en la demo local, `.data/uploads`.
 */
export async function saveImage(
  buffer: Buffer,
  extension: ImageExtension,
): Promise<string> {
  const fileName = `${randomUUID()}.${extension === "jpeg" ? "jpg" : extension}`;
  const contentType = imageContentType(extension);

  if (isSupabaseStorageConfigured()) {
    const url = process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() as string;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY?.trim() as string;
    const client = createClient(url, key, {
      auth: {
        persistSession: false,
        autoRefreshToken: false,
        detectSessionInUrl: false,
      },
    });

    const { error } = await client.storage
      .from(IMAGE_BUCKET)
      .upload(fileName, buffer, { contentType, upsert: false });

    if (error) throw new Error(error.message);

    return client.storage.from(IMAGE_BUCKET).getPublicUrl(fileName).data
      .publicUrl;
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, fileName), buffer);
  return `/api/uploads/${fileName}`;
}

export function uploadsDirectory(): string {
  return UPLOAD_DIR;
}
