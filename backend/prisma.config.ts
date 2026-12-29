import { defineConfig } from 'prisma/config';

// The Prisma CLI does not read .env by itself. Missing is fine: `prisma generate` needs no
// database, and production passes the variable in the environment.
try {
  process.loadEnvFile('.env');
} catch {
  // no .env file
}

export default defineConfig({
  schema: 'prisma/schema.prisma',
  migrations: { path: 'prisma/migrations' },
  // Migrations run with a role of their own; the API's cannot change the schema (ADR-0008).
  datasource: { url: process.env['MIGRATION_DATABASE_URL'] ?? '' },
});
