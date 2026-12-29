import { Body, Controller, Param, Post } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import request from 'supertest';
import { afterAll, beforeAll, describe, expect, inject, it, vi } from 'vitest';
import { startApp } from './support/app.js';

@Controller('probe')
class ProbeController {
  @Post(':id')
  fail(@Param('id') id: string, @Body() body: { note: string }): never {
    throw new Error(`could not save ${id}: ${body.note}`);
  }
}

let app: NestExpressApplication;
let output = '';

beforeAll(async () => {
  const capture = (chunk: string | Uint8Array) => {
    output += chunk.toString();
    return true;
  };
  vi.spyOn(process.stdout, 'write').mockImplementation(capture);
  vi.spyOn(process.stderr, 'write').mockImplementation(capture);
  app = await startApp(inject('appUrl'), [ProbeController]);
});
afterAll(async () => {
  vi.restoreAllMocks();
  await app.close();
});

/** Everything a request carries that must never be written (invariant 2). */
const SECRETS = ['203.0.113.7', 'SecretAgent', 'token-abc', 'cookie-abc', 'note-abc', 'query-abc'];
const send = (path: string) =>
  request(app.getHttpServer())
    .post(path)
    .set('X-Forwarded-For', '203.0.113.7')
    .set('User-Agent', 'SecretAgent/1.0')
    .set('Authorization', 'Bearer token-abc')
    .set('Cookie', 'sid=cookie-abc');

describe('what the API writes and answers about a request', () => {
  it('logs an unexpected error without its message, and hides it from the client', async () => {
    output = '';
    const response = await send('/api/probe/id-abc?q=query-abc')
      .send({ note: 'note-abc' })
      .expect(500);

    expect(response.body).toEqual({
      type: 'about:blank',
      title: 'Internal Server Error',
      status: 500,
      code: 'INTERNAL_ERROR',
    });
    expect(output).toContain('"route":"/api/probe/:id"');
    expect(output).toContain('"status":500');
    expect(output).toContain('"type":"Error"');
    for (const secret of [...SECRETS, 'id-abc', '127.0.0.1', '::ffff']) {
      expect(output).not.toContain(secret);
    }
  });

  it('does not log or repeat a path that is not a route', async () => {
    output = '';
    const response = await send('/api/ana@example.com?q=query-abc').expect(404);

    expect(response.body).toMatchObject({ code: 'NOT_FOUND' });
    expect(response.text).not.toMatch(/ana@example|query-abc/);
    expect(output).toContain('"status":404');
    for (const secret of [...SECRETS, 'ana@example.com']) expect(output).not.toContain(secret);
  });

  it('does not log a body it could not read', async () => {
    output = '';
    await send('/api/probe/1')
      .set('Content-Type', 'application/json')
      .send('{"note": note-abc')
      .expect(400);
    expect(output).not.toContain('note-abc');
  });
});
