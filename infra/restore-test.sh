#!/usr/bin/env bash
# Proves that the backups can be restored (docs/OPERACION.md):  ./restore-test.sh
# Restores the latest copy (the remote's, if there is one) into a database of its own, checks
# its migrations, its rows and its permissions, and drops it. The app's database is never
# touched. Run it every three months.
set -eEuo pipefail
cd "$(dirname "$0")"
# shellcheck source=infra/lib.sh
source ./lib.sh
assert_owner restore-test

started=$SECONDS
scratch=restore_test
staging="${dir}/.restore-test.dump.part"
from=()
if [[ -n "$remote" ]]; then from=(-r "$remote"); fi

cleanup() {
  rm -f "$staging"
  psql -d postgres -c "DROP DATABASE IF EXISTS ${scratch}" > /dev/null 2>&1 || true
}
trap cleanup EXIT
step=start
trap 'ping restore-test /fail "failed at: $step"' ERR

step="downloading the latest backup"
snapshot="$(restic "${from[@]}" snapshots --host ciclina --latest 1 --compact | grep -E '^[0-9a-f]{8} ' | tail -n 1 | awk '{ print $1 " " $2 " " $3 }')"
restic "${from[@]}" dump "${snapshot%% *}" /ciclina.dump > "$staging"

step="restoring it"
psql -d postgres -c "DROP DATABASE IF EXISTS ${scratch}" -c "CREATE DATABASE ${scratch}" 2> /dev/null
# With its owners and permissions: the roles exist, 10-roles.sh created them.
docker compose exec -T db pg_restore -U postgres -d "$scratch" --exit-on-error < "$staging"

step="checking its migrations"
migrations="$(psql -d "$scratch" -tAc 'SELECT count(*) FROM _prisma_migrations WHERE finished_at IS NOT NULL AND rolled_back_at IS NULL')"
((migrations > 0))
step="checking its rows"
backups="$(psql -d "$scratch" -tAc 'SELECT count(*) FROM backup_run')"
step="checking its permissions"
[[ "$(psql -d "$scratch" -tAc "SELECT has_table_privilege('ciclina_app', 'backup_run', 'SELECT') AND NOT has_schema_privilege('ciclina_app', 'public', 'CREATE')")" == t ]]

result="snapshot ${snapshot} UTC, ${migrations} migrations, ${backups} backups noted, $((SECONDS - started)) s"
echo "$(date -Is) restore-test: OK (${result})"
ping restore-test "" "$result"
