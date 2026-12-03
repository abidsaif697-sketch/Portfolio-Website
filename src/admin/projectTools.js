// Pure helpers for the Projects page.

const TRANSLATABLE = ['title', 'category', 'industry', 'company', 'desc', 'tags'];
const isEmpty = value => (Array.isArray(value) ? !value.length : !String(value ?? '').trim());

/** What a project still needs before it looks finished. */
export function missingParts(en, ar) {
  const missing = [];
  if (!en.image) missing.push('cover image');
  if (isEmpty(en.title) || en.title === 'New project') missing.push('title');
  if (isEmpty(en.category)) missing.push('category');
  if (isEmpty(en.desc)) missing.push('description');
  if (TRANSLATABLE.some(key => !isEmpty(en[key]) && isEmpty(ar?.[key]))) missing.push('Arabic text');
  return missing;
}

/** Fills only the empty Arabic fields with the English values, as a starting point. */
export function fillArabic(state, index) {
  const en = state.en.projects[index];
  const projects = state.ar.projects.map((item, i) => {
    if (i !== index) return item;
    const patch = TRANSLATABLE.filter(key => isEmpty(item[key]) && !isEmpty(en[key])).map(key => [key, structuredClone(en[key])]);
    return { ...item, ...Object.fromEntries(patch) };
  });
  return { ...state, ar: { ...state.ar, projects } };
}

/** "my_new-project 02.png" -> "My New Project" */
export const titleFromFile = name => name.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').replace(/\s*\(?\d+\)?$/, '').trim()
  .replace(/\b\p{Ll}/gu, c => c.toUpperCase()) || 'New project';
