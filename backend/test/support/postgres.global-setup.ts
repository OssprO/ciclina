import { execFileSync } from 'node:child_process';
import { resolve } from 'node:path';
import { PostgreSqlContainer, type StartedPostgreSqlContainer } from '@testcontainers/postgresql';
import type { TestProject } from 'vitest/node';

declare module 'vitest' {
  export interface ProvidedContext {
    /** As the API connects. */
    appUrl: string;
    /** As the migrations connect. */
    migratorUrl: string;
  }
}

let container: StartedPostgreSqlContainer | undefined;

/** PostgreSQL 18 with production's roles script, and the migrations run by the migrator. */
export async function setup(project: TestProject): Promise<void> {
  container = await new PostgreSqlContainer('postgres:18-alpine')
    .withDatabase('ciclina')
    .withUsername('postgres')
    .withPassword('postgres')
    .withEnvironment({ CICLINA_MIGRATOR_PASSWORD: 'migrator', CICLINA_APP_PASSWORD: 'app' })
    .withCopyFilesToContainer([
      {
        source: resolve(import.meta.dirname, '../../../infra/postgres/10-roles.sh'),
        target: '/docker-entrypoint-initdb.d/10-roles.sh',
      },
    ])
    .start();
  const url = (user: string, password: string) =>
    `postgresql://${user}:${password}@${container!.getHost()}:${container!.getPort()}/ciclina`;
  const migratorUrl = url('ciclina_migrator', 'migrator');
  execFileSync('pnpm', ['exec', 'prisma', 'migrate', 'deploy'], {
    env: { ...process.env, MIGRATION_DATABASE_URL: migratorUrl },
    stdio: 'pipe',
  });
  project.provide('migratorUrl', migratorUrl);
  project.provide('appUrl', url('ciclina_app', 'app'));
}

export async function teardown(): Promise<void> {
  await container?.stop();
}
