import { Client } from 'pg';
import { afterAll, beforeAll, describe, expect, inject, it } from 'vitest';

const app = new Client({ connectionString: inject('appUrl') });
const migrator = new Client({ connectionString: inject('migratorUrl') });
beforeAll(() => Promise.all([app.connect(), migrator.connect()]));
afterAll(() => Promise.all([app.end(), migrator.end()]));

const DENIED = { code: '42501' }; // insufficient_privilege

describe('database roles (ADR-0008)', () => {
  it('keeps the schema out of reach of the app', async () => {
    await expect(app.query('CREATE TABLE intruder (id int)')).rejects.toMatchObject(DENIED);
    await expect(app.query('ALTER TABLE backup_run ADD x int')).rejects.toMatchObject(DENIED);
    await expect(app.query('DROP TABLE backup_run')).rejects.toMatchObject(DENIED);
    await expect(app.query('CREATE ROLE intruder')).rejects.toMatchObject(DENIED);
  });

  it('lets the app read the backups, not write them or see the migrations', async () => {
    await expect(app.query('SELECT * FROM backup_run')).resolves.toBeDefined();
    await expect(app.query("INSERT INTO backup_run (mode) VALUES ('fake')")).rejects.toMatchObject(
      DENIED,
    );
    await expect(app.query('SELECT * FROM _prisma_migrations')).rejects.toMatchObject(DENIED);
  });

  it('gives the app read and write on the tables that future migrations create', async () => {
    await migrator.query('CREATE TABLE future (id serial PRIMARY KEY, x int)');
    try {
      await app.query('INSERT INTO future (x) VALUES (1)');
      await app.query('UPDATE future SET x = 2');
      await app.query('DELETE FROM future');
    } finally {
      await migrator.query('DROP TABLE future');
    }
  });

  it('gives neither role superuser powers', async () => {
    const { rows } = await app.query(
      `SELECT count(*)::int AS n FROM pg_roles
        WHERE rolname LIKE 'ciclina%' AND (rolsuper OR rolcreaterole OR rolcreatedb)`,
    );
    expect(rows).toEqual([{ n: 0 }]);
  });
});
