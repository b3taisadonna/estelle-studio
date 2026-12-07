import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

const previewHosts = (process.env.PREVIEW_HOST ?? '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean);

export default defineConfig({
  plugins: [react()],
  server: {
    host: '0.0.0.0',
    port: 3000,
    strictPort: true,
    allowedHosts: previewHosts,
  },
});
