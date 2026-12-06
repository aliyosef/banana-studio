import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react-swc';
import tailwindcss from '@tailwindcss/vite';
import { fileURLToPath, URL } from 'node:url';

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    rolldownOptions: {
      output: {
        // Keep the framework core in its own chunk. It changes far less often
        // than app code, so returning visitors re-use the cached copy instead
        // of re-downloading everything after each deploy.
        codeSplitting: {
          groups: [
            { name: 'react-vendor', test: /node_modules[\/](react|react-dom|scheduler|react-router)/ },
            { name: 'ui-vendor', test: /node_modules[\/](@radix-ui|motion|lucide-react)/ },
          ],
        },
      },
    },
  },
  server: {
    port: 5173,
    host: true,
  },
});
