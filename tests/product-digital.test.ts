import { describe, expect, it } from "vitest";
import { MAX_DIGITAL_BYTES } from "@/lib/digital-files";
import {
  normalizeProductType,
  readDigitalMetadata,
} from "@/lib/product-digital";

describe("normalizeProductType", () => {
  it("acepta los tipos válidos", () => {
    expect(normalizeProductType("product")).toBe("product");
    expect(normalizeProductType("service")).toBe("service");
    expect(normalizeProductType("digital")).toBe("digital");
  });

  it("devuelve null para valores desconocidos", () => {
    expect(normalizeProductType("otro")).toBeNull();
    expect(normalizeProductType(undefined)).toBeNull();
  });
});

describe("readDigitalMetadata", () => {
  const valid = {
    digitalFileName: "guia.pdf",
    digitalFilePath: "digital/store-1/archivo.pdf",
    digitalFileSize: 2048,
  };

  it("devuelve los metadatos normalizados", () => {
    const result = readDigitalMetadata(valid, "store-1");
    expect(result).toEqual({
      value: {
        digitalFileName: "guia.pdf",
        digitalFilePath: "digital/store-1/archivo.pdf",
        digitalFileSize: 2048,
        digitalFileType: "application/pdf",
      },
    });
  });

  it("deriva el content-type de la extensión e ignora el body", () => {
    const result = readDigitalMetadata(
      { ...valid, digitalFileType: "text/html" },
      "store-1",
    );
    expect(result).toMatchObject({
      value: { digitalFileType: "application/pdf" },
    });
  });

  it("exige nombre de archivo", () => {
    expect(readDigitalMetadata({ ...valid, digitalFileName: "" }, "store-1")).toEqual({
      error: "Subí el archivo digital del producto.",
    });
  });

  it("rechaza rutas de otra tienda", () => {
    expect(
      readDigitalMetadata(
        { ...valid, digitalFilePath: "digital/store-2/archivo.pdf" },
        "store-1",
      ),
    ).toEqual({ error: "La ruta del archivo digital no es válida." });
  });

  it("rechaza archivos vacíos o de más de 10 MB", () => {
    expect(
      readDigitalMetadata({ ...valid, digitalFileSize: 0 }, "store-1"),
    ).toMatchObject({ error: expect.stringMatching(/10 MB/) });
    expect(
      readDigitalMetadata(
        { ...valid, digitalFileSize: MAX_DIGITAL_BYTES + 1 },
        "store-1",
      ),
    ).toMatchObject({ error: expect.stringMatching(/10 MB/) });
  });

  it("rechaza extensiones no permitidas", () => {
    expect(
      readDigitalMetadata(
        {
          ...valid,
          digitalFileName: "virus.exe",
          digitalFilePath: "digital/store-1/archivo.pdf",
        },
        "store-1",
      ),
    ).toMatchObject({ error: expect.stringMatching(/formato/i) });
  });
});
