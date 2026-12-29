import { defineConfig } from 'vitest/config';

// Integration tests: the API and the real migrations on a PostgreSQL started by Testcontainers.
export default defineConfig({
  test: {
    include: ['test/**/*.int-spec.ts'],
    globalSetup: ['test/support/postgres.global-setup.ts'],
    // One database for the whole run.
    fileParallelism: false,
    hookTimeout: 120_000,
    testTimeout: 30_000,
  },
});
