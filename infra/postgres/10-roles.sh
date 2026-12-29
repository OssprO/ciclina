#!/bin/sh
# Database roles (ADR-0008). The postgres image runs it once, when the volume is empty; it can
# also be run again by hand, for example after recreating the database (docs/OPERACION.md):
#   docker compose exec -T db sh /docker-entrypoint-initdb.d/10-roles.sh
#
#   postgres          superuser: backups and restores only, never over the network
#   ciclina_migrator  owns the schema and runs the migrations
#   ciclina_app       the API: reads and writes rows, cannot change the schema
set -eu
: "${CICLINA_MIGRATOR_PASSWORD:?}" "${CICLINA_APP_PASSWORD:?}"

# The image sets POSTGRES_USER only during that first run. psql reads the passwords from the environment (\getenv): they never show in a process list.
psql -v ON_ERROR_STOP=1 --quiet --username "${POSTGRES_USER:-postgres}" --dbname "$POSTGRES_DB" <<'SQL'
\getenv migrator_password CICLINA_MIGRATOR_PASSWORD
\getenv app_password CICLINA_APP_PASSWORD
SELECT 'CREATE ROLE ' || r FROM unnest(ARRAY['ciclina_migrator', 'ciclina_app']) AS r
 WHERE NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = r) \gexec
ALTER ROLE ciclina_migrator LOGIN PASSWORD :'migrator_password';
ALTER ROLE ciclina_app LOGIN PASSWORD :'app_password';

SELECT format('ALTER DATABASE %I OWNER TO ciclina_migrator', current_database()) \gexec
SELECT format('REVOKE ALL ON DATABASE %I FROM PUBLIC', current_database()) \gexec
SELECT format('GRANT CONNECT ON DATABASE %I TO ciclina_app', current_database()) \gexec

ALTER SCHEMA public OWNER TO ciclina_migrator;
REVOKE ALL ON SCHEMA public FROM PUBLIC;
GRANT USAGE ON SCHEMA public TO ciclina_app;
ALTER DEFAULT PRIVILEGES FOR ROLE ciclina_migrator IN SCHEMA public
  GRANT SELECT, INSERT, UPDATE, DELETE ON TABLES TO ciclina_app;
ALTER DEFAULT PRIVILEGES FOR ROLE ciclina_migrator IN SCHEMA public
  GRANT USAGE, SELECT ON SEQUENCES TO ciclina_app;
SQL

# Development only: `prisma migrate dev` creates a shadow database.
if [ "${CICLINA_MIGRATOR_CREATEDB:-false}" = true ]; then
  psql -v ON_ERROR_STOP=1 --quiet --username "${POSTGRES_USER:-postgres}" --dbname "$POSTGRES_DB" \
    -c 'ALTER ROLE ciclina_migrator CREATEDB'
fi
