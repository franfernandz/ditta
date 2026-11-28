import { describe, expect, it } from "vitest";
import {
  IMAGE_ACCEPT,
  MAX_IMAGE_BYTES,
  imageContentType,
  imageExtension,
  validateImageFile,
} from "@/lib/images";

describe("imageExtension", () => {
  it("acepta las extensiones permitidas", () => {
    expect(imageExtension("foto.jpg")).toBe("jpg");
    expect(imageExtension("foto.JPEG")).toBe("jpeg");
    expect(imageExtension("foto.png")).toBe("png");
    expect(imageExtension("foto.avif")).toBe("avif");
  });

  it("usa el MIME type cuando el nombre no trae extensión", () => {
    expect(imageExtension("sin-extension", "image/png")).toBe("png");
    expect(imageExtension("sin-extension", "image/jpeg")).toBe("jpg");
  });

  it("rechaza formatos no permitidos", () => {
    expect(imageExtension("foto.gif")).toBeNull();
    expect(imageExtension("foto.webp")).toBeNull();
    expect(imageExtension("foto.gif", "image/gif")).toBeNull();
  });
});

describe("validateImageFile", () => {
  it("acepta imágenes válidas de hasta 50 MB", () => {
    expect(
      validateImageFile({ name: "foto.jpg", size: MAX_IMAGE_BYTES, type: "image/jpeg" }),
    ).toBeNull();
    expect(
      validateImageFile({ name: "foto.avif", size: 1024, type: "image/avif" }),
    ).toBeNull();
  });

  it("rechaza archivos vacíos", () => {
    expect(
      validateImageFile({ name: "foto.png", size: 0, type: "image/png" }),
    ).toContain("vacío");
  });

  it("rechaza archivos de más de 50 MB", () => {
    expect(
      validateImageFile({
        name: "foto.jpg",
        size: MAX_IMAGE_BYTES + 1,
        type: "image/jpeg",
      }),
    ).toContain("50 MB");
  });

  it("rechaza formatos y MIME types inválidos", () => {
    expect(
      validateImageFile({ name: "foto.gif", size: 100, type: "image/gif" }),
    ).toContain("formato");
    expect(
      validateImageFile({ name: "foto.jpg", size: 100, type: "application/pdf" }),
    ).toContain("formato");
  });
});

describe("imageContentType", () => {
  it("devuelve el content type correcto", () => {
    expect(imageContentType("jpg")).toBe("image/jpeg");
    expect(imageContentType("jpeg")).toBe("image/jpeg");
    expect(imageContentType("png")).toBe("image/png");
    expect(imageContentType("avif")).toBe("image/avif");
  });

  it("expone los formatos aceptados en el input file", () => {
    expect(IMAGE_ACCEPT).toContain(".jpg");
    expect(IMAGE_ACCEPT).toContain(".avif");
    expect(IMAGE_ACCEPT).toContain("image/png");
  });
});
