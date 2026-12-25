import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig, loadEnv} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => {
  const portals = ['portal', 'poki', 'crazygames', 'crazygames-full', 'gamedistribution', 'gamepix'];
  const standalone = !portals.includes(mode);
  const outDir = standalone ? 'dist' : `build/${mode}`;
  if (mode === 'gamedistribution' && !loadEnv(mode, process.cwd(), 'VITE_GD_').VITE_GD_GAME_ID?.trim()) {
    throw new Error('Set VITE_GD_GAME_ID to the public game hash from the GameDistribution dashboard.');
  }
  return {
    base: './',
    publicDir: standalone ? 'public' : false,
    define: { __PLATFORM__: JSON.stringify(standalone ? 'standalone' : mode) },
    build: { outDir, minify: 'oxc' },
    plugins: [
      react(),
      tailwindcss(),
      !standalone && {
        name: 'portal-html',
        transformIndexHtml: {
          order: 'pre',
          handler(html) {
            return html.replace(/<!-- standalone:start -->[\s\S]*?<!-- standalone:end -->/, '');
          },
        },
      },
      standalone && VitePWA({
        registerType: 'autoUpdate',
        includeAssets: ['icon.svg', 'apple-touch-icon.png', 'pwa-192x192.png', 'pwa-512x512.png', 'pwa-maskable-512x512.png'],
        devOptions: {
          enabled: false,
        },
        workbox: {
          globPatterns: ['**/*.{js,css,html,svg,png,ico,webmanifest}'],
          navigateFallback: 'index.html',
          navigateFallbackDenylist: [/^\/(robots\.txt|sitemap\.xml|timberpeak-plow\.jpg)$/],
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        },
        manifest: {
          id: '/',
          name: 'Timberpeak Plow',
          short_name: 'Timberpeak',
          description: 'Play Timberpeak Plow free in your browser. Clear snowy roads, unlock eight trucks and chase crystal combos in Powder Rush on mobile or desktop.',
          theme_color: '#1b2632',
          background_color: '#1b2632',
          display: 'standalone',
          display_override: ['fullscreen', 'standalone'],
          orientation: 'landscape',
          start_url: './',
          scope: './',
          categories: ['games', 'simulation'],
          icons: [
            {
              src: 'pwa-192x192.png',
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: 'pwa-maskable-512x512.png',
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
          ],
        },
      }),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(import.meta.dirname, outDir);
          const srcAssets = path.resolve(import.meta.dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(import.meta.dirname, '.'),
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
