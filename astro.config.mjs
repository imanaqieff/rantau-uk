// @ts-check
import { defineConfig } from 'astro/config';

// TODO: set `site` to the Vercel URL once deployed (needed for absolute OG URLs).
export default defineConfig({
  output: 'static',
  // One page, small CSS: inline it so there is no render-blocking stylesheet request.
  build: { inlineStylesheets: 'always' },
});
