// The website of Napex, napex.dev: a landing page and the Markdown in ../docs, in a design of its own.
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { changedAt } from './src/lib/changed.ts';

export default defineConfig({
  site: 'https://napex.dev',
  trailingSlash: 'never',
  build: { format: 'file' },
  redirects: { '/docs': '/tutorials/getting-started' },
  integrations: [sitemap({ serialize: (page) => ({ ...page, lastmod: changedAt(new URL(page.url).pathname.slice(1) || 'index') }) })],
  markdown: { shikiConfig: { theme: 'css-variables' } },
  vite: { server: { fs: { allow: ['..'] } } },
});
