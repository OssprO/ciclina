import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import type { Type } from '@nestjs/common';
import { createLogger } from '../../src/platform/logging/logger.js';
import { configureApp } from '../../src/platform/http/configure-app.js';

/** The API as production configures it, on the given database. */
export async function startApp(
  databaseUrl: string,
  controllers: Type[] = [],
): Promise<NestExpressApplication> {
  process.env['DATABASE_URL'] = databaseUrl;
  // Imported only now: the config module validates the environment when it loads.
  const { AppModule } = await import('../../src/app.module.js');
  const module = await Test.createTestingModule({ imports: [AppModule], controllers }).compile();
  const logger = createLogger({ LOG_LEVEL: 'debug', NODE_ENV: 'production' });
  const app = module.createNestApplication<NestExpressApplication>({ logger });
  await configureApp(app, logger).init();
  return app;
}
