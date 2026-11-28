export const MAX_IMAGE_BYTES = 50 * 1024 * 1024;

export const IMAGE_EXTENSIONS = ["jpg", "jpeg", "png", "avif"] as const;
export type ImageExtension = (typeof IMAGE_EXTENSIONS)[number];

const MIME_TYPES = new Set([
  "image/jpeg",
  "image/jpg",
  "image/png",
  "image/avif",
]);

export const IMAGE_ACCEPT =
  ".jpg,.jpeg,.png,.avif,image/jpeg,image/png,image/avif";

export const IMAGE_HELP =
  "JPG, JPEG, PNG o AVIF. Tamaño máximo: 50 MB.";

export interface ImageFileLike {
  name: string;
  size: number;
  type: string;
}

export function imageExtension(
  name: string,
  type = "",
): ImageExtension | null {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";
  if ((IMAGE_EXTENSIONS as readonly string[]).includes(extension)) {
    return extension as ImageExtension;
  }

  if (type === "image/jpeg" || type === "image/jpg") return "jpg";
  if (type === "image/png") return "png";
  if (type === "image/avif") return "avif";
  return null;
}

/** Devuelve un mensaje de error o null si la imagen es válida. */
export function validateImageFile(file: ImageFileLike): string | null {
  const extension = imageExtension(file.name, file.type);
  if (!extension) {
    return "El formato no es válido. Usá JPG, JPEG, PNG o AVIF.";
  }

  if (file.type && !MIME_TYPES.has(file.type)) {
    return "El formato no es válido. Usá JPG, JPEG, PNG o AVIF.";
  }

  if (file.size <= 0) {
    return "El archivo está vacío.";
  }

  if (file.size > MAX_IMAGE_BYTES) {
    return "La imagen supera el máximo de 50 MB.";
  }

  return null;
}

export function imageContentType(extension: string): string {
  switch (extension.toLowerCase()) {
    case "png":
      return "image/png";
    case "avif":
      return "image/avif";
    default:
      return "image/jpeg";
  }
}
