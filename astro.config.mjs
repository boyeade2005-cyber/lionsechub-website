import { defineConfig } from 'astro/config';
export default defineConfig({
  site: process.env.PUBLIC_SITE_URL || 'https://lionsechub.com',
  output: 'static',
  i18n: { defaultLocale: 'en', locales: ['en','fr','ar'], routing: {prefixDefaultLocale:false,redirectToDefaultLocale:false} },
  publicDir: '.v2-public',
  trailingSlash: 'never',
  build: { inlineStylesheets: 'never' },
  vite: {
    build: { assetsInlineLimit: 0 },
    server: {
      fs: {
        deny: [
          '**/.env*',
          '**/*.{crt,pem,key,pfx}',
          '**/.git/**',
          '**/public/**',
          '**/docs/**',
        ],
      },
    },
  },
});
