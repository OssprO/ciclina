#!/usr/bin/env bash
# Rehearses production on this machine, with its real scripts: a first deploy, one that fails
# and goes back, backups, their expiry, both restores, and that no log holds an IP.
#   docker build --target api --build-arg APP_VERSION=0.0.1 -t ciclina-api:rehearsal .
#   docker build --target web -t ciclina-web:rehearsal .
#   infra/test/rehearsal.sh
# Everything lives in a temporary folder and a Compose project of its own, removed at the end.
set -euo pipefail
cd "$(dirname "$0")/.."

export COMPOSE_PROJECT_NAME=ciclina-rehearsal
port=18065
registry_port=15065
registry=ciclina-rehearsal-registry
image="127.0.0.1:${registry_port}/ciclina"
work="$(mktemp -d)"
app="${work}/app"

cleanup() {
  local status=$?
  if ((status != 0)); then echo "REHEARSAL FAILED at: ${current:-start}" >&2; fi
  (cd "$app" 2> /dev/null && docker compose --profile tools down --volumes --timeout 5) > /dev/null 2>&1 || true
  docker rm --force --volumes "$registry" > /dev/null 2>&1 || true
  # deploy.sh prunes the unused images of this app, and with them the ones this was given.
  for part in api web; do docker tag "${image}-${part}:0.0.1" "ciclina-${part}:rehearsal" 2> /dev/null || true; done
  # By tag: by id it would take the images it was given too.
  docker rmi "${image}"-{api,web}:0.0.{1,2,3} > /dev/null 2>&1 || true
  rm -rf "$work"
}
trap cleanup EXIT

step() {
  current="$1"
  echo "— ${SECONDS}s $1"
}
health() { curl -fsS -m 5 "http://127.0.0.1:${port}/api/health/ready"; }
running() { health | grep -q "\"version\":\"$1\""; }
sql() { docker compose exec -T db psql -U postgres -d ciclina -v ON_ERROR_STOP=1 -tAqc "$1"; }
fails() { if "$@" > "${work}/out" 2>&1; then return 1; fi; }
snapshots() { docker compose --progress quiet run --rm -T --user "$(id -u):$(id -g)" restic "$@" snapshots --json; }

step "preparing three versions: one works, one does not start, one has a migration that fails"
docker run --detach --name "$registry" --publish "127.0.0.1:${registry_port}:5000" registry:3 > /dev/null
docker tag ciclina-api:rehearsal "${image}-api:0.0.1"
printf 'FROM ciclina-api:rehearsal\nCMD ["node", "-e", "process.exit(1)"]\n' |
  docker build --quiet --tag "${image}-api:0.0.2" - > /dev/null
printf '%s\n' 'FROM ciclina-api:rehearsal' 'USER root' \
  'RUN mkdir prisma/migrations/29990101000000_broken && echo "SELECT 1/0;" > prisma/migrations/29990101000000_broken/migration.sql' \
  'USER node' | docker build --quiet --tag "${image}-api:0.0.3" - > /dev/null
for version in 0.0.1 0.0.2 0.0.3; do
  docker tag ciclina-web:rehearsal "${image}-web:${version}"
  for part in api web; do docker push --quiet "${image}-${part}:${version}" > /dev/null; done
done

