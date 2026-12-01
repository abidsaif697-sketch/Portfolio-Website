import { DEFAULT_CONTENT, DEFAULT_CONTENT_AR } from './defaultContent';
import { REVIEWS_EN, REVIEWS_AR } from './reviews';
import { TEXT_EN, TEXT_AR } from './defaultText';
import { SEO_DEFAULTS } from './seo';
import published from './published.json';
import { fingerprint } from './fingerprint';
import { DEFAULT_THEME, SECTION_IDS, merge, toUrls, normalizeSections } from './siteModel';

export const BASE = import.meta.env.BASE_URL;

const FORM = { formMode: 'mailto', formKey: '', formEndpoint: '' };

export const DEFAULT_STATE = {
  en: { ...DEFAULT_CONTENT, contact: { ...DEFAULT_CONTENT.contact, ...FORM }, text: TEXT_EN },
  ar: { ...DEFAULT_CONTENT_AR, contact: { ...DEFAULT_CONTENT_AR.contact, ...FORM }, text: TEXT_AR },
  savedStyles: [],
  reviews: { en: REVIEWS_EN, ar: REVIEWS_AR },
  theme: DEFAULT_THEME,
  seo: SEO_DEFAULTS,
  sections: SECTION_IDS.map(id => ({ id, visible: true })),
};

export function hydrate(saved) {
  const state = merge(DEFAULT_STATE, toUrls(saved, BASE));
  return { ...state, sections: normalizeSections(state.sections) };
}

export const PUBLISHED_STATE = hydrate(published);

// The version of the published content this page knows about.
let known = fingerprint(published);
export const publishedPrint = () => known;
export const markPublished = raw => { known = fingerprint(raw); };
