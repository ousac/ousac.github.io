import { fileURLToPath } from 'node:url';
import { defineConfig } from 'vitest/config';

const fromRoot = (path: string) =>
  fileURLToPath(new URL(path, import.meta.url));

export default defineConfig({
  resolve: {
    alias: {
      // `server-only` stops the build if browser code imports a server file.
      // Tests and the content check run outside Next.js, so they get an empty file.
      'server-only': fromRoot('./tests/stubs/server-only.ts'),
      '@content': fromRoot('./content'),
      '@': fromRoot('./src'),
    },
  },
  test: {
    include: ['tests/unit/**/*.test.{ts,tsx}'],
    // Some tests shrink large pictures, which is slow on a busy computer.
    testTimeout: 30_000,
  },
});
