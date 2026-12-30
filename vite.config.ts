import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import path from 'path';
import {defineConfig} from 'vite';
import {VitePWA} from 'vite-plugin-pwa';
import {blaShieldPlugin} from './src/utils/blaShieldPlugin';

export default defineConfig(({ command }) => {
  const basePath = process.env.VITE_BASE_PATH || '/';
  const withLeading = basePath.startsWith('/') ? basePath : `/${basePath}`;
  const normalizedBase = withLeading.endsWith('/') ? withLeading : `${withLeading}/`;

  return {
    base: normalizedBase,
    define:
      command === 'build'
        ? {
            'import.meta.env.DEV': JSON.stringify(false),
            'import.meta.env.PROD': JSON.stringify(true),
          }
        : undefined,
    plugins: [
      react(),
      tailwindcss(),
      VitePWA({
        registerType: 'autoUpdate',
        injectRegister: false,
        includeAssets: [
          'icon.svg',
          'apple-touch-icon.png',
          'favicon-64.png',
          'assets/brand/symbol.svg',
          'assets/brand/wordmark.svg',
        ],
        manifest: {
          id: normalizedBase,
          name: 'FLUIDLAB — Ingénierie des fluides',
          short_name: 'FLUIDLAB',
          description:
            'Logiciel scientifique hors-ligne de mécanique des fluides, pompes et hydraulique.',
          theme_color: '#1045ad',
          background_color: '#f3f5f9',
          lang: 'fr',
          display: 'standalone',
          start_url: normalizedBase,
          scope: normalizedBase,
          shortcuts: [
            {
              name: 'Calculs SI',
              short_name: 'Calculs',
              url: `${normalizedBase}calculs`,
            },
            {
              name: 'Pompes H(Q)',
              short_name: 'Pompes',
              url: `${normalizedBase}pompes`,
            },
            {
              name: 'Réseaux maillés',
              short_name: 'Réseaux',
              url: `${normalizedBase}reseaux`,
            },
            {
              name: 'Modèles 3D (.glb)',
              short_name: 'Modèles 3D',
              url: `${normalizedBase}modeles-3d`,
            },
          ],
          icons: [
            {
              src: `${normalizedBase}pwa-brand-192x192.png`,
              sizes: '192x192',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${normalizedBase}pwa-brand-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'any',
            },
            {
              src: `${normalizedBase}pwa-brand-maskable-512x512.png`,
              sizes: '512x512',
              type: 'image/png',
              purpose: 'maskable',
            },
            {
              src: `${normalizedBase}assets/brand/symbol.svg`,
              sizes: 'any',
              type: 'image/svg+xml',
              purpose: 'any',
            },
          ],
        },
        workbox: {
          cleanupOutdatedCaches: true,
          clientsClaim: true,
          skipWaiting: true,
          maximumFileSizeToCacheInBytes: 6 * 1024 * 1024,
          globPatterns: ['**/*.{js,css,html,ico,png,jpg,webp,svg,woff,woff2}'],
          globIgnores: [
            '**/*.glb',
            '**/*.gltf',
            '**/*.bin',
            '**/models/**',
            '**/decoders/**',
            '**/assets/gallery/**',
            '**/og-image.jpg',
          ],
          runtimeCaching: [
            {
              urlPattern: /\/assets\/gallery\/.*\.webp$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'fluidlab-gallery-webp',
                expiration: {
                  maxEntries: 40,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/models\/.*\.(?:glb|gltf|bin)$|\.(?:glb|gltf|bin)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'fluidlab-3d-models',
                expiration: {
                  maxEntries: 30,
                  maxAgeSeconds: 60 * 60 * 24 * 90,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
            {
              urlPattern: /\/decoders\/.*\.(?:js|wasm)$/i,
              handler: 'CacheFirst',
              options: {
                cacheName: 'fluidlab-3d-decoders',
                expiration: {
                  maxEntries: 12,
                  maxAgeSeconds: 60 * 60 * 24 * 180,
                },
                cacheableResponse: {
                  statuses: [0, 200],
                },
              },
            },
          ],
        },
        devOptions: {
          enabled: false,
          type: 'module',
        },
      }),
      blaShieldPlugin(),
    ],
    resolve: {
      dedupe: ['react', 'react-dom', 'react/jsx-runtime', 'react/jsx-dev-runtime', 'three'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    optimizeDeps: {
      entries: ['index.html', 'src/**/*.{ts,tsx}'],
      holdUntilCrawlEnd: true,
      include: [
        'react',
        'react-dom',
        'react-dom/client',
        'react/jsx-runtime',
        'react/jsx-dev-runtime',
        'lucide-react',
        'katex',
        'echarts',
        'echarts/core',
        'echarts/charts',
        'echarts/components',
        'echarts/renderers',
        'jspdf',
        'jspdf-autotable',
        'read-excel-file/browser',
        'write-excel-file/browser',
        'three',
        'three/addons/controls/OrbitControls.js',
        'three/addons/environments/RoomEnvironment.js',
        'three/addons/exporters/GLTFExporter.js',
        'three/addons/libs/meshopt_decoder.module.js',
        'three/addons/lights/RectAreaLightUniformsLib.js',
        'three/addons/loaders/DRACOLoader.js',
        'three/addons/loaders/GLTFLoader.js',
      ],
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes('node_modules/three')) {
              return 'vendor-three';
            }
            if (id.includes('node_modules/echarts') || id.includes('node_modules/zrender')) {
              return 'vendor-echarts';
            }
            if (id.includes('node_modules/jspdf')) {
              return 'vendor-pdf';
            }
            if (id.includes('node_modules/katex')) {
              return 'vendor-katex';
            }
          },
        },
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
