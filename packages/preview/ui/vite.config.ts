// Builds the preview's own interface to packages/preview/dist: one script and one stylesheet under fixed names, which the preview's server names in its pages (docs/explanation/design/preview.md).
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import { defineConfig, type Plugin } from 'vite';

const here = (path: string) => fileURLToPath(new URL(path, import.meta.url));

/** Vite writes the licences of the script's packages; these are of what else the build holds: styles, the font and shadcn's components. */
const OTHERS = {
  'shadcn/ui': 'components/ui/LICENSE.md',
  'Tailwind CSS': '../../../node_modules/tailwindcss/LICENSE',
  'tw-animate-css': '../../../node_modules/tw-animate-css/LICENSE',
  Inter: '../../../node_modules/@fontsource-variable/inter/LICENSE',
};
const otherLicenses: Plugin = {
  name: 'other-licenses',
  generateBundle() {
    const source = Object.entries(OTHERS).map(([name, path]) => `# ${name}\n\n${readFileSync(here(path), 'utf8').trim()}\n`);
    this.emitFile({ type: 'asset', fileName: 'licenses-styles.md', source: source.join('\n') });
  },
};

export default defineConfig({
  root: here('.'),
  base: '/ui/',
  plugins: [react(), tailwindcss(), otherLicenses],
  resolve: { alias: { '@': here('.') } },
  build: {
    outDir: here('../dist'),
    emptyOutDir: true,
    target: 'es2022',
    license: { fileName: 'licenses.md' },
    rollupOptions: {
      input: here('main.tsx'),
      output: { entryFileNames: 'ui.js', chunkFileNames: '[name].js', assetFileNames: (asset) => (asset.names[0]?.endsWith('.css') ? 'ui.css' : '[name][extname]') },
    },
  },
});
