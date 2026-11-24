#!/usr/bin/env bash
# Crea un checkpoint de seguridad: registra la etapa y hace un commit de Git.
# Uso: ./scripts/checkpoint.sh "descripcion de la etapa"
set -euo pipefail

if [ "$#" -lt 1 ]; then
  echo "Uso: $0 \"descripcion de la etapa\"" >&2
  exit 1
fi

root="$(git rev-parse --show-toplevel)"
cd "$root"

msg="$1"
ts="$(date -u +"%Y-%m-%dT%H:%M:%SZ")"

git add -A
if git diff --cached --quiet; then
  echo "Sin cambios para guardar en el checkpoint."
  exit 0
fi

git commit -q -m "checkpoint: $msg"
hash="$(git rev-parse --short HEAD)"

# El registro se agrega después del commit y se guarda con un commit propio
# para que el historial quede completo y auditable.
printf '| %s | %s | `%s` |\n' "$ts" "$msg" "$hash" >> CHECKPOINTS.md
git add CHECKPOINTS.md
git commit -q -m "checkpoint: registro de $hash"

echo "CHECKPOINT_OK $hash $ts $msg"
