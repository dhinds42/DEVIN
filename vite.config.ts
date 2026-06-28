import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

export default defineConfig({
  plugins: [react()],
  server: {
    host: true,
    port: 5173,
  },
  preview: {
    host: true,
    port: Number(process.env.PORT) || 4173,
  },
  build: {
    // Raise warning threshold — pages legitimately exceed 500 kB before gzip
    chunkSizeWarningLimit: 600,
    rollupOptions: {
      output: {
        manualChunks(id) {
          // Vendor: React + router (small, always needed)
          if (id.includes('node_modules/react/') || id.includes('node_modules/react-dom/') || id.includes('node_modules/react-router-dom/')) {
            return 'vendor';
          }
          // Charts: recharts + d3 deps (heavy, only on chart pages)
          if (id.includes('node_modules/recharts') || id.includes('node_modules/d3') || id.includes('node_modules/victory')) {
            return 'charts';
          }
          // Supabase client (medium, shared across all authenticated pages)
          if (id.includes('node_modules/@supabase/')) {
            return 'supabase';
          }
          // Lucide icons: split into own chunk to avoid bloating main bundle
          if (id.includes('node_modules/lucide-react')) {
            return 'icons';
          }
          // xlsx: lazy — only loads when export features are used
          if (id.includes('node_modules/xlsx') || id.includes('node_modules/sheetjs')) {
            return 'xlsx';
          }
          // Sentry: monitoring SDK, non-critical path
          if (id.includes('node_modules/@sentry/')) {
            return 'sentry';
          }
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.{test,spec}.{ts,tsx}'],
    coverage: {
      provider: 'v8',
      reporter: ['text', 'json', 'html'],
      include: [
        'src/lib/**',
        'src/services/**',
        'src/hooks/**',
        'src/utils/**',
      ],
      exclude: [
        'src/test/**',
        'node_modules/**',
      ],
    },
  },
});
