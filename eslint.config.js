// @ts-check
import js from '@eslint/js';
import prettier from 'eslint-config-prettier';
import boundaries from 'eslint-plugin-boundaries';
import reactHooks from 'eslint-plugin-react-hooks';
import reactRefresh from 'eslint-plugin-react-refresh';
import { defineConfig, globalIgnores } from 'eslint/config';
import globals from 'globals';
import tseslint from 'typescript-eslint';

const sameModule = { module: '{{from.element.captured.module}}' };

/**
 * Hexagonal dependency rule for the backend (CLAUDE.md, «Reglas de arquitectura»).
 * Default is "allow"; each policy closes one forbidden direction. When several
 * policies match, the last one wins, so narrow "allow" exceptions come last.
 */
const hexagonalPolicies = [
  // The domain knows nothing but itself and the shared kernel: no packages, no Node APIs
  // (time, randomness and IDs come through ports), no other layers.
  {
    from: { element: { types: { anyOf: ['domain', 'shared-kernel'] } } },
    disallow: { to: { module: { origin: ['external', 'core'] } } },
  },
  {
    from: { element: { type: 'shared-kernel' } },
    disallow: {
      to: {
        element: {
          types: {
            anyOf: [
              'domain',
              'application',
              'infrastructure',
              'http',
              'jobs',
              'composition',
              'platform',
            ],
          },
        },
      },
    },
  },
  {
    from: { element: { type: 'domain' } },
    disallow: {
      to: {
        element: {
          types: {
            anyOf: [
              'domain',
              'application',
              'infrastructure',
              'http',
              'jobs',
              'composition',
              'platform',
            ],
          },
        },
      },
    },
  },
  {
    from: { element: { type: 'domain' } },
    allow: { to: { element: { type: 'domain', captured: sameModule } } },
  },

  // Application orchestrates its own domain; other modules are reached only through their use cases.
  {
    from: { element: { type: 'application' } },
    disallow: {
      to: {
        element: { types: { anyOf: ['domain', 'infrastructure', 'http', 'jobs', 'composition'] } },
      },
    },
  },
  {
    from: { element: { type: 'application' } },
    allow: { to: { element: { type: 'domain', captured: sameModule } } },
  },
  {
    from: { element: { type: 'application' } },
    disallow: { to: { module: { origin: 'external', source: '@prisma/*' } } },
  },

  // Adapters implement ports of their own module and never call each other directly. Driving
  // adapters (http, jobs) call use cases; driven ones (infrastructure) implement ports.
  {
    from: { element: { types: { anyOf: ['infrastructure', 'http', 'jobs'] } } },
    disallow: {
      to: {
        element: {
          types: { anyOf: ['domain', 'infrastructure', 'http', 'jobs', 'composition'] },
        },
      },
    },
  },
  {
    from: { element: { type: 'infrastructure' } },
    allow: {
      to: { element: { types: { anyOf: ['domain', 'infrastructure'] }, captured: sameModule } },
    },
  },
  {
    from: { element: { type: 'http' } },
    allow: { to: { element: { types: { anyOf: ['domain', 'http'] }, captured: sameModule } } },
  },
  {
    from: { element: { type: 'jobs' } },
    allow: { to: { element: { types: { anyOf: ['domain', 'jobs'] }, captured: sameModule } } },
  },

  // A Nest module wires its own layers; other modules are reached through their Nest module.
  {
    from: { element: { type: 'composition' } },
    disallow: {
      to: {
        element: {
          types: { anyOf: ['domain', 'application', 'infrastructure', 'http', 'jobs'] },
        },
      },
    },
  },
  {
    from: { element: { type: 'composition' } },
    allow: {
      to: {
        element: {
          types: { anyOf: ['domain', 'application', 'infrastructure', 'http', 'jobs'] },
          captured: sameModule,
        },
      },
    },
  },

  // Cross-cutting platform code must not depend on business modules.
  {
    from: { element: { type: 'platform' } },
    disallow: {
      to: {
        element: {
          types: {
            anyOf: ['domain', 'application', 'infrastructure', 'http', 'jobs', 'composition'],
          },
        },
      },
    },
  },
];

/**
 * The frontend has the same shape: the screens call use cases, these depend on ports, and
 * IndexedDB, HTTP and Web Crypto are adapters in `platform/`. `app/` wires them together.
 */
const frontendPolicies = [
  {
    from: { element: { type: 'feature-application' } },
    disallow: { to: { element: { types: { anyOf: ['feature-ui', 'platform', 'app'] } } } },
  },
  {
    from: { element: { type: 'feature-application' } },
    disallow: { to: { module: { origin: 'external', source: ['react', 'react-dom', 'idb'] } } },
  },
  {
    from: { element: { type: 'feature-ui' } },
    disallow: { to: { element: { types: { anyOf: ['feature-ui', 'platform', 'app'] } } } },
  },
  {
    from: { element: { type: 'feature-ui' } },
    allow: { to: { element: { type: 'feature-ui', captured: sameModule } } },
  },
  {
    from: { element: { type: 'platform' } },
    disallow: { to: { element: { types: { anyOf: ['feature-ui', 'app'] } } } },
  },
];

/** What the engine and the frontend's use cases must receive through a parameter or a port. */
const CLOCKS = ['Date', 'performance', 'setTimeout', 'setInterval', 'Temporal'];
const BROWSER_IO = ['fetch', 'indexedDB', 'localStorage', 'sessionStorage', 'crypto', 'navigator'];

