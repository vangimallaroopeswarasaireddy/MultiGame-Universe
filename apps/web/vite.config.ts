import path from 'node:path';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';

export default defineConfig({
  envDir: path.resolve(__dirname, '../..'),
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': path.resolve(__dirname, 'src'),
      '@multigame/shared': path.resolve(__dirname, '../../packages/shared/src/index.ts'),
      '@multigame/design-system': path.resolve(
        __dirname,
        '../../packages/design-system/src/index.ts',
      ),
      '@multigame/api-client': path.resolve(
        __dirname,
        '../../packages/api-client/src/index.ts',
      ),
      '@multigame/game-engines': path.resolve(
        __dirname,
        '../../packages/game-engines/src/index.ts',
      ),
      '@multigame/game-ui': path.resolve(
        __dirname,
        '../../packages/game-ui/src/index.ts',
      ),
    },
  },
  server: {
    port: 5173,
    proxy: {
      '/api/v1': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/api/docs': {
        target: 'http://localhost:3000',
        changeOrigin: true,
      },
      '/socket.io': {
        target: 'http://localhost:3000',
        ws: true,
        changeOrigin: true,
      },
    },
  },
});
