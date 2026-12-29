import { NestFactory } from '@nestjs/core';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { AppModule } from './app.module.js';
import { validateEnv } from './platform/config/env.js';
import { configureApp } from './platform/http/configure-app.js';
import { createLogger } from './platform/logging/logger.js';

const env = validateEnv(process.env);
const logger = createLogger(env);
const app = await NestFactory.create<NestExpressApplication>(AppModule, { logger });
configureApp(app, logger);
await app.listen(env.PORT);
