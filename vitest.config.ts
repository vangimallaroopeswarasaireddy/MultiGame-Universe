import path from 'node:path';
import { defineConfig } from 'vitest/config';

export default defineConfig({
  resolve: {
    alias: {
      '@multigame/shared': path.resolve(__dirname, 'packages/shared/src/index.ts'),
      '@multigame/design-system': path.resolve(
        __dirname,
        'packages/design-system/src/index.ts',
      ),
      '@multigame/api-client': path.resolve(
        __dirname,
        'packages/api-client/src/index.ts',
      ),
      '@multigame/game-engines': path.resolve(
        __dirname,
        'packages/game-engines/src/index.ts',
      ),
      '@multigame/game-ui': path.resolve(
        __dirname,
        'packages/game-ui/src/index.ts',
      ),
      '@multigame/database': path.resolve(__dirname, 'database/dist/index.js'),
    },
  },
  test: {
    globals: true,
    environment: 'node',
    include: ['tests/**/*.test.ts'],
  },
});
