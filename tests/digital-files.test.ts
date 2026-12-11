import { describe, expect, it } from "vitest";
import {
  MAX_DIGITAL_BYTES,
  digitalContentType,
  digitalExtension,
  digitalFileName,
  isDigitalPathForStore,
  validateDigitalFile,
} from "@/lib/digital-files";

describe("digitalExtension", () => {
  it("reconoce las extensiones permitidas", () => {
    expect(digitalExtension("guia.pdf")).toBe("pdf");
    expect(digitalExtension("planilla.XLSX")).toBe("xlsx");
    expect(digitalExtension("paquete.zip")).toBe("zip");
  });

  it("usa el MIME cuando el nombre no tiene extensión", () => {
    expect(digitalExtension("archivo", "application/pdf")).toBe("pdf");
    expect(digitalExtension("archivo", "text/csv")).toBe("csv");
  });

  it("rechaza extensiones no permitidas", () => {
    expect(digitalExtension("foto.jpg")).toBeNull();
    expect(digitalExtension("app.exe")).toBeNull();
  });
});

describe("validateDigitalFile", () => {
  it("acepta un archivo válido", () => {
    expect(
      validateDigitalFile({ name: "guia.pdf", size: 1024, type: "application/pdf" }),
    ).toBeNull();
  });

  it("rechaza formatos no permitidos", () => {
    expect(
      validateDigitalFile({ name: "foto.jpg", size: 1024, type: "image/jpeg" }),
    ).toMatch(/formato/i);
  });

  it("rechaza archivos vacíos", () => {
    expect(
      validateDigitalFile({ name: "guia.pdf", size: 0, type: "application/pdf" }),
    ).toMatch(/vacío/i);
  });

  it("rechaza archivos de más de 10 MB", () => {
    expect(
      validateDigitalFile({
        name: "guia.pdf",
        size: MAX_DIGITAL_BYTES + 1,
        type: "application/pdf",
      }),
    ).toMatch(/10 MB/i);
  });

  it("acepta exactamente el límite de 10 MB", () => {
    expect(
      validateDigitalFile({
        name: "guia.pdf",
        size: MAX_DIGITAL_BYTES,
        type: "application/pdf",
      }),
    ).toBeNull();
  });

  it("tolera el tipo genérico del navegador", () => {
    expect(
      validateDigitalFile({
        name: "guia.pdf",
        size: 1024,
        type: "application/octet-stream",
      }),
    ).toBeNull();
  });
});

describe("digitalContentType", () => {
  it("devuelve el MIME esperado", () => {
    expect(digitalContentType("pdf")).toBe("application/pdf");
    expect(digitalContentType("CSV")).toBe("text/csv");
  });

  it("usa un MIME genérico para una extensión desconocida", () => {
    expect(digitalContentType("bin")).toBe("application/octet-stream");
  });
});

describe("isDigitalPathForStore", () => {
  it("acepta una ruta de la tienda con extensión válida", () => {
    expect(
      isDigitalPathForStore("digital/store-1/abc-123.pdf", "store-1"),
    ).toBe(true);
  });

  it("rechaza una ruta de otra tienda", () => {
    expect(
      isDigitalPathForStore("digital/store-2/abc-123.pdf", "store-1"),
    ).toBe(false);
  });

  it("rechaza rutas con recorrido de directorios", () => {
    expect(
      isDigitalPathForStore("digital/store-1/../store-2/abc.pdf", "store-1"),
    ).toBe(false);
  });

  it("rechaza extensiones no permitidas", () => {
    expect(
      isDigitalPathForStore("digital/store-1/abc.exe", "store-1"),
    ).toBe(false);
  });
});

describe("digitalFileName", () => {
  it("quita saltos de línea y comillas", () => {
    expect(digitalFileName('mi "guia".pdf\n')).toBe("mi  guia .pdf");
  });
});
