import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

const isProdIndexable = process.env.PUBLIC_INDEXABLE === 'true';

export default defineConfig({
  site: 'https://mofatizi.top',
  output: 'static',
  outDir: isProdIndexable ? './dist-prod' : './dist',
  trailingSlash: 'always',
  integrations: [
    sitemap({
      filter: (page) => {
        if (!isProdIndexable) return false;
        const excluded = ['/search/', '/404/'];
        return !excluded.some((path) => page.endsWith(path));
      },
    }),
  ],
  build: {
    format: 'directory',
  },
});
