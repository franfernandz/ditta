import pkg from "../../package.json";

/** Versión vigente de la app. Única fuente de verdad: package.json. */
export const APP_VERSION = pkg.version;

/** Versión lista para mostrar en la interfaz (por ejemplo, `v1.0.0`). */
export const APP_VERSION_LABEL = `v${APP_VERSION}`;

/** Fecha de la versión vigente, según CHANGELOG.md. */
export const APP_RELEASE_DATE = "2026-12-09";
