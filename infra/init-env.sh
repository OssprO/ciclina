#!/usr/bin/env bash
# Writes the .env of a new installation with random passwords:  ./init-env.sh
# It never touches one that exists: its passwords are the ones the database was created with.
set -euo pipefail
cd "$(dirname "$0")"
umask 077
if [[ -e .env ]]; then
  echo "init-env: .env already exists, nothing changed" >&2
  exit 1
fi
while IFS= read -r line; do
  case "$line" in
    POSTGRES_PASSWORD= | CICLINA_MIGRATOR_PASSWORD= | CICLINA_APP_PASSWORD= | RESTIC_PASSWORD=)
      echo "${line}$(openssl rand -hex 32)"
      ;;
    *) echo "$line" ;;
  esac
done < env.production.example > .env
echo "init-env: .env written. Copy it to your password manager: without RESTIC_PASSWORD no backup can be opened."
