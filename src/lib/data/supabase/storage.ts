import { imageContentType, type ImageExtension } from "@/lib/images";
import { getClient } from "./client";

export const IMAGE_BUCKET = "ditta-images";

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
