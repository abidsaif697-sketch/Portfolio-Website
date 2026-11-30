// Find and replace across visible text. Images, links, colours and settings are never touched.

const SKIP = new Set(['id', 'number', 'image', 'screens', 'media', 'accent', 'color', 'profilePhoto', 'formKey', 'formEndpoint', 'formMode',
  'email', 'behance', 'linkedin', 'facebook', 'youtube', 'behanceUrl']);
const PAGE_OF = { nav: 'profile', hero: 'hero', contact: 'contact', text: 'text', projects: 'projects', experience: 'experience', services: 'services' };

const escape = text => text.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

function walk(value, path, visit) {
  if (typeof value === 'string') return visit(value, path);
  if (Array.isArray(value)) return value.map((v, i) => walk(v, [...path, i], visit));
  if (value && typeof value === 'object') {
    return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, SKIP.has(k) ? v : walk(v, [...path, k], visit)]));
  }
  return value;
}

const ROOTS = [['en'], ['ar'], ['reviews', 'en'], ['reviews', 'ar']];
const read = (state, root) => root.reduce((o, k) => o[k], state);

export function findText(state, query, matchCase = false) {
  if (!query) return [];
  const needle = new RegExp(escape(query), matchCase ? '' : 'i');
  const results = [];
  for (const root of ROOTS) {
    walk(read(state, root), [], (text, path) => {
      if (needle.test(text)) {
        const isReview = root[0] === 'reviews';
        results.push({
          page: isReview ? 'reviews' : PAGE_OF[path[0]],
          where: [...root, ...path].join(' › '),
          text,
        });
      }
      return text;
    });
  }
  return results;
}

export function replaceText(state, query, replacement, matchCase = false) {
  if (!query) return state;
  const needle = new RegExp(escape(query), matchCase ? 'g' : 'gi');
  // A function replacement keeps "$" in the new text literal.
  const run = value => walk(value, [], text => text.replace(needle, () => replacement));
  return { ...state, en: run(state.en), ar: run(state.ar), reviews: { en: run(state.reviews.en), ar: run(state.reviews.ar) } };
}
