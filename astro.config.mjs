// @ts-check
import { defineConfig } from 'astro/config';

export default defineConfig({
  // Production URL: used for the canonical link and Open Graph URL.
  site: 'https://rantau-uk-nine.vercel.app',
  output: 'static',
  // One page, small CSS: inline it so there is no render-blocking stylesheet request.
  build: { inlineStylesheets: 'always' },
});
