# Shared by backup.sh and restore-test.sh (sourced, from the folder with the .env).
# shellcheck shell=bash

# The last value of a variable in .env; cron gives the scripts no environment of their own.
env_value() { sed -n "s/^$1=//p" .env | tail -n 1; }

dir="$(env_value BACKUP_DIR)"
dir="${dir:-/var/backups/ciclina}"
# shellcheck disable=SC2034 # The scripts that source this use it.
remote="$(env_value RESTIC_REMOTE_REPOSITORY)"
ping_url="$(env_value HEALTHCHECKS_PING_URL)"
umask 077

# ping <check> <"" | /start | /fail> [note]: tells healthchecks.io how it went, if configured.
ping() {
  [[ -n "$ping_url" ]] || return 0
  curl -fsS -m 10 --retry 3 -o /dev/null --data-raw "${3:-}" "${ping_url}/$1$2?create=1" ||
    echo "$1: could not reach healthchecks.io" >&2
}

restic() { docker compose --progress quiet run --rm -T --user "$(id -u):$(id -g)" restic "$@"; }
psql() { docker compose exec -T db psql -U postgres -v ON_ERROR_STOP=1 -q "$@"; }

# Everything in the backups' folder must belong to its owner, who runs the scripts from cron and
# from deploy.sh: one run as root leaves files that stop the next backup and the next deploy.
assert_owner() {
  local owner stray
  if [[ ! -d "$dir" ]]; then
    echo "$1: the folder ${dir} (BACKUP_DIR) does not exist" >&2
    exit 1
  fi
  owner="$(stat -c %U "$dir")"
  if [[ "$(id -un)" != "$owner" ]]; then
    echo "$1: run it as ${owner}, not as $(id -un)" >&2
    exit 1
  fi
  stray="$(find "$dir" ! -user "$owner" -print -quit 2> /dev/null || true)"
  if [[ -n "$stray" ]]; then
    echo "$1: ${stray} is not ${owner}'s. As root: chown -R ${owner}: ${dir}" >&2
    ping "$1" /fail "files in ${dir} that are not ${owner}'s"
    exit 1
  fi
  if [[ -z "$(env_value RESTIC_PASSWORD)" ]]; then
    echo "$1: set RESTIC_PASSWORD in .env: backups are always encrypted" >&2
    exit 1
  fi
}

# Whether a repository is there: restic exits with 10 when there is none. Any other failure (a
# wrong key, an unknown host) stops the script with restic's own message.
repository_exists() {
  local status=0 error
  error="$(restic "$@" cat config 2>&1 > /dev/null)" || status=$?
  case "$status" in
    0) return 0 ;;
    10) return 1 ;;
    *)
      echo "$error" >&2
      exit "$status"
      ;;
  esac
}
