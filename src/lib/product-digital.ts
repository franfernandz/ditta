import {
  MAX_DIGITAL_BYTES,
  digitalContentType,
  digitalExtension,
  digitalFileName,
  isDigitalPathForStore,
} from "@/lib/digital-files";
import type { ProductType } from "@/lib/types";

const DIGITAL_KEYS = [
  "digitalFileName",
  "digitalFilePath",
  "digitalFileSize",
  "digitalFileType",
] as const;

export interface DigitalMetadata {
  digitalFileName: string;
  digitalFilePath: string;
  digitalFileSize: number;
  digitalFileType: string;
}

export function normalizeProductType(value: unknown): ProductType | null {
  if (value === "product" || value === "service" || value === "digital") {
    return value;
  }
  return null;
}

export function hasDigitalFields(body: Record<string, unknown>): boolean {
  return DIGITAL_KEYS.some((key) => key in body);
}

/** Valida el archivo subido y devuelve los campos listos para persistir. */
export function readDigitalMetadata(
  body: Record<string, unknown>,
  storeId: string,
): { value: DigitalMetadata } | { error: string } {
  const fileName =
    typeof body.digitalFileName === "string"
      ? digitalFileName(body.digitalFileName)
      : "";
  const filePath =
    typeof body.digitalFilePath === "string"
      ? body.digitalFilePath.trim()
      : "";
  const fileSize = Math.floor(Number(body.digitalFileSize ?? 0) || 0);

  if (!fileName) {
    return { error: "Subí el archivo digital del producto." };
  }

  if (!isDigitalPathForStore(filePath, storeId)) {
    return { error: "La ruta del archivo digital no es válida." };
  }

  if (fileSize <= 0 || fileSize > MAX_DIGITAL_BYTES) {
    return { error: "El archivo digital debe pesar entre 1 byte y 10 MB." };
  }

  const extension = digitalExtension(fileName);
  if (!extension) {
    return { error: "El formato del archivo digital no es válido." };
  }

  // El content-type se deriva de la extensión y no del body: así una base
  // manipulada no puede servir un archivo con un MIME peligroso.
  return {
    value: {
      digitalFileName: fileName,
      digitalFilePath: filePath,
      digitalFileSize: fileSize,
      digitalFileType: digitalContentType(extension),
    },
  };
}
