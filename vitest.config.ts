import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    projects: ['packages/*'],
    // Coverage is configured at the root when running through projects.
    coverage: {
      provider: 'v8',
      include: ['packages/engine/src/**'],
      thresholds: { lines: 95, branches: 95, functions: 100 },
    },
  },
});
