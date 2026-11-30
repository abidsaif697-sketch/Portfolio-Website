// What would change on publish, and what looks unfinished.
import { getList } from './listOps.js';

const same = (a, b) => JSON.stringify(a) === JSON.stringify(b);
const LISTS = [['projects', 'Projects', 'title'], ['experience', 'Experience', 'role'], ['services', 'Services', 'title'], ['reviews', 'Reviews', 'name']];
const GROUPS = [['nav', 'Profile'], ['hero', 'Hero'], ['contact', 'Contact'], ['text', 'Page text']];

export function summarizeChanges(before, after) {
  const lines = [];
  for (const [group, label] of GROUPS) {
    const keys = new Set();
    for (const lang of ['en', 'ar']) {
      const a = before[lang][group] || {};
      const b = after[lang][group] || {};
      for (const key of Object.keys({ ...a, ...b })) if (!same(a[key], b[key])) keys.add(key);
    }
    if (keys.size) lines.push(`${label}: changed ${[...keys].join(', ')}`);
  }
  for (const [name, label, titleKey] of LISTS) {
    const parts = [];
    for (const lang of ['en', 'ar']) {
      const a = getList(before, name, lang);
      const b = getList(after, name, lang);
      if (same(a, b)) continue;
      // Items are matched by title: ids are renumbered when the order changes.
      const strip = item => ({ ...item, id: undefined, number: undefined });
      const old = new Map(a.map(i => [i[titleKey], strip(i)]));
      const now = new Set(b.map(i => i[titleKey]));
      const added = b.filter(i => !old.has(i[titleKey])).map(i => i[titleKey]);
      const removed = a.filter(i => !now.has(i[titleKey])).map(i => i[titleKey]);
      const edited = b.filter(i => old.has(i[titleKey]) && !same(old.get(i[titleKey]), strip(i))).map(i => i[titleKey]);
      if (added.length) parts.push(`added ${added.join(', ')}`);
      if (removed.length) parts.push(`removed ${removed.join(', ')}`);
      if (edited.length) parts.push(`edited ${edited.join(', ')}`);
      if (!parts.length) parts.push('reordered');
      break;
    }
    if (parts.length) lines.push(`${label}: ${parts.join('; ')}`);
  }
  for (const [key, label] of [['theme', 'Theme'], ['seo', 'SEO'], ['sections', 'Page sections']]) {
    if (!same(before[key], after[key])) lines.push(`${label} changed`);
  }
  return lines;
}

export function findWarnings(state) {
  const warnings = [];
  const empty = v => !String(v ?? '').trim();
  state.en.projects.forEach((project, i) => {
    const arabic = state.ar.projects[i];
    const name = project.title || `Project ${i + 1}`;
    if (project.hidden) return;
    if (empty(project.image)) warnings.push(`${name}: no cover image`);
    for (const key of ['title', 'category', 'desc']) {
      if (empty(project[key])) warnings.push(`${name}: English ${key} is empty`);
      if (empty(arabic?.[key])) warnings.push(`${name}: Arabic ${key} is empty`);
    }
    if (project.title === 'New project') warnings.push(`Project ${i + 1} still has the placeholder title`);
  });
  for (const group of ['nav', 'hero', 'contact', 'text']) {
    for (const [key, value] of Object.entries(state.en[group] || {})) {
      if (typeof value === 'string' && value && empty(state.ar[group]?.[key])) warnings.push(`Arabic ${group} "${key}" is empty`);
    }
  }
  return warnings;
}
