import react from '@astrojs/react';
import { AstroPWAIntegration } from '@vite-pwa/astro';
import { defineConfig } from 'astro/config';
import { llmsFullText } from './scripts/lib/llms-integration';

const icon = (name, size, purpose = 'any') => ({
  src: `/icons/${name}.png`,
  sizes: `${size}x${size}`,
  type: 'image/png',
  purpose,
});

export default defineConfig({
  output: 'static',
  integrations: [
    react(),
    llmsFullText(),
    AstroPWAIntegration({
      injectRegister: false,
      includeManifestIcons: false,
      manifest: {
        name: 'Tyre Birthday',
        short_name: 'Tyre Birthday',
        description: 'See the week a tyre was made.',
        lang: 'en-NG',
        start_url: '/read',
        display: 'standalone',
        background_color: '#ffffff',
        theme_color: '#ffffff',
        icons: [
          icon('icon-192', 192),
          icon('icon-512', 512),
          icon('maskable-512', 512, 'maskable'),
        ],
      },
      generateSW: {
        globPatterns: ['**/*.{html,js,css,woff2}'],
        // Vercel answers /404 with that status, and one failed file stops the whole offline install.
        globIgnores: ['404.html'],
        // Pages take their state from the address, and the saved copy is the same for all of it.
        ignoreURLParametersMatching: [/./],
        navigateFallback: null,
        // The new version waits for the next page load, so nobody loses a photo to a reload.
        skipWaiting: true,
        clientsClaim: true,
        cleanupOutdatedCaches: true,
      },
    }),
  ],
});
