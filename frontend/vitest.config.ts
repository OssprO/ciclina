import { defineConfig, mergeConfig } from 'vitest/config';
import viteConfig from './vite.config.ts';

export default mergeConfig(
  viteConfig,
  defineConfig({
    test: {
      environment: 'jsdom',
      include: ['src/**/*.spec.{ts,tsx}'],
      // The tokens' test reads the stylesheets, which Vitest empties by default.
      css: true,
      setupFiles: ['./src/test/setup.ts'],
    },
  }),
);
