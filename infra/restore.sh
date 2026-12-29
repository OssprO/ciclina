#!/usr/bin/env bash
# Replaces the app's database with a backup (docs/OPERACION.md). Everything after it is lost:
#   ./restore.sh                      the latest copy on this server
#   ./restore.sh <snapshot>           another one, from ./backup.sh list
#   ./restore.sh <snapshot> --remote  from the remote repository
# It asks first, and saves the current database before touching it.
set -euo pipefail
cd "$(dirname "$0")"
# shellcheck source=infra/lib.sh
source ./lib.sh
assert_owner restore

snapshot="${1:-latest}"
from=()
if [[ "${2:-}" == --remote ]]; then
  from=(-r "${remote:?set RESTIC_REMOTE_REPOSITORY in .env}")
fi
staging="${dir}/.restore.dump.part"
trap 'rm -f "$staging"' EXIT

restic "${from[@]}" snapshots --host ciclina --compact "$snapshot" < /dev/null
read -r -p "This REPLACES the database with that copy. Type 'ciclina' to go on: " answer
if [[ "$answer" != ciclina ]]; then
  echo "restore: nothing changed" >&2
  exit 1
fi

restic "${from[@]}" dump --host ciclina "$snapshot" /ciclina.dump > "$staging"
# A dump that cannot be read stops here, with the database still whole.
docker compose exec -T db pg_restore --list < "$staging" > /dev/null
./backup.sh local

docker compose stop api web
psql -d postgres -c 'DROP DATABASE ciclina WITH (FORCE)' -c 'CREATE DATABASE ciclina'
docker compose exec -T db sh /docker-entrypoint-initdb.d/10-roles.sh
docker compose exec -T db pg_restore -U postgres -d ciclina --exit-on-error < "$staging"
docker compose up --detach --wait
echo "restore: done, from ${snapshot}"
