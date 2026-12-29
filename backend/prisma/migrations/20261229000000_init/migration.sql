-- CreateTable
CREATE TABLE "backup_run" (
    "id" BIGSERIAL NOT NULL,
    "mode" TEXT NOT NULL,
    "snapshot" TEXT,
    "created_at" TIMESTAMPTZ(3) NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT "backup_run_pkey" PRIMARY KEY ("id")
);

-- The app's role gets read and write on every new table by default (infra/postgres/10-roles.sh).
-- These two are not its business: it only reads the backups, and never sees the migrations.
REVOKE INSERT, UPDATE, DELETE ON "backup_run" FROM ciclina_app;
DO $$
BEGIN
  -- Missing in the shadow database that `prisma migrate dev` uses.
  IF to_regclass('public._prisma_migrations') IS NOT NULL THEN
    REVOKE ALL ON "_prisma_migrations" FROM ciclina_app;
  END IF;
END
$$;
