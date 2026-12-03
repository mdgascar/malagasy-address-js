import { readdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const rootDir = fileURLToPath(new URL('..', import.meta.url));
const packagesDir = `${rootDir}packages/`;
const packageAliases = [
  ...readdirSync(packagesDir).map((name) => ({
    find: new RegExp(`^@mdgascar/${name}$`),
    replacement: `${packagesDir}${name}/src/index.ts`,
  })),
];

/** Handbook: 100% coverage on library code; CI fails below it. */
const FULL_COVERAGE = 100;

export default defineConfig({
  root: rootDir,
  resolve: { alias: packageAliases },
  test: {
    include: ['packages/*/test/**/*.test.ts', 'conformance/**/*.test.ts', 'tools/**/*.test.ts'],
    coverage: {
      provider: 'v8',
      include: ['packages/*/src/**/*.ts'],
      reporter: ['text', 'lcov'],
      thresholds: {
        branches: FULL_COVERAGE,
        functions: FULL_COVERAGE,
        lines: FULL_COVERAGE,
        statements: FULL_COVERAGE,
      },
    },
  },
});
