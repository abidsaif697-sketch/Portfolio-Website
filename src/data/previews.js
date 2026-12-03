import table from './previews.json';

/** Small copies made for the Work list. A cover changed since then falls back to the full image. */
export function previewFor(project, base) {
  const entry = table[String(project.image || '').split('/').pop()];
  if (!entry) return { cover: project.image, pages: [] };
  return { cover: base + entry.cover, pages: entry.pages.map(path => base + path) };
}
