export const MAX_DIGITAL_BYTES = 10 * 1024 * 1024;

export const DIGITAL_EXTENSIONS = [
  "pdf",
  "doc",
  "docx",
  "xls",
  "xlsx",
  "ppt",
  "pptx",
  "csv",
  "txt",
  "zip",
] as const;

export type DigitalExtension = (typeof DIGITAL_EXTENSIONS)[number];

const MIME_TYPES: Record<DigitalExtension, string> = {
  pdf: "application/pdf",
  doc: "application/msword",
  docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document",
  xls: "application/vnd.ms-excel",
  xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
  ppt: "application/vnd.ms-powerpoint",
  pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation",
  csv: "text/csv",
  txt: "text/plain",
  zip: "application/zip",
};

const ALLOWED_MIME_TYPES = new Set(Object.values(MIME_TYPES));

export const DIGITAL_ACCEPT =
  ".pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt,.zip,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document,application/vnd.ms-excel,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,application/vnd.ms-powerpoint,application/vnd.openxmlformats-officedocument.presentationml.presentation,text/csv,text/plain,application/zip";

export const DIGITAL_HELP =
  "PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, CSV, TXT o ZIP. Tamaño máximo: 10 MB.";

export interface DigitalFileLike {
  name: string;
  size: number;
  type: string;
}

export function digitalExtension(
  name: string,
  type = "",
): DigitalExtension | null {
  const extension = name.split(".").pop()?.toLowerCase() ?? "";

  if ((DIGITAL_EXTENSIONS as readonly string[]).includes(extension)) {
    return extension as DigitalExtension;
  }

  const byMime = (Object.entries(MIME_TYPES) as Array<
    [DigitalExtension, string]
  >).find(([, mime]) => mime === type);

  return byMime?.[0] ?? null;
}

/** Devuelve un mensaje de error o null si el archivo digital es válido. */
export function validateDigitalFile(file: DigitalFileLike): string | null {
  const extension = digitalExtension(file.name, file.type);
  if (!extension) {
    return "El formato no es válido. Usá PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, CSV, TXT o ZIP.";
  }

  if (
    file.type &&
    file.type !== "application/octet-stream" &&
    !ALLOWED_MIME_TYPES.has(file.type)
  ) {
    return "El formato no es válido. Usá PDF, DOC/DOCX, XLS/XLSX, PPT/PPTX, CSV, TXT o ZIP.";
  }

  if (file.size <= 0) {
    return "El archivo está vacío.";
  }

  if (file.size > MAX_DIGITAL_BYTES) {
    return "El archivo supera el máximo de 10 MB.";
  }

  return null;
}

export function digitalContentType(extension: string): string {
  return (
    MIME_TYPES[extension.toLowerCase() as DigitalExtension] ??
    "application/octet-stream"
  );
}

/**
 * Los archivos viven en `digital/{storeId}/{uuid}.{ext}`. La ruta se valida
 * antes de leer o firmar para evitar que un pedido apunte fuera de su tienda.
 */
export function isDigitalPathForStore(
  filePath: string,
  storeId: string,
): boolean {
  if (!storeId) return false;

  const extension = DIGITAL_EXTENSIONS.join("|");
  const pattern = new RegExp(
    `^digital/[A-Za-z0-9-]{1,64}/[A-Za-z0-9-]{1,64}\\.(?:${extension})$`,
    "i",
  );

  return pattern.test(filePath) && filePath.startsWith(`digital/${storeId}/`);
}

export function digitalFileName(fileName: string): string {
  return fileName.replace(/[\r\n"]/g, " ").trim().slice(0, 200);
}
