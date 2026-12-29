import { ConsoleLogger, type LogLevel } from '@nestjs/common';
import type { Env } from '../config/env.js';

const LEVELS: Record<Env['LOG_LEVEL'], LogLevel[]> = {
  silent: [],
  error: ['fatal', 'error'],
  warn: ['fatal', 'error', 'warn'],
  info: ['fatal', 'error', 'warn', 'log'],
  debug: ['fatal', 'error', 'warn', 'log', 'debug'],
};

/** One JSON object per line in production, readable text in development (ADR-0007). */
export function createLogger(env: Pick<Env, 'LOG_LEVEL' | 'NODE_ENV'>): ConsoleLogger {
  const json = env.NODE_ENV === 'production';
  return new ConsoleLogger({ json, colors: !json, logLevels: LEVELS[env.LOG_LEVEL] });
}
