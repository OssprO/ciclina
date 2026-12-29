import type { LoggerService } from '@nestjs/common';
import type { NextFunction, Request, Response } from 'express';

/**
 * One line per request with an allowlist of four fields, and nothing else (invariant 2,
 * ADR-0007): no IP, user agent, headers, body, query string or identifiers. The route is its
 * pattern (`/api/records/:id`), never the path itself, which can hold anything.
 */
export function requestLog(logger: LoggerService) {
  return (request: Request, response: Response, next: NextFunction): void => {
    const start = performance.now();
    response.on('finish', () => {
      const route = (request.route as { path?: unknown } | undefined)?.path;
      logger.log(
        {
          method: request.method,
          route: typeof route === 'string' ? route : '(none)',
          status: response.statusCode,
          ms: Math.round(performance.now() - start),
        },
        'Request',
      );
    });
    next();
  };
}
