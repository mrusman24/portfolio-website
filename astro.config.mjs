// @ts-check
import { defineConfig } from 'astro/config';
import sitemap from '@astrojs/sitemap';
import node from '@astrojs/node';

// https://astro.build/config
export default defineConfig({
  site: 'https://muhammadusmandev.netlify.app',
  adapter: node({ mode: 'standalone' }),
  integrations: [sitemap()],
  image: {
    domains: ['res.cloudinary.com'],
  },
});
