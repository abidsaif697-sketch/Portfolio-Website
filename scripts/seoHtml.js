// Writes search and link-preview tags into index.html from the published content.
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { injectHead } from '../src/data/seo.js';

export default function seoHtml() {
  let root = '';
  return {
    name: 'seo-html',
    configResolved(config) { root = config.root; },
    transformIndexHtml(html) {
      const state = JSON.parse(readFileSync(path.join(root, 'src/data/published.json'), 'utf8'));
      // Before the first publish there is no content to describe.
      return state.en?.nav ? injectHead(html, state) : html;
    },
  };
}
