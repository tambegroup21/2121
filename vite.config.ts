import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';
import {PUBLIC_INDEXABLE_ROUTES, ROUTE_PATHS, injectRouteSeoIntoHtml} from './src/utils/seo';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ and generates route-specific static HTML shells
      // for public indexable routes (/industries, /pricing, /lab, /support) so
      // crawlers receive accurate metadata before client hydration.
      {
        name: 'copy-assets-and-static-route-meta',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }

          const baseIndexHtmlPath = path.resolve(distDir, 'index.html');
          if (fs.existsSync(baseIndexHtmlPath)) {
            const baseHtml = fs.readFileSync(baseIndexHtmlPath, 'utf8');
            for (const route of PUBLIC_INDEXABLE_ROUTES) {
              if (route === 'landing') continue;
              const routeSubdir = ROUTE_PATHS[route].replace(/^\/+/, '');
              if (!routeSubdir) continue;
              const targetDir = path.resolve(distDir, routeSubdir);
              fs.mkdirSync(targetDir, {recursive: true});
              fs.writeFileSync(
                path.resolve(targetDir, 'index.html'),
                injectRouteSeoIntoHtml(baseHtml, route),
                'utf8',
              );
            }
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id: string) {
            if (id.includes('node_modules/firebase')) return 'firebase-vendor';
            if (id.includes('node_modules/lucide-react')) return 'lucide-vendor';
            if (id.includes('node_modules/react') || id.includes('node_modules/react-dom')) return 'react-vendor';
            return undefined;
          },
        },
      },
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});
