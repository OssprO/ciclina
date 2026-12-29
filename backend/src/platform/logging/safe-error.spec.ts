import { describe, expect, it } from 'vitest';
import { safeError } from './safe-error.js';

describe('safeError', () => {
  it('keeps the class, the code and the frames, not the message', () => {
    const error = Object.assign(new TypeError('Key (email)=(ana@example.com)\nalready exists'), {
      code: 'P2002',
    });
    const safe = safeError(error);

    expect(safe).toMatchObject({ type: 'TypeError', code: 'P2002' });
    expect(safe.at[0]).toContain('safe-error.spec');
    expect(JSON.stringify(safe)).not.toMatch(/ana@example|already/);
  });

  it('writes nothing of a thrown value that is not an error', () => {
    expect(safeError('ana@example.com')).toEqual({ type: 'string', at: [] });
  });

  it('drops a code that is free text', () => {
    expect(safeError(Object.assign(new Error('x'), { code: 'user ana' }))).not.toHaveProperty(
      'code',
    );
  });
});
