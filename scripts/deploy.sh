#!/bin/bash
set -euo pipefail

cd /opt/alertify/frontend

env_file=".env.production.local"

read_key() {
  local key="$1"
  local line
  [[ -f "$env_file" ]] || return 0
  line="$(grep -E "^${key}=" "$env_file" | tail -n 1 || true)"
  line="${line#*=}"
  line="${line%$'\r'}"
  if [[ ${#line} -ge 2 && "$line" == \"*\" && "$line" == *\" ]]; then
    line="${line:1:${#line}-2}"
  elif [[ ${#line} -ge 2 && "$line" == \'*\' && "$line" == *\' ]]; then
    line="${line:1:${#line}-2}"
  fi
  printf '%s' "$line"
}

api_url="${NEXT_PUBLIC_API_URL:-}"
google_id="${NEXT_PUBLIC_GOOGLE_CLIENT_ID:-}"

if [[ -z "$api_url" ]]; then
  api_url="$(read_key NEXT_PUBLIC_API_URL)"
fi
if [[ -z "$google_id" ]]; then
  google_id="$(read_key NEXT_PUBLIC_GOOGLE_CLIENT_ID)"
fi

api_url="${api_url%/}"

if [[ "$api_url" != "https://alerty.in" ]]; then
  echo "Refusing to build: NEXT_PUBLIC_API_URL must be https://alerty.in." >&2
  exit 1
fi

if [[ -z "$google_id" || "$google_id" == *$'\n'* || "$google_id" == *" "* ]]; then
  echo "Refusing to build: NEXT_PUBLIC_GOOGLE_CLIENT_ID is missing." >&2
  exit 1
fi

umask 077
tmp="$(mktemp "${env_file}.tmp.XXXXXX")"
{
  printf 'NEXT_PUBLIC_API_URL=%s\n' "$api_url"
  printf 'NEXT_PUBLIC_GOOGLE_CLIENT_ID=%s\n' "$google_id"
} > "$tmp"
mv "$tmp" "$env_file"

export NEXT_PUBLIC_API_URL="$api_url"
export NEXT_PUBLIC_GOOGLE_CLIENT_ID="$google_id"

npm install
npm run build
sudo systemctl restart alertify-web
