# Versionado de Ditta

Ditta usa **SemVer** (`MAJOR.MINOR.PATCH`) y mantiene un changelog en la raíz del
repositorio.

## Esquema

| Parte | Cuándo sube |
|---|---|
| `MAJOR` | Cambios incompatibles: modelo de datos, contratos de API o flujo de compra |
| `MINOR` | Features nuevas compatibles: integraciones, páginas, acciones del admin |
| `PATCH` | Correcciones y ajustes compatibles: bugs, textos, estilos, validaciones |

La versión vigente vive en un único lugar: `package.json`. El resto de la app la
lee desde `src/lib/version.ts`:

```ts
import pkg from "../../package.json";

export const APP_VERSION = pkg.version;
export const APP_VERSION_LABEL = `v${APP_VERSION}`;
```

La versión se muestra en:

- el pie de la landing (`/`);
- el pie del directorio (`/tiendas`);
- el pie del panel de tienda (`/admin`);
- la cabecera de la plataforma (`/tienda-admin`).

## Archivos que se actualizan en cada release

1. `package.json` → campo `version`.
2. `CHANGELOG.md` → nueva sección con fecha y cambios.
3. `docs/features.md` → si cambian features o componentes.
4. `docs/verification.md` → si hay una etapa nueva de verificación.

## Cómo publicar una versión

```bash
# 1. Actualizar CHANGELOG.md y la documentación.
# 2. Elegir el tipo de subida: patch | minor | major.
npm version patch

# npm version hace automáticamente:
# - actualiza package.json;
# - crea el commit "vX.Y.Z";
# - crea el tag anotado vX.Y.Z.
```

Si preferís el flujo de checkpoints del proyecto, se puede hacer manualmente:

```bash
# Editar package.json y CHANGELOG.md
./scripts/checkpoint.sh "release vX.Y.Z"
git tag -a vX.Y.Z -m "Ditta vX.Y.Z"
git push origin main --tags
```

## Historial

| Versión | Fecha | Resumen |
|---|---|---|
| `1.1.0` | 2026-12-09 | Página de pedidos, cancelación de transferencias, nueva identidad visual y Fredoka |
| `1.0.2` | 2026-12-08 | Login sin credenciales demo visibles |
| `1.0.1` | 2026-12-08 | Migración de Supabase aplicada, verificación y rotación de contraseñas |
| `1.0.0` | 2026-12-08 | Primera versión formal: Ditta, cupones de uso único y MiCorreo |

El detalle completo está en [`CHANGELOG.md`](../CHANGELOG.md).
