// @ts-check
import { defineConfig } from 'astro/config';
import { writeFileSync } from 'node:fs';
import { redirects } from './redirects.mjs';

/** Записує dist/_redirects зі справжніми 301 для Cloudflare Pages / Netlify. */
const redirectsFile = {
  name: 'redirects-file',
  hooks: {
    /** @param {{ dir: URL }} opts */
    'astro:build:done': ({ dir }) => {
      const lines = Object.entries(redirects).map(([from, to]) => `${from} ${to} 301`);
      writeFileSync(new URL('_redirects', dir), lines.join('\n') + '\n');
    },
  },
};

export default defineConfig({
  site: 'https://4candles.in.ua',
  trailingSlash: 'always',
  build: { format: 'directory' },
  prefetch: { prefetchAll: false, defaultStrategy: 'hover' },
  // Старі URL → нові: на статичному хостингу Astro створить сторінки з миттєвою переадресацією
  redirects: Object.fromEntries(Object.entries(redirects).map(([from, to]) => [from.replace(/\/$/, ''), to])),
  integrations: [redirectsFile],
});
