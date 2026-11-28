import type { CSSProperties } from "react";

export const THEME_IDS = [
  "original",
  "sunset",
  "nature",
  "marine",
  "lava",
  "wave",
  "luxury",
  "wine",
  "play",
] as const;

export type ThemeId = (typeof THEME_IDS)[number];

export interface Theme {
  id: ThemeId;
  name: string;
  fonts: string[];
  colors: [string, string];
}

export const THEMES: Record<ThemeId, Theme> = {
  original: {
    id: "original",
    name: "Original",
    fonts: ["Lora", "Raleway"],
    colors: ["#F887DE", "#DDFFF7"],
  },
  sunset: {
    id: "sunset",
    name: "Sunset",
    fonts: ["Abril Fat Face", "PT Sans"],
    colors: ["#FFA171", "#916656"],
  },
  nature: {
    id: "nature",
    name: "Nature",
    fonts: ["Artifika", "Quicksand"],
    colors: ["#569164", "#C8FAC7"],
  },
  marine: {
    id: "marine",
    name: "Marine",
    fonts: ["Catamaran"],
    colors: ["#93D4FF", "#F5F4D5"],
  },
  lava: {
    id: "lava",
    name: "Lava",
    fonts: ["Unbounded", "Geist"],
    colors: ["#EC854A", "#C24444"],
  },
  wave: {
    id: "wave",
    name: "Wave",
    fonts: ["Space Mono", "Roboto Mono"],
    colors: ["#120458", "#F706CF"],
  },
  luxury: {
    id: "luxury",
    name: "Luxury",
    fonts: ["Cinzel", "Quattrocento Sans"],
    colors: ["#E6E2DC", "#241B15"],
  },
  wine: {
    id: "wine",
    name: "Wine",
    fonts: ["DM Serif Display", "DM Sans"],
    colors: ["#3B0D11", "#F3E5E1"],
  },
  play: {
    id: "play",
    name: "Play",
    fonts: ["Baloo 2", "Quicksand"],
    colors: ["#FEF08A", "#6D28D9"],
  },
};

const FONT_WEIGHTS: Record<string, string> = {
  Lora: "400;600;700",
  Raleway: "400;500;600;700",
  "Abril Fat Face": "400",
  "PT Sans": "400;700",
  Artifika: "400",
  Quicksand: "400;500;600;700",
  Catamaran: "400;600;700",
  Unbounded: "400;600;700",
  "Space Mono": "400;700",
  "Roboto Mono": "400;500;700",
  Cinzel: "400;600;700",
  "Quattrocento Sans": "400;700",
  "DM Serif Display": "400",
  "DM Sans": "400;500;700",
  "Baloo 2": "400;600;700",
};

const SERIF_FONTS = new Set([
  "Lora",
  "Abril Fat Face",
  "Artifika",
  "Cinzel",
  "DM Serif Display",
]);

export function isThemeId(value: string): value is ThemeId {
  return value in THEMES;
}

export function getTheme(id?: string | null): Theme {
  if (id && isThemeId(id)) return THEMES[id];
  return THEMES.original;
}

function fontStack(name: string): string {
  if (name === "Geist") return "var(--font-geist-sans), system-ui, sans-serif";
  const fallback = SERIF_FONTS.has(name) ? "Georgia, serif" : "system-ui, sans-serif";
  return `"${name}", ${fallback}`;
}

export function themeStyle(theme: Theme): CSSProperties {
  const vars: Record<string, string> = {
    "--color-primary": theme.colors[0],
    "--color-secondary": theme.colors[1],
    "--color-on-primary": readableText(theme.colors[0]),
    "--color-on-secondary": readableText(theme.colors[1]),
    "--font-heading": fontStack(theme.fonts[0]),
    "--font-body": fontStack(theme.fonts[1] ?? theme.fonts[0]),
  };
  return vars as unknown as CSSProperties;
}

export function googleFontsHref(theme: Theme): string | null {
  const families = theme.fonts
    .filter((font) => font !== "Geist")
    .map((font) => {
      const weights = FONT_WEIGHTS[font] ?? "400;700";
      return `family=${font.replace(/ /g, "+")}:wght@${weights}`;
    });

  if (families.length === 0) return null;
  return `https://fonts.googleapis.com/css2?${families.join("&")}&display=swap`;
}

function normalizeHex(hex: string): string {
  const clean = hex.replace("#", "");
  return clean.length === 3
    ? clean
        .split("")
        .map((char) => char + char)
        .join("")
    : clean;
}

function channelLuminance(channel: number): number {
  const value = channel / 255;
  return value <= 0.03928
    ? value / 12.92
    : Math.pow((value + 0.055) / 1.055, 2.4);
}

export function relativeLuminance(hex: string): number {
  const value = normalizeHex(hex);
  const r = Number.parseInt(value.slice(0, 2), 16);
  const g = Number.parseInt(value.slice(2, 4), 16);
  const b = Number.parseInt(value.slice(4, 6), 16);
  return (
    0.2126 * channelLuminance(r) +
    0.7152 * channelLuminance(g) +
    0.0722 * channelLuminance(b)
  );
}

/** Relación de contraste WCAG 2.1 entre dos colores. */
export function contrastRatio(background: string, foreground: string): number {
  const lighter = Math.max(
    relativeLuminance(background),
    relativeLuminance(foreground),
  );
  const darker = Math.min(
    relativeLuminance(background),
    relativeLuminance(foreground),
  );
  return (lighter + 0.05) / (darker + 0.05);
}

/**
 * Elige negro o blanco para el máximo contraste. Garantiza >= 4.5:1 en
 * cualquier fondo, que es el mínimo WCAG AA para texto normal.
 */
export function readableText(hex: string): string {
  return contrastRatio(hex, "#000000") >= contrastRatio(hex, "#ffffff")
    ? "#000000"
    : "#ffffff";
}
