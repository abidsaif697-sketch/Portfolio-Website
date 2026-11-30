// Site checks that need no network. Image weight and loading are checked in the page.
import { findWarnings } from './review.js';
import { formProblem, isHttps } from '../data/delivery.js';
import { contrast } from '../data/styleGuides.js';

const HEX = /^#[0-9a-f]{6}$/i;

export function colorWarnings(theme) {
  const pairs = [
    ['Dark text on background', theme.text, theme.bg, 4.5], ['Light text on background', theme.lightText, theme.lightBg, 4.5],
    ['Accent on dark background', theme.accent, theme.bg || '#080808', 3], ['Accent on light background', theme.accentLight, theme.lightBg || '#f8f5f0', 3],
    ['Dark button label on accent', '#080808', theme.accent, 4.5],
  ];
  return pairs.filter(([, a, b, min]) => HEX.test(a) && HEX.test(b) && contrast(a, b) < min)
    .map(([label, a, b, min]) => `${label}: contrast ${contrast(a, b).toFixed(1)}, needs ${min}`);
}

/** Every issue carries the admin page where it can be fixed. */
export function checkSite(state) {
  const issues = [];
  const add = (area, page, message, weight = 3) => issues.push({ area, page, message, weight });
  const title = state.seo.title || `${state.en.nav.name} | ${state.en.nav.subtitle}`;
  const description = state.seo.description || state.en.hero.bio || '';

  if (title.length < 15 || title.length > 60) add('SEO', 'seo', `Page title is ${title.length} characters; aim for 15–60`);
  if (description.length < 50 || description.length > 160) add('SEO', 'seo', `Description is ${description.length} characters; aim for 50–160`);
  for (const message of colorWarnings(state.theme)) add('Accessibility', 'design', message, 6);
  const problem = formProblem(state.en.contact);
  if (problem) add('Contact form', 'contact', problem, 15);
  for (const key of ['behance', 'linkedin', 'facebook', 'youtube']) {
    const url = state.en.contact[key];
    if (url && !isHttps(url)) add('Links', 'contact', `${key} is not a full https:// address`);
  }
  if (state.en.hero.behanceUrl && !isHttps(state.en.hero.behanceUrl)) add('Links', 'hero', 'Hero Behance link is not a full https:// address');
  for (const message of findWarnings(state)) add('Content', message.startsWith('Arabic text') ? 'text' : 'projects', message, 1);
  return issues;
}

export const score = issues => Math.max(0, 100 - issues.reduce((sum, i) => sum + i.weight, 0));
