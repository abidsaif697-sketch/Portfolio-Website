// Where each image or video is used, and replacing or removing it everywhere.
const MEDIA = /^data:(image|video)\/|\.(jpe?g|png|webp|gif|svg|mp4|webm)$/i;
export const isVideo = src => /^data:video|\.(mp4|webm)$/i.test(src || '');

function walk(value, path, visit) {
  if (typeof value === 'string') { if (MEDIA.test(value)) visit(value, path); return; }
  if (value && typeof value === 'object') for (const [k, v] of Object.entries(value)) walk(v, [...path, k], visit);
}

function describe(state, path) {
  const [lang, group, index, key] = path;
  if (group === 'projects') return `${state[lang].projects[index].title} · ${key === 'image' ? 'cover' : 'slideshow'}`;
  if (group === 'hero') return 'Hero background';
  return path.join('.');
}

/** Map of source -> readable places. Arabic copies of the same place count once. */
export function mediaUsage(state) {
  const found = new Map();
  const add = (src, label) => {
    if (!found.has(src)) found.set(src, new Set());
    found.get(src).add(label);
  };
  walk(state.en, ['en'], (src, path) => add(src, describe(state, path)));
  walk(state.ar, ['ar'], (src, path) => { if (!found.has(src)) add(src, `${describe(state, path)} (Arabic)`); });
  return new Map([...found].map(([src, places]) => [src, [...places]]));
}

/** Swaps the given sources. An empty replacement removes list entries and blanks single fields. */
export function replaceMedia(value, changes) {
  if (typeof value === 'string') return changes.has(value) ? changes.get(value) : value;
  if (Array.isArray(value)) return value.map(v => replaceMedia(v, changes)).filter((v, i) => v !== '' || value[i] === '');
  if (value && typeof value === 'object') return Object.fromEntries(Object.entries(value).map(([k, v]) => [k, replaceMedia(v, changes)]));
  return value;
}

/** Largest crop of the given aspect ratio; x and y (0–100) choose where it sits. */
export function cropRect(width, height, aspect, x = 50, y = 50) {
  if (!aspect) return { sx: 0, sy: 0, sw: width, sh: height };
  const sw = Math.min(width, height * aspect);
  const sh = sw / aspect;
  return { sx: (width - sw) * (x / 100), sy: (height - sh) * (y / 100), sw, sh };
}
