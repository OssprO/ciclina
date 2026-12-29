import { describe, expect, it } from 'vitest';
import design from '../../../docs/diseno/tokens.css?raw';
import styles from '../index.css?raw';

const compact = (css: string) => css.replace(/\s+/g, ' ').trim().toLowerCase();

describe('colour tokens', () => {
  it('are the ones in docs/diseno/tokens.css', () => {
    expect(compact(design)).toContain('--periodo:');
    expect(compact(styles)).toContain(compact(design));
  });
});
