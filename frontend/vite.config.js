import { defineConfig, loadEnv } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig(({ mode }) => {
  const { GENERATE_SOURCEMAP } = loadEnv(mode, process.cwd(), 'GENERATE_SOURCEMAP');

  return {
    plugins: [react()],
    envPrefix: 'REACT_APP_',
    resolve: { preserveSymlinks: process.platform === 'win32' },
    build: {
      outDir: 'build',
      sourcemap: GENERATE_SOURCEMAP === 'true',
    },
    server: {
      port: 3001,
      strictPort: true,
      proxy: {
        '/api': process.env.API_PROXY_TARGET || 'http://127.0.0.1:8000',
      },
      watch: { usePolling: process.env.CHOKIDAR_USEPOLLING === 'true' },
    },
    test: { environment: 'jsdom' },
  };
});
