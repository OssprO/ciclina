import type { LoggerService } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import type { NextFunction, Request, Response } from 'express';
import helmet from 'helmet';
import { requestLog } from '../logging/request-log.js';
import { ProblemDetailsFilter } from './problem-details.filter.js';

/**
 * HTTP setup shared by `main.ts` and the tests, so they exercise what production runs.
 *
 * No CORS: the app and the API share an origin (Vite's proxy in development, nginx in
 * production), so the browser's same-origin policy is the whole policy.
 */
export function configureApp(
  app: NestExpressApplication,
  logger: LoggerService,
): NestExpressApplication {
  app.disable('x-powered-by');
  app.use(requestLog(logger));
  app.use(helmet());
  // Nothing the API answers may stay in a browser's cache.
  app.use((_request: Request, response: Response, next: NextFunction) => {
    response.setHeader('Cache-Control', 'no-store');
    next();
  });
  app.useBodyParser('json', { limit: '1mb' });
  app.setGlobalPrefix('api');
  app.useGlobalFilters(new ProblemDetailsFilter());
  app.enableShutdownHooks();
  return app;
}