mkdir -p "$app" "${work}/backups"
cp -r docker-compose.yml env.production.example ./*.sh postgres "$app/"
cd "$app"

step "writing the secrets once"
./init-env.sh > /dev/null
fails ./init-env.sh
[[ "$(stat -c %a .env)" == 600 ]]
sed -i -e "s#^CICLINA_IMAGE=.*#CICLINA_IMAGE=${image}#" -e "s#^WEB_PORT=.*#WEB_PORT=${port}#" \
  -e "s#^BACKUP_DIR=.*#BACKUP_DIR=${work}/backups#" .env

step "first deploy, and the same one again"
./deploy.sh 0.0.1 > /dev/null 2>&1
running 0.0.1
./deploy.sh 0.0.1 > /dev/null 2>&1

step "the page, with its headers and only from this origin"
curl -fsSi "http://127.0.0.1:${port}/any/screen" > "${work}/page"
grep -qi "^content-security-policy: default-src 'none'" "${work}/page"
grep -qi '^cache-control: no-cache' "${work}/page"
grep -q '<div id="root">' "${work}/page"
if grep -E '(src|href)="(https?:)?//' "${work}/page"; then false; fi

step "a broken version goes back to the one that ran"
fails ./deploy.sh 0.0.2
running 0.0.1
grep -qx 'CICLINA_TAG=0.0.1' .env

step "a migration that fails goes back too"
fails ./deploy.sh 0.0.3
running 0.0.1
grep -qx 'CICLINA_TAG=0.0.1' .env
# The workflow's log is public: it must not carry the containers' logs.
if grep -q 'division by zero' "${work}/out"; then false; fi
# The recovery in docs/OPERACION.md, and then deploys work again.
docker compose run --rm -T migrate node_modules/.bin/prisma migrate resolve --rolled-back 29990101000000_broken > /dev/null 2>&1
./deploy.sh 0.0.1 > /dev/null 2>&1
running 0.0.1

step "backups without a remote, and their restore test"
./backup.sh > /dev/null
./restore-test.sh | grep -q OK

step "backups with a remote"
echo 'RESTIC_REMOTE_REPOSITORY=/backups/remote' >> .env
./backup.sh init > /dev/null
./backup.sh > /dev/null
./restore-test.sh | grep -q OK

step "copies older than 30 days go, in both repositories"
for repository in /backups/restic /backups/remote; do
  echo old | docker compose --progress quiet run --rm -T --user "$(id -u):$(id -g)" restic -r "$repository" \
    backup --quiet --host ciclina --time "$(date -d '31 days ago' '+%F %T')" --stdin --stdin-filename ciclina.dump
  snapshots -r "$repository" | grep -q "\"time\":\"$(date -d '31 days ago' +%Y-%m)"
done
./backup.sh > /dev/null
for repository in /backups/restic /backups/remote; do
  if snapshots -r "$repository" | grep -q "\"time\":\"$(date -d '31 days ago' +%F)"; then false; fi
done

step "the reminders' times stay out of the backups, and a real restore works"
sql "SET ROLE ciclina_migrator; CREATE TABLE reminder (fire_at timestamptz); CREATE TABLE kept (x int);
     INSERT INTO reminder VALUES (now()); INSERT INTO kept VALUES (7)"
./backup.sh local > /dev/null
sql 'UPDATE kept SET x = 0'
fails ./restore.sh latest < <(echo no)
[[ "$(sql 'SELECT x FROM kept')" == 0 ]]
./restore.sh latest < <(echo ciclina) > /dev/null 2>&1
[[ "$(sql 'SELECT x FROM kept')" == 7 && "$(sql 'SELECT count(*) FROM reminder')" == 0 ]]
[[ "$(sql "SELECT has_table_privilege('ciclina_app', 'kept', 'INSERT') AND NOT has_schema_privilege('ciclina_app', 'public', 'CREATE')")" == t ]]
running 0.0.1

step "no log holds an IP, a user agent or a path"
request() { curl -s -o /dev/null -H 'X-Forwarded-For: 203.0.113.7' -A 'SecretAgent/1.0' "http://127.0.0.1:${port}$1"; }
request '/secret-path?q=secret-query'
request '/api/secret-path?q=secret-query'
docker compose stop api > /dev/null 2>&1
request '/api/secret-path' # nginx's own error: 502
docker compose logs --no-color > "${work}/logs" 2>&1
grep -q '"status":404' "${work}/logs"
if grep -nE '203\.0\.113\.7|SecretAgent|secret-|client: ' "${work}/logs"; then false; fi

step "nothing left in the clear"
if find "${work}/backups" -name '*.part' | grep .; then false; fi
echo "REHEARSAL OK"
