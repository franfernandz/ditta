import { describe, expect, it } from "vitest";
import {
  THEMES,
  THEME_IDS,
  getTheme,
  googleFontsHref,
  isThemeId,
  readableText,
  themeStyle,
} from "@/lib/themes";

describe("catálogo de temas", () => {
  it("expone las 9 combinaciones requeridas", () => {
    expect(THEME_IDS).toHaveLength(9);
    expect(Object.keys(THEMES)).toEqual([...THEME_IDS]);
  });

  it("valida identificadores conocidos", () => {
    expect(isThemeId("wine")).toBe(true);
    expect(isThemeId("desconocido")).toBe(false);
  });

  it("usa el tema original como fallback", () => {
    expect(getTheme(null).id).toBe("original");
    expect(getTheme("no-existe").id).toBe("original");
    expect(getTheme("play").id).toBe("play");
  });
});

describe("themeStyle", () => {
  it("genera variables CSS de color y tipografía", () => {
    const style = themeStyle(getTheme("wine")) as Record<string, string>;
    expect(style["--color-primary"]).toBe("#3B0D11");
    expect(style["--color-secondary"]).toBe("#F3E5E1");
    expect(style["--font-heading"]).toContain("DM Serif Display");
    expect(style["--font-body"]).toContain("DM Sans");
  });
});

describe("googleFontsHref", () => {
  it("arma la URL de Google Fonts con los pesos", () => {
    const href = googleFontsHref(getTheme("original"));
    expect(href).toContain("fonts.googleapis.com/css2");
    expect(href).toContain("family=Lora:wght@400;600;700");
    expect(href).toContain("family=Raleway:wght@400;500;600;700");
  });

  it("omite Geist porque se sirve localmente", () => {
    const href = googleFontsHref(getTheme("lava"));
    expect(href).not.toContain("Geist");
    expect(href).toContain("Unbounded");
  });
});

describe("readableText", () => {
  it("elige texto oscuro sobre fondos claros", () => {
    expect(readableText("#FFFFFF")).toBe("#111111");
    expect(readableText("#fef08a")).toBe("#111111");
  });

  it("elige texto claro sobre fondos oscuros", () => {
    expect(readableText("#000000")).toBe("#ffffff");
    expect(readableText("#3B0D11")).toBe("#ffffff");
  });

  it("acepta notación hex corta", () => {
    expect(readableText("#fff")).toBe("#111111");
    expect(readableText("#000")).toBe("#ffffff");
  });
});
