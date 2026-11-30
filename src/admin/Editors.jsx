import { Fragment, useState } from 'react';
import { ArrowDown, ArrowLeft, ArrowUp, ChevronLeft, ChevronRight, Copy, Eye, EyeOff, GripVertical, Plus, Search, Trash2 } from 'lucide-react';
import { Field, ImageInput, Slider } from './fields';
import { FORMS, LISTS } from './schema';
import { addItem, duplicateItem, getList, moveItem, removeItem, removeMany, setItemField } from './listOps';
import { move, setIn } from '../data/siteModel';

export function FormEditor({ name, state, edit }) {
  const form = FORMS[name];
  return (
    <section className="card">
      <div className="pair-head"><span>English</span><span>العربية</span></div>
      {name === 'text' && <p className="hint">In headings and paragraphs, a new line breaks the line and *stars* highlight words.</p>}
      {form.fields.map(field => (
        <Fragment key={field.key}>
          {field.heading && <h3 className="group">{field.heading}</h3>}
          <Field field={field} en={state.en[form.group][field.key]} ar={state.ar[form.group][field.key]}
            onChange={(lang, value) => edit(
              s => (field.shared ? ['en', 'ar'] : [lang]).reduce((n, l) => setIn(n, [l, form.group, field.key], value), s),
              `${name}.${field.key}.${lang}`,
            )} />
        </Fragment>
      ))}
    </section>
  );
}

const HERO_SLIDERS = [
  ['brightness', 'Brightness', 20, 180, 1, '%'], ['contrast', 'Contrast', 50, 200, 1, '%'], ['overlayStrength', 'Dark overlay', 0, 90, 1, '%'],
  ['blur', 'Blur', 0, 20, 1, 'px'], ['scale', 'Zoom', 1, 2.5, 0.05, '×'], ['posX', 'Focus left ↔ right', 0, 100, 1, '%'], ['posY', 'Focus top ↕ bottom', 0, 100, 1, '%'],
];
// Matches the fallbacks in components/Hero.jsx.
const HERO_DEFAULTS = { scale: 1, posX: 50, posY: 50, brightness: 125, contrast: 100, blur: 0, overlayStrength: 28 };

export function HeroMediaEditor({ state, edit, library }) {
  const media = { ...HERO_DEFAULTS, ...state.en.hero.media };
  const set = (patch, key) => edit(s => ['en', 'ar'].reduce(
    (n, l) => setIn(n, [l, 'hero', 'media'], { ...HERO_DEFAULTS, ...s.en.hero.media, ...patch }), s), key);
  return (
    <section className="card">
      <h3>Background</h3>
      <div className="pair">
        <div>
          <p className="hint">Image or video</p>
          <ImageInput value={media.src} library={library} label="Upload media" accept="image/jpeg,image/png,image/webp,video/mp4,video/webm"
            onChange={src => set({ src, type: /^data:video|\.(mp4|webm)$/i.test(src) ? 'video' : 'image' })} />
        </div>
        <div>
          <p className="hint">Optional image for light theme</p>
          <ImageInput value={media.lightSrc || ''} library={library} onChange={lightSrc => set({ lightSrc })} />
        </div>
      </div>
      {HERO_SLIDERS.map(([key, label, min, max, step, unit]) => (
        <Slider key={key} label={label} min={min} max={max} step={step} unit={unit} value={media[key]} onChange={v => set({ [key]: v }, `media.${key}`)} />
      ))}
      <button className="btn ghost" onClick={() => set(HERO_DEFAULTS)}>Reset adjustments</button>
    </section>
  );
}

