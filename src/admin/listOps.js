// List edits apply to both languages at the same index, so EN and AR stay paired.
import { move } from '../data/siteModel.js';

const listPath = (name, lang) => (name === 'reviews' ? ['reviews', lang] : [lang, name]);
export const getList = (state, name, lang) => (name === 'reviews' ? state.reviews[lang] : state[lang][name]);

function renumber(name, list) {
  if (name === 'services') return list.map((item, i) => ({ ...item, number: String(i + 1).padStart(2, '0') }));
  if (name === 'projects') return list.map((item, i) => ({ ...item, id: String(i + 1).padStart(2, '0') }));
  return list;
}

function freshId(name, list) {
  if (name === 'reviews') return Math.max(0, ...list.map(r => Number(r.id) || 0)) + 1;
  return `${name}-${Date.now().toString(36)}-${list.length}`;
}

function onBoth(state, name, change) {
  return ['en', 'ar'].reduce((next, lang) => {
    const [a, b] = listPath(name, lang);
    return { ...next, [a]: { ...next[a], [b]: renumber(name, change(getList(next, name, lang))) } };
  }, state);
}

export function addItem(state, name, item) {
  const id = freshId(name, getList(state, name, 'en'));
  return onBoth(state, name, list => [...list, { ...structuredClone(item), id }]);
}

export function duplicateItem(state, name, index) {
  const id = freshId(name, getList(state, name, 'en'));
  return onBoth(state, name, list => (list[index]
    ? [...list.slice(0, index + 1), { ...structuredClone(list[index]), id }, ...list.slice(index + 1)]
    : list));
}

export const removeItem = (state, name, index) => onBoth(state, name, list => list.filter((_, i) => i !== index));
export const moveItem = (state, name, from, to) => onBoth(state, name, list => move(list, from, to));

export function setItemField(state, name, index, lang, field, value) {
  const langs = field.shared ? ['en', 'ar'] : [lang];
  return langs.reduce((next, l) => {
    const [a, b] = listPath(name, l);
    const list = getList(next, name, l).map((item, i) => (i === index ? { ...item, [field.key]: value } : item));
    return { ...next, [a]: { ...next[a], [b]: list } };
  }, state);
}

export const removeMany = (state, name, indexes) => onBoth(state, name, list => list.filter((_, i) => !indexes.has(i)));
export const setMany = (state, name, indexes, patch) => onBoth(state, name, list => list.map((item, i) => (indexes.has(i) ? { ...item, ...patch } : item)));
