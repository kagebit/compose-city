import { defineConfig } from 'astro/config';
import obfuscate from './scripts/obfuscate.mjs';

// SITE_URL=https://… at build time turns on absolute canonical/social URLs once a domain is set.
const site = process.env.SITE_URL || undefined;

export default defineConfig({
  site,
  // Never inline: the CSP allows only same-origin scripts and styles.
  build: { inlineStylesheets: 'never' },
  integrations: [obfuscate()],
  // Third-party code (three, yaml, lz-string) gets its own vendor chunk; no source maps in production.
  vite: {
    build: {
      assetsInlineLimit: 0,
      sourcemap: false,
      rollupOptions: {
        output: {
          manualChunks: (id) => (id.includes('node_modules') ? 'vendor' : undefined),
        },
      },
    },
  },
});