export function ListEditor({ name, state, edit, library, start = null }) {
  const config = LISTS[name];
  const items = getList(state, name, 'en');
  const arItems = getList(state, name, 'ar');
  const [current, setCurrent] = useState(start);
  const [query, setQuery] = useState('');
  const [checked, setChecked] = useState(() => new Set());
  const [dragged, setDragged] = useState(null);
  const needle = query.trim().toLowerCase();
  const visible = items.map((item, i) => ({ item, i }))
    .filter(({ item, i }) => !needle || JSON.stringify([item, arItems[i]]).toLowerCase().includes(needle));

  const toggle = i => setChecked(selected => {
    const next = new Set(selected);
    if (!next.delete(i)) next.add(i);
    return next;
  });
  // Indexes shift after any structural change, so the selection is cleared.
  const bulk = change => { edit(change); setChecked(new Set()); };
  const open = i => { setCurrent(i); setChecked(new Set()); };
  const reorder = (from, to) => {
    if (to >= 0 && to < items.length) bulk(s => moveItem(s, name, from, to));
  };
  const add = () => { bulk(s => addItem(s, name, config.blank)); setQuery(''); setCurrent(items.length); };

  if (current !== null && items[current]) {
    const item = items[current];
    return (
      <section className="card">
        <header className="item-head">
          <button className="btn ghost" onClick={() => open(null)}><ArrowLeft size={14} /> All {config.title.toLowerCase()}</button>
          <h3>{config.label(item)}</h3>
          <button className="icon" aria-label="Previous" disabled={current === 0} onClick={() => open(current - 1)}><ChevronLeft size={16} /></button>
          <span className="hint">{current + 1} / {items.length}</span>
          <button className="icon" aria-label="Next" disabled={current === items.length - 1} onClick={() => open(current + 1)}><ChevronRight size={16} /></button>
          <button className="icon" aria-label="Duplicate" onClick={() => { bulk(s => duplicateItem(s, name, current)); setCurrent(current + 1); }}><Copy size={15} /></button>
          <button className="icon danger" aria-label="Delete" title="Delete (undo with Ctrl+Z)" onClick={() => { bulk(s => removeItem(s, name, current)); setCurrent(null); }}><Trash2 size={15} /></button>
        </header>
        <div className="pair-head"><span>English</span><span>العربية</span></div>
        {config.fields.map(field => (
          <Field key={`${current}-${item.id}-${field.key}`} field={field} library={library}
            en={item[field.key]} ar={arItems[current]?.[field.key]}
            onChange={(lang, value) => edit(s => setItemField(s, name, current, lang, field, value), `${name}.${current}.${field.key}.${lang}`)} />
        ))}
      </section>
    );
  }

  return (
    <section className="card">
      <div className="row">
        <button className="btn primary" onClick={add}><Plus size={14} /> Add {config.one}</button>
        <span className="search grow"><Search size={14} /><input aria-label={`Search ${config.title}`} placeholder="Search" value={query}
          onChange={e => { setQuery(e.target.value); setChecked(new Set()); }} /></span>
      </div>
      <div className="row bulk">
        <button className="btn ghost" onClick={() => setChecked(new Set(visible.map(v => v.i)))}>Select all</button>
        {checked.size > 0 && (<>
          <button className="btn danger" onClick={() => bulk(s => removeMany(s, name, checked))}><Trash2 size={14} /> Delete {checked.size}</button>
          <button className="btn ghost" onClick={() => setChecked(new Set())}>Clear</button>
        </>)}
      </div>
      <ul className="rows">
        {visible.map(({ item, i }) => (
          <li key={item.id ?? i} className={checked.has(i) ? 'on' : ''} draggable={!needle}
            onDragStart={() => setDragged(i)} onDragOver={e => e.preventDefault()} onDragEnd={() => setDragged(null)}
            onDrop={e => { e.preventDefault(); if (dragged !== null) reorder(dragged, i); setDragged(null); }}>
            <input type="checkbox" aria-label={`Select ${config.label(item)}`} checked={checked.has(i)} onChange={() => toggle(i)} />
            <GripVertical size={14} className="grip" />
            <button className="pick" onClick={() => open(i)}><b>{config.label(item)}</b><span>{config.meta(item)}</span></button>
            <button className="icon" aria-label="Move up" disabled={!!needle || i === 0} onClick={() => reorder(i, i - 1)}><ArrowUp size={14} /></button>
            <button className="icon" aria-label="Move down" disabled={!!needle || i === items.length - 1} onClick={() => reorder(i, i + 1)}><ArrowDown size={14} /></button>
            <button className="btn" onClick={() => open(i)}>Edit</button>
          </li>
        ))}
      </ul>
      {!visible.length && <p className="hint">Nothing matches.</p>}
    </section>
  );
}

const SECTION_NAMES = { work: 'Selected work', experience: 'Experience', about: 'About', services: 'Services', testimonials: 'Reviews', contact: 'Contact' };
export function DesignEditor({ state, edit }) {
  return (
    <section className="card">
      <h3>Page sections</h3>
      <p className="hint">The hero stays first. Hide or reorder everything below it.</p>
      <ul className="sections">
        {state.sections.map((section, i) => (
          <li key={section.id} className={section.visible ? '' : 'off'}>
            <b>{SECTION_NAMES[section.id]}</b>
            <button className="icon" aria-label="Move up" disabled={i === 0} onClick={() => edit(s => ({ ...s, sections: move(s.sections, i, i - 1) }))}><ArrowUp size={15} /></button>
            <button className="icon" aria-label="Move down" disabled={i === state.sections.length - 1} onClick={() => edit(s => ({ ...s, sections: move(s.sections, i, i + 1) }))}><ArrowDown size={15} /></button>
            <button className="icon" aria-label={section.visible ? 'Hide section' : 'Show section'}
              onClick={() => edit(s => setIn(s, ['sections', i, 'visible'], !section.visible))}>{section.visible ? <Eye size={15} /> : <EyeOff size={15} />}</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function SeoEditor({ state, edit }) {
  const title = state.seo.title || `${state.en.nav.name} | ${state.en.nav.subtitle}`;
  const description = state.seo.description || state.en.hero.bio;
  const set = (key, value) => edit(s => setIn(s, ['seo', key], value), `seo.${key}`);
  return (
    <section className="card">
      <h3>Search and browser tab</h3>
      <p className="hint">Applies to the English page. Leave blank to use your name and bio.</p>
      <div className="field"><label htmlFor="seo-title">Page title<small>{title.length}/60</small></label>
        <input id="seo-title" value={state.seo.title} placeholder={title} onChange={e => set('title', e.target.value)} /></div>
      <div className="field"><label htmlFor="seo-desc">Description<small>{description.length}/160</small></label>
        <textarea id="seo-desc" rows={3} value={state.seo.description} placeholder={description} onChange={e => set('description', e.target.value)} /></div>
      <div className="serp"><b>{title}</b><p>{description.slice(0, 160)}{description.length > 160 ? '…' : ''}</p></div>
    </section>
  );
}
