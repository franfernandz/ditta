import { imageContentType, type ImageExtension } from "@/lib/images";
import { getClient } from "./client";

export const IMAGE_BUCKET = "ditta-images";
export const DIGITAL_BUCKET = "ditta-digital";

export function isSupabaseStorageConfigured(): boolean {
  return Boolean(
    process.env.NEXT_PUBLIC_SUPABASE_URL?.trim() &&
      process.env.SUPABASE_SERVICE_ROLE_KEY?.trim(),
  );
}

/**
 * Sube una imagen al bucket público y devuelve su URL.
 * Solo se ejecuta cuando hay credenciales de Supabase.
 */
export async function uploadImage(
  fileName: string,
  buffer: Buffer,
  extension: ImageExtension,
): Promise<string> {
  const client = getClient();
  const { error } = await client.storage
    .from(IMAGE_BUCKET)
    .upload(fileName, buffer, {
      contentType: imageContentType(extension),
      upsert: false,
    });

  if (error) throw new Error(error.message);

  return client.storage.from(IMAGE_BUCKET).getPublicUrl(fileName).data
    .publicUrl;
}

/**
 * Sube un archivo digital al bucket privado. No devuelve URL pública: la
 * descarga se firma por unos segundos desde la ruta de pedidos.
 */
export async function uploadDigitalFile(
  filePath: string,
  buffer: Buffer,
  contentType: string,
): Promise<void> {
  const { error } = await getClient().storage
    .from(DIGITAL_BUCKET)
    .upload(filePath, buffer, { contentType, upsert: false });

  if (error) throw new Error(error.message);
}

export async function createDigitalSignedUrl(
  filePath: string,
  fileName: string,
): Promise<string> {
  const { data, error } = await getClient().storage
    .from(DIGITAL_BUCKET)
    .createSignedUrl(filePath, 60, { download: fileName });

  if (error || !data) {
    throw new Error(error?.message ?? "No pudimos firmar la descarga.");
  }

  return data.signedUrl;
}

export async function removeDigitalFile(filePath: string): Promise<void> {
  await getClient().storage.from(DIGITAL_BUCKET).remove([filePath]);
}
