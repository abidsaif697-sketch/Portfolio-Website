// Finds which stored values produced what was clicked in the preview, and which Arabic text needs work.

const SKIP = new Set(['id', 'number', 'accent', 'color', 'formKey', 'formEndpoint', 'formMode', 'avatar', 'type']);
const NOT_TRANSLATED = new Set([...SKIP, 'image', 'screens', 'media', 'email', 'phone', 'behance', 'linkedin', 'facebook', 'youtube', 'behanceUrl', 'year', 'software', 'profilePhoto']);

const normalize = text => String(text).replace(/[*|]/g, '').replace(/\s+/g, '').toLowerCase();

function walk(value, path, visit, skip) {
  if (typeof value === 'string') visit(value, path);
  else if (value && typeof value === 'object') {
    for (const [key, child] of Object.entries(value)) {
      if (!skip.has(key)) walk(child, [...path, Array.isArray(value) ? Number(key) : key], visit, skip);
    }
  }
}

const roots = lang => [[[lang], []], [['reviews', lang], []]].map(([root]) => root);
const read = (state, path) => path.reduce((o, k) => o?.[k], state);

/** Paths whose text equals the clicked text (ignoring case, spacing and highlight stars). */
export function locateText(state, text, lang) {
  const wanted = normalize(text);
  if (wanted.length < 2) return [];
  const found = [];
  for (const root of roots(lang)) {
    walk(read(state, root), root, (value, path) => { if (normalize(value) === wanted) found.push(path); }, SKIP);
  }
  return found;
}

export function locateImage(state, src, lang) {
  const found = [];
  walk(state[lang], [lang], (value, path) => {
    if (value && (src === value || src.endsWith(value))) found.push(path);
  }, new Set());
  return found;
}

/** The same field in the other language. */
export const mirrorPath = (path, lang) => (path[0] === 'reviews' ? ['reviews', lang, ...path.slice(2)] : [lang, ...path.slice(1)]);

export function describePath(state, path) {
  const rest = path[0] === 'reviews' ? ['reviews', ...path.slice(2)] : path.slice(1);
  const [group, index, ...tail] = rest;
  if (typeof index === 'number') {
    const list = path[0] === 'reviews' ? state.reviews[path[1]] : state[path[0]][group];
    const item = list[index];
    return `${group} › ${item?.title || item?.role || item?.name || index + 1} › ${tail.join(' › ')}`;
  }
  return rest.join(' › ');
}

/** Arabic that is empty, or still the same Latin text as the English. */
export function arabicGaps(state) {
  const gaps = [];
  for (const root of roots('en')) {
    walk(read(state, root), root, (value, path) => {
      if (!/\p{L}/u.test(value) || /^(https?:|data:|asset:|\/)/.test(value)) return;
      const arabic = read(state, mirrorPath(path, 'ar'));
      const missing = !String(arabic ?? '').trim();
      if (missing || (arabic === value && /[a-z]/i.test(value))) gaps.push({ path, english: value, arabic: arabic ?? '', missing });
    }, NOT_TRANSLATED);
  }
  return gaps.sort((a, b) => Number(b.missing) - Number(a.missing));
}
