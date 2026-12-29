// The architecture rules catch what they must (CLAUDE.md): each case writes a real file that
// breaks one, lints it and removes it. Without this, a rule that stops matching goes unnoticed.
import assert from 'node:assert/strict';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { dirname } from 'node:path';
import { after, before, test } from 'node:test';
import { ESLint } from 'eslint';

const B = 'backend/src/modules/zz-probe';
const F = 'frontend/src/features/zz-probe';
const C = 'packages/cycle/src/zz-probe';
const DEPS = 'boundaries/dependencies';

/** file → [code, the rule that must report it (null: allowed)] */
const cases = {
  [`${B}/domain/ok.ts`]: [`export const x = 1;`, null],
  [`${B}/domain/node.ts`]: [
    `import { randomUUID } from 'node:crypto';\nexport const x = randomUUID;`,
    DEPS,
  ],
  [`${B}/domain/package.ts`]: [`import { z } from 'zod';\nexport const x = z;`, DEPS],
  [`${B}/domain/outward.ts`]: [
    `import { y } from '../infrastructure/ok.js';\nexport const x = y;`,
    DEPS,
  ],
  [`${B}/infrastructure/ok.ts`]: [
    `import { x } from '../domain/ok.js';\nexport const y = x;`,
    null,
  ],
  [`${B}/application/outward.ts`]: [
    `import { y } from '../infrastructure/ok.js';\nexport const x = y;`,
    DEPS,
  ],
  [`${F}/application/ok.ts`]: [`export const x = 1;`, null],
  [`${F}/application/fetches.ts`]: [
    `export const x = () => fetch('/api');`,
    'no-restricted-globals',
  ],
  [`${F}/application/react.ts`]: [
    `import { useState } from 'react';\nexport const x = useState;`,
    DEPS,
  ],
  [`${F}/ui/ok.ts`]: [`import { x } from '../application/ok';\nexport const y = x;`, null],
  [`${F}/ui/adapter.ts`]: [
    `import { x } from '../../../platform/zz-probe/db';\nexport const y = x;`,
    DEPS,
  ],
  [`${F}/ui/alias.ts`]: [`import { x } from '@/platform/zz-probe/db';\nexport const y = x;`, DEPS],
  'frontend/src/platform/zz-probe/db.ts': [`export const x = 1;`, null],
  [`${C}/ok.ts`]: [`export const x = Math.round(1.5);`, null],
  [`${C}/date.ts`]: [`export const x = () => new Date();`, 'no-restricted-globals'],
  [`${C}/random.ts`]: [`export const x = () => Math.random();`, 'no-restricted-properties'],
  [`${C}/package.ts`]: [`import { z } from 'zod';\nexport const x = z;`, 'no-restricted-imports'],
};
const folders = [B, F, C, 'frontend/src/platform/zz-probe'];
const clean = () => folders.forEach((folder) => rmSync(folder, { recursive: true, force: true }));

let results;
before(async () => {
  clean();
  for (const [file, [code]] of Object.entries(cases)) {
    mkdirSync(dirname(file), { recursive: true });
    writeFileSync(file, `${code}\n`);
  }
  results = await new ESLint().lintFiles(Object.keys(cases));
});
after(clean);

for (const [file, [, rule]] of Object.entries(cases)) {
  test(`${file}: ${rule ?? 'allowed'}`, () => {
    const { messages } = results.find((result) => result.filePath.endsWith(file));
    const found = messages.map((message) => message.ruleId);
    if (rule)
      assert.ok(found.includes(rule), `expected ${rule}, got ${found.join(', ') || 'none'}`);
    else assert.deepEqual(found, []);
  });
}
