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
          navigateFallbackDenylist: [/^\/(robots\.txt|sitemap\.xml|timberpeak-plow\.jpg|install-(desktop|touch)\.jpg)$/],
          cleanupOutdatedCaches: true,
          maximumFileSizeToCacheInBytes: 5 * 1024 * 1024,
        },
        manifest: {
          id: '/',
          name: 'Timberpeak Plow',
          short_name: 'Timberpeak',
          description: 'Play Timberpeak Plow free in your browser. Clear snowy roads, unlock eight trucks and chase crystal combos in Powder Rush on mobile or desktop.',
          lang: 'en',
          theme_color: '#081e31',
          background_color: '#081e31',
          display: 'standalone',
          display_override: ['fullscreen', 'standalone'],
          orientation: 'landscape',
          start_url: './',
          scope: './',
          categories: ['games', 'simulation'],
          screenshots: [
            { src: 'install-desktop.jpg', sizes: '1280x720', type: 'image/jpeg', form_factor: 'wide', label: 'Driving through Timberpeak Valley' },
            { src: 'install-touch.jpg', sizes: '896x414', type: 'image/jpeg', form_factor: 'narrow', label: 'Landscape driving with touch controls' },
          ],
          shortcuts: [
            { name: 'Free drive', url: './?autostart=1', icons: [{ src: 'shortcut-96.png', sizes: '96x96', type: 'image/png' }] },
            { name: 'Powder Rush', url: './?mode=rush', icons: [{ src: 'shortcut-96.png', sizes: '96x96', type: 'image/png' }] },
          ],
          icons: [
            { src: 'pwa-maskable-192x192.png', sizes: '192x192', type: 'image/png', purpose: 'maskable' },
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
