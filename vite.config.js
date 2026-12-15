import { defineConfig } from 'vite';
import { content, DEFAULT } from './src/types.js';

// Writes the starting hair type into the page at build time, so the words are there before any script runs.
const fill = {
  name: 'fill-hair-type',
  transformIndexHtml: { order: 'pre', handler: (html) => {
    const c = content(DEFAULT);
    return html.replace(/<!--fill:([\w-]+)-->/g, (_, k) => { if (!(k in c)) throw new Error(`No content called ${k}`); return c[k]; });
  } },
};
export default defineConfig({ plugins: [fill] });
