import { defineConfig } from 'vitest/config';

export default defineConfig({
  test: {
    include: ['test/*.test.mjs'],
    coverage: {
      include: ['dist/**/*.js'],
      exclude: ['dist/main.js', 'dist/database/data-source.js', 'dist/catalog/import-cli.js'],
      thresholds: { lines: 90, statements: 90, functions: 90, branches: 90 },
    },
  },
});
