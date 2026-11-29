#!/bin/sh
# Despliega la Pokedex en Docker.
# Uso: ./deploy.sh <ambiente> <puerto_web> <puerto_api>
# Ejemplo dev:  ./deploy.sh dev  8090 3001
# Ejemplo prod: ./deploy.sh prod 8095 3002
set -e

ENV_NAME=$1
WEB_PORT=$2
API_PORT=$3

if [ -z "$ENV_NAME" ] || [ -z "$WEB_PORT" ] || [ -z "$API_PORT" ]; then
  echo "Uso: ./deploy.sh <ambiente> <puerto_web> <puerto_api>"
  exit 1
fi

NETWORK="pokedex_${ENV_NAME}"
API_NAME="pokedex-api-${ENV_NAME}"
WEB_NAME="pokedex-web-${ENV_NAME}"

echo "== Construyendo imagenes (${ENV_NAME}) =="
docker build -t "pokedex-api:${ENV_NAME}" ./api
docker build -t "pokedex-web:${ENV_NAME}" ./frontend

echo "== Eliminando contenedores anteriores =="
docker rm -f "$API_NAME" "$WEB_NAME" 2>/dev/null || true
docker network create "$NETWORK" 2>/dev/null || true

echo "== Levantando contenedores =="
docker run -d --name "$API_NAME" --network "$NETWORK" \
  -e APP_ENV="$ENV_NAME" -p "${API_PORT}:3000" "pokedex-api:${ENV_NAME}"

docker run -d --name "$WEB_NAME" --network "$NETWORK" \
  -e API_HOST="$API_NAME" -p "${WEB_PORT}:80" "pokedex-web:${ENV_NAME}"

echo "== Listo: web en http://localhost:${WEB_PORT} | API en http://localhost:${API_PORT}/health =="
