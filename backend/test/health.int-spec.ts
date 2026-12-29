import { healthResponseSchema, problemDetailsSchema } from '@ciclina/shared';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterEach, describe, expect, inject, it, vi } from 'vitest';
import { startApp } from './support/app.js';

let app: NestExpressApplication;
afterEach(() => app.close());

describe('health', () => {
  it('answers with the version, and says it is ready with the database up', async () => {
    app = await startApp(inject('appUrl'));
    for (const path of ['/api/health', '/api/health/ready']) {
      const response = await request(app.getHttpServer()).get(path).expect(200);
      expect(healthResponseSchema.safeParse(response.body).success).toBe(true);
      expect(response.headers['cache-control']).toBe('no-store');
    }
  });

  it('stays up but not ready with the database down', async () => {
    vi.resetModules(); // The configuration is read once per load.
    app = await startApp('postgresql://ciclina_app:app@127.0.0.1:1/ciclina');
    await request(app.getHttpServer()).get('/api/health').expect(200);
    const response = await request(app.getHttpServer()).get('/api/health/ready').expect(503);
    expect(response.type).toBe('application/problem+json');
    expect(problemDetailsSchema.parse(response.body).code).toBe('HTTP_503');
    expect(response.text).not.toMatch(/127\.0\.0\.1|ciclina_app/);
  });
});
