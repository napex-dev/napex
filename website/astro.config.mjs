// The website of Napex, napex.dev: a landing page and the Markdown in ../docs, in a design of its own.
import sitemap from '@astrojs/sitemap';
import { defineConfig } from 'astro/config';
import { changedAt } from './src/lib/changed.ts';

export default defineConfig({
  site: 'https://napex.dev',
  trailingSlash: 'never',
  // One .html file per page: GitHub Pages answers /cli with cli.html, without a redirect.
  build: { format: 'file' },
  redirects: { '/docs': '/tutorials/getting-started' },
  integrations: [sitemap({ serialize: (page) => ({ ...page, lastmod: changedAt(new URL(page.url).pathname.slice(1) || 'index') }) })],
  // The colours are the CSS variables in src/styles/site.css, so code follows the theme.
  markdown: { shikiConfig: { theme: 'css-variables' } },
  // The logo, the terminal demo and the measured numbers are read from the repository.
  vite: { server: { fs: { allow: ['..'] } } },
});
