#!/usr/bin/env bash
set -euo pipefail

cd "$(dirname "$0")/.."

if [[ ! -f .env.admin ]]; then
  printf '%s
' "Arquivo .env.admin não encontrado." >&2
  printf '%s
' "Copie .env.admin.example para .env.admin e preencha as credenciais." >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
source .env.admin
set +a

: "${ADMIN_NAME:?ADMIN_NAME precisa ser informado em .env.admin}"
: "${ADMIN_EMAIL:?ADMIN_EMAIL precisa ser informado em .env.admin}"
: "${ADMIN_PASSWORD:?ADMIN_PASSWORD precisa ser informado em .env.admin}"

if (( ${#ADMIN_PASSWORD} < 12 )); then
  printf '%s
' "ADMIN_PASSWORD deve ter no mínimo 12 caracteres." >&2
  exit 1
fi

if [[ "$ADMIN_PASSWORD" == "replace-with-at-least-12-characters" ]]; then
  printf '%s
' "Substitua a senha de exemplo antes de continuar." >&2
  exit 1
fi

docker compose exec -T   -e ADMIN_NAME="$ADMIN_NAME"   -e ADMIN_EMAIL="$ADMIN_EMAIL"   -e ADMIN_PASSWORD="$ADMIN_PASSWORD"   app npm run db:seed

printf '%s
' "Administrador criado ou atualizado com sucesso."
