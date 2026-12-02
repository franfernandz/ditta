import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { ImageExtension } from "@/lib/images";
import {
  IMAGE_BUCKET,
  isSupabaseStorageConfigured,
  uploadImage,
} from "@/lib/data/supabase/storage";

export { IMAGE_BUCKET, isSupabaseStorageConfigured };

const UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");

/**
 * Guarda una imagen y devuelve su URL pública.
 * En producción usa Supabase Storage; en la demo local, `.data/uploads`.
 */
export async function saveImage(
  buffer: Buffer,
  extension: ImageExtension,
): Promise<string> {
  const fileName = `${randomUUID()}.${extension === "jpeg" ? "jpg" : extension}`;

  if (isSupabaseStorageConfigured()) {
    return uploadImage(fileName, buffer, extension);
  }

  await fs.mkdir(UPLOAD_DIR, { recursive: true });
  await fs.writeFile(path.join(UPLOAD_DIR, fileName), buffer);
  return `/api/uploads/${fileName}`;
}

export function uploadsDirectory(): string {
  return UPLOAD_DIR;
}
