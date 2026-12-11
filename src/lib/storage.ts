import { randomUUID } from "node:crypto";
import { promises as fs } from "node:fs";
import path from "node:path";
import type { ImageExtension } from "@/lib/images";
import {
  digitalContentType,
  isDigitalPathForStore,
  type DigitalExtension,
} from "@/lib/digital-files";
import {
  DIGITAL_BUCKET,
  IMAGE_BUCKET,
  isSupabaseStorageConfigured,
  removeDigitalFile,
  uploadDigitalFile,
  uploadImage,
} from "@/lib/data/supabase/storage";

export { DIGITAL_BUCKET, IMAGE_BUCKET, isSupabaseStorageConfigured };

const UPLOAD_DIR = path.join(process.cwd(), ".data", "uploads");
const DIGITAL_DIR = path.join(process.cwd(), ".data", "digital");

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

/**
 * Guarda un archivo digital privado y devuelve su ruta interna
 * (`digital/{storeId}/{uuid}.{ext}`). En producción va al bucket privado de
 * Supabase; en desarrollo queda en `.data/digital`.
 */
export async function saveDigitalFile(
  buffer: Buffer,
  extension: DigitalExtension,
  storeId: string,
): Promise<string> {
  const fileName = `${randomUUID()}.${extension}`;
  const filePath = `digital/${storeId}/${fileName}`;

  if (isSupabaseStorageConfigured()) {
    await uploadDigitalFile(
      filePath,
      buffer,
      digitalContentType(extension),
    );
    return filePath;
  }

  const directory = path.join(DIGITAL_DIR, storeId);
  await fs.mkdir(directory, { recursive: true });
  await fs.writeFile(path.join(directory, fileName), buffer);
  return filePath;
}

export async function readDigitalFile(
  filePath: string,
  storeId: string,
): Promise<Buffer | null> {
  if (!isDigitalPathForStore(filePath, storeId)) return null;

  const relative = filePath.slice("digital/".length);
  if (relative.includes("..")) return null;

  try {
    return await fs.readFile(path.join(DIGITAL_DIR, relative));
  } catch {
    return null;
  }
}

export async function deleteDigitalFile(filePath: string): Promise<void> {
  if (isSupabaseStorageConfigured()) {
    await removeDigitalFile(filePath);
    return;
  }

  const relative = filePath.startsWith("digital/")
    ? filePath.slice("digital/".length)
    : "";
  if (!relative || relative.includes("..")) return;

  try {
    await fs.unlink(path.join(DIGITAL_DIR, relative));
  } catch {
    // Best effort: el archivo puede no existir.
  }
}

export function uploadsDirectory(): string {
  return UPLOAD_DIR;
}

export function digitalUploadsDirectory(): string {
  return DIGITAL_DIR;
}
