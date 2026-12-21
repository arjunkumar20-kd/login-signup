import { defineConfig } from 'vite';
import { fileURLToPath, URL } from 'node:url';

const page = (name) => fileURLToPath(new URL(name, import.meta.url));

// Extra hostnames allowed to reach the dev server (comma-separated).
// Example: VITE_EXTRA_ALLOWED_HOSTS=my-preview.example.com
// Leave empty for normal local development (localhost is always allowed).
const extraAllowedHosts = (process.env.VITE_EXTRA_ALLOWED_HOSTS || '')
  .split(',')
  .map((host) => host.trim())
  .filter(Boolean);

export default defineConfig({
  // Read VITE_ variables from the shared .env file in the project root.
  envDir: '..',
  server: {
    host: '0.0.0.0',
    port: 3000,
    allowedHosts: extraAllowedHosts,
    proxy: {
      // Local development: forward /api calls to the Express backend.
      '/api': {
        target: 'http://localhost:5000',
        changeOrigin: true,
      },
    },
  },
  build: {
    outDir: 'dist',
    emptyOutDir: true,
    rollupOptions: {
      input: {
        index: page('index.html'),
        login: page('login.html'),
        signup: page('signup.html'),
        forgotPassword: page('forgot-password.html'),
        resetPassword: page('reset-password.html'),
        dashboard: page('dashboard.html'),
      },
    },
  },
});
