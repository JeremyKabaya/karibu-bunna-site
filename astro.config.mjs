// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';

// The live domain. Set SITE_URL in GitHub (Settings > Secrets and variables > Actions > Variables).
const site = process.env.SITE_URL || 'https://karibubunna.example';

export default defineConfig({
  site,
  trailingSlash: 'always',
  build: { format: 'directory', inlineStylesheets: 'always' },
  compressHTML: true,
  // Never inline scripts or assets into the HTML, so the strict security policy can allow only our own files.
  vite: { build: { assetsInlineLimit: 0 } },
  image: { responsiveStyles: false },
  integrations: [sitemap({ filter: (page) => !page.includes('/order/') && !page.includes('/checkout/'), lastmod: new Date() })],
});