export default defineConfig([
  globalIgnores([
    '**/dist',
    '**/coverage',
    '**/node_modules',
    'backend/src/platform/prisma/generated',
  ]),

  js.configs.recommended,
  tseslint.configs.recommendedTypeChecked,
  {
    languageOptions: {
      parserOptions: {
        projectService: true,
        tsconfigRootDir: import.meta.dirname,
      },
    },
    // From strictTypeChecked, the rules that catch mistakes rather than style: a check that can never
    // fail, a deprecated API, a spread that loses what it copies, a delete on a computed key.
    rules: {
      '@typescript-eslint/no-unnecessary-condition': 'error',
      '@typescript-eslint/no-deprecated': 'error',
      '@typescript-eslint/no-misused-spread': 'error',
      '@typescript-eslint/no-dynamic-delete': 'error',
      // Leaving a key out is `const { [key]: _removed, ...rest } = object`, not a delete.
      '@typescript-eslint/no-unused-vars': ['error', { ignoreRestSiblings: true }],
    },
  },
  {
    files: ['**/*.{js,mjs}'],
    extends: [tseslint.configs.disableTypeChecked],
    languageOptions: { globals: globals.node },
  },

  // Backend (NestJS)
  {
    files: ['backend/**/*.ts'],
    languageOptions: { globals: globals.node },
    plugins: { boundaries },
    settings: {
      'boundaries/elements': [
        { type: 'shared-kernel', pattern: 'backend/src/shared-kernel/**', partialMatch: false },
        {
          type: 'domain',
          pattern: 'backend/src/modules/*/domain/**',
          partialMatch: false,
          capture: ['module'],
        },
        {
          type: 'application',
          pattern: 'backend/src/modules/*/application/**',
          partialMatch: false,
          capture: ['module'],
        },
        {
          type: 'infrastructure',
          pattern: 'backend/src/modules/*/infrastructure/**',
          partialMatch: false,
          capture: ['module'],
        },
        {
          type: 'http',
          pattern: 'backend/src/modules/*/http/**',
          partialMatch: false,
          capture: ['module'],
        },
        // Scheduled jobs: driving adapters triggered by the clock instead of a request.
        {
          type: 'jobs',
          pattern: 'backend/src/modules/*/jobs/**',
          partialMatch: false,
          capture: ['module'],
        },
        // Element patterns match folders, so this one matches the module root. It must come
        // after the layers: the first matching descriptor wins, leaving it only the files at
        // the root, i.e. <module>.module.ts.
        {
          type: 'composition',
          pattern: 'backend/src/modules/*',
          capture: ['module'],
        },
        { type: 'platform', pattern: 'backend/src/platform/**', partialMatch: false },
      ],
      // Specs may import test tooling (vitest) even when they sit next to domain code.
      'boundaries/ignore': ['backend/**/*.spec.ts'],
      'import/resolver': { typescript: { project: 'backend/tsconfig.json' }, node: true },
    },
    rules: {
      'boundaries/dependencies': [
        'error',
        { default: 'allow', checkAllOrigins: true, policies: hexagonalPolicies },
      ],
    },
  },

  // Frontend (React)
  {
    files: ['frontend/**/*.{ts,tsx}'],
    extends: [reactHooks.configs.flat.recommended, reactRefresh.configs.vite],
    languageOptions: { globals: globals.browser },
    plugins: { boundaries },
    settings: {
      'boundaries/elements': [
        {
          type: 'feature-application',
          pattern: 'frontend/src/features/*/application/**',
          partialMatch: false,
          capture: ['module'],
        },
        {
          type: 'feature-ui',
          pattern: 'frontend/src/features/*/ui/**',
          partialMatch: false,
          capture: ['module'],
        },
        { type: 'platform', pattern: 'frontend/src/platform/**', partialMatch: false },
        { type: 'app', pattern: 'frontend/src/app/**', partialMatch: false },
      ],
      'boundaries/ignore': ['frontend/**/*.spec.{ts,tsx}'],
      'import/resolver': { typescript: { project: 'frontend/tsconfig.app.json' }, node: true },
    },
    rules: {
      '@typescript-eslint/consistent-type-imports': 'error',
      'boundaries/dependencies': [
        'error',
        { default: 'allow', checkAllOrigins: true, policies: frontendPolicies },
      ],
    },
  },
  {
    files: ['frontend/src/features/*/application/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: { 'no-restricted-globals': ['error', ...CLOCKS, ...BROWSER_IO] },
  },

  {
    files: ['packages/*/**/*.ts'],
    rules: { '@typescript-eslint/consistent-type-imports': 'error' },
  },
  // The cycle engine is pure (ADR-0002): no dependencies, no Date, no clock, no I/O.
  {
    files: ['packages/cycle/src/**/*.ts'],
    ignores: ['**/*.spec.ts'],
    rules: {
      'no-restricted-globals': [
        'error',
        ...CLOCKS,
        ...BROWSER_IO,
        'process',
        'globalThis',
        'Intl',
        'console',
      ],
      'no-restricted-properties': ['error', { object: 'Math', property: 'random' }],
      'no-restricted-imports': [
        'error',
        { patterns: [{ regex: '^[^.]', message: 'The engine has no dependencies.' }] },
      ],
    },
  },

  prettier,
]);
