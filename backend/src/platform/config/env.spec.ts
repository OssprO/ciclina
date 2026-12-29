import { describe, expect, it } from 'vitest';
import { validateEnv } from './env.js';

const DATABASE_URL = 'postgresql://ciclina_app:secret@localhost:5434/ciclina';

describe('validateEnv', () => {
  it('applies the defaults', () => {
    expect(validateEnv({ DATABASE_URL })).toEqual({
      NODE_ENV: 'development',
      PORT: 3000,
      LOG_LEVEL: 'info',
      APP_VERSION: 'dev',
      DATABASE_URL,
    });
  });

  it('lists every invalid variable at once', () => {
    expect(() => validateEnv({ PORT: 'abc' })).toThrow(/PORT[\s\S]*DATABASE_URL/);
  });

  it('never repeats a value, which may be a secret', () => {
    const attempt = () => validateEnv({ DATABASE_URL: 'mysql://root:hunter2@db/x' });
    expect(attempt).toThrow(/DATABASE_URL/);
    expect(attempt).not.toThrow(/hunter2/);
  });
});
