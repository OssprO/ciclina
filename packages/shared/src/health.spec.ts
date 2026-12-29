import { describe, expect, it } from 'vitest';
import { healthResponseSchema } from './index.js';

const health = {
  status: 'ok',
  version: '0.1.0',
  uptimeSeconds: 3,
  timestamp: '2027-01-01T00:00:00.000Z',
};

describe('healthResponseSchema', () => {
  it('accepts what the API answers', () => {
    expect(healthResponseSchema.safeParse(health).success).toBe(true);
  });

  it('requires a version, which the deploy check reads', () => {
    expect(healthResponseSchema.safeParse({ ...health, version: '' }).success).toBe(false);
  });
});
