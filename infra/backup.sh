#!/usr/bin/env bash
# Encrypted backups of the database with restic (docs/OPERACION.md, ADR-0009):
#   ./backup.sh          every night, from cron: this server, and the remote if there is one
#   ./backup.sh local    from deploy.sh, before the migrations: only this server
#   ./backup.sh init     creates the repositories that are missing
#   ./backup.sh list     the copies in each repository
# Every copy older than 30 days is deleted, so what a user deletes is gone by then.
set -eEuo pipefail
cd "$(dirname "$0")"
# shellcheck source=infra/lib.sh
source ./lib.sh

mode="${1:-nightly}"
case "$mode" in
  init | list | local | nightly) ;;
  *)
    echo "usage: ./backup.sh [local|init|list]" >&2
    exit 2
    ;;
esac
assert_owner backup

# By time, not by number of copies: 30 daily copies reach further back if some nights fail.
forget() { restic "$@" forget --host ciclina --group-by host --keep-within 30d --prune --quiet; }
report() { if [[ "$mode" == nightly ]]; then ping backup "$@"; fi; }

step=start
trap 'report /fail "failed at: $step"' ERR

if [[ "$mode" == list ]]; then
  echo "On this server:"
  restic snapshots --host ciclina --compact
  if [[ -n "$remote" ]]; then
    echo "In the remote:"
    restic -r "$remote" snapshots --host ciclina --compact
  fi
  exit 0
fi

report /start
step="opening the repository on this server"
if ! repository_exists; then restic init --quiet; fi
if [[ "$mode" != local && -n "$remote" ]]; then
  step="opening the remote repository"
  if ! repository_exists -r "$remote"; then
    restic -r "$remote" init --quiet --from-repo /backups/restic --copy-chunker-params
  fi
fi
[[ "$mode" != init ]] || { echo "backup: the repositories are ready"; exit 0; }

# The dump goes whole to a file first: piped straight in, one that fails halfway would still
# leave a snapshot. The plain file lives only until restic has it.
staging="${dir}/.ciclina.dump.part"
trap 'rm -f "$staging"' EXIT
step="dumping the database"
# Without the pending reminders: their times would tell the rhythm of a cycle (ADR-0006).
docker compose exec -T db pg_dump -U postgres -d ciclina --format=custom \
  --exclude-table-data='public.reminder' > "$staging"
step="saving it on this server"
restic backup --host ciclina --tag "$mode" --stdin --stdin-filename ciclina.dump --quiet < "$staging"
rm -f "$staging"

if [[ "$mode" == nightly ]]; then
  step="forgetting old copies on this server"
  forget
  if [[ -n "$remote" ]]; then
    step="copying to the remote"
    restic -r "$remote" copy --from-repo /backups/restic --quiet
    step="forgetting old copies in the remote"
    forget -r "$remote"
    step="checking the remote"
    restic -r "$remote" check --quiet
  fi
fi

step=summary
summary="$(restic snapshots --host ciclina --latest 1 --compact | grep -E '^[0-9a-f]{8} ' | tail -n 1)"
echo "$(date -Is) backup (${mode}): ${summary}"
# The backup is done by now, so failing to write it down only warns: before the first
# migrations the table does not exist yet.
if ! psql -d ciclina -v mode="$mode" -v snapshot="${summary%% *}" > /dev/null <<'SQL'; then
INSERT INTO backup_run (mode, snapshot) VALUES (:'mode', :'snapshot');
DELETE FROM backup_run WHERE created_at < now() - interval '30 days';
SQL
  echo "backup: could not write it down in the database" >&2
fi
report "" "$summary"
