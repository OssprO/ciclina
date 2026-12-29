import { execFileSync } from 'node:child_process';
import { expect, inject, it } from 'vitest';

it('has a migration for everything in schema.prisma', () => {
  const diff = ['migrate', 'diff', '--from-config-datasource', '--to-schema=prisma/schema.prisma'];
  const output = execFileSync('pnpm', ['exec', 'prisma', ...diff], {
    env: { ...process.env, MIGRATION_DATABASE_URL: inject('migratorUrl') },
    encoding: 'utf8',
  });
  expect(output).toContain('No difference detected');
});
