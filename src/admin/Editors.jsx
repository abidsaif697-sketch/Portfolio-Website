import { Fragment, useRef, useState } from 'react';
import { ArrowDown, ArrowUp, Copy, Eye, EyeOff, GripVertical, ImagePlus, Plus, Search, Trash2 } from 'lucide-react';
import { Field, ImageInput, Slider } from './fields';
import { FORMS, LISTS } from './schema';
import { addItem, duplicateItem, getList, moveItem, removeItem, removeMany, setItemField, setMany } from './listOps';
import { prepareUpload } from './storage';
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

export function ListEditor({ name, state, edit, library, start = 0 }) {
  const config = LISTS[name];
  const items = getList(state, name, 'en');
  const arItems = getList(state, name, 'ar');
  const [selected, setSelected] = useState(start);
  const [query, setQuery] = useState('');
  const [dragged, setDragged] = useState(null);
  const [filter, setFilter] = useState('');
  const [checked, setChecked] = useState(() => new Set());
  const [importing, setImporting] = useState('');
  const files = useRef(null);
  const isProjects = name === 'projects';
  const index = Math.max(0, Math.min(selected, items.length - 1));
  const needle = query.trim().toLowerCase();
  const searchable = (key, v) => (['image', 'screens'].includes(key) ? undefined : v);
  const visible = items.map((item, i) => ({ item, i }))
    .filter(({ item, i }) => !needle || JSON.stringify([item, arItems[i]], searchable).toLowerCase().includes(needle))
    .filter(({ item }) => !filter || (filter === ':hidden' ? item.hidden : filter === ':featured' ? item.featured : item.category === filter));
  const categories = isProjects ? [...new Set(items.map(i => i.category).filter(Boolean))].sort() : [];

  const toggleCheck = i => setChecked(current => {
    const next = new Set(current);
    if (!next.delete(i)) next.add(i);
    return next;
  });
  // Indexes shift after any structural change, so the selection is cleared.
  const bulk = change => { edit(change); setChecked(new Set()); };

  const createFromImages = async chosen => {
    if (!chosen.length) return;
    const urls = [];
    const failed = [];
    for (const [i, file] of chosen.entries()) {
      setImporting(`Processing ${i + 1} of ${chosen.length}…`);
      try { urls.push(await prepareUpload(file)); } catch (e) { failed.push(`${file.name}: ${e.message}`); }
    }
    if (urls.length) {
      // Added hidden so a half-finished project cannot be published by accident.
      edit(s => addItem(s, name, { ...config.blank, image: urls[0], screens: urls, hidden: true }));
      setQuery('');
      setFilter('');
      setSelected(items.length);
    }
    setImporting(failed.length ? `Skipped ${failed.length}: ${failed.slice(0, 3).join(' | ')}` : '');
  };
  const reorder = (from, to) => {
    if (to < 0 || to >= items.length) return;
    bulk(s => moveItem(s, name, from, to));
    setSelected(to);
  };

  return (
    <div className="split">
      <aside className="card list">
        <div className="search"><Search size={14} /><input aria-label={`Search ${config.title}`} placeholder="Search" value={query} onChange={e => setQuery(e.target.value)} /></div>
        {isProjects && (
          <select aria-label="Filter projects" value={filter} onChange={e => { setFilter(e.target.value); setChecked(new Set()); }}>
            <option value="">All projects ({items.length})</option>
            <option value=":featured">Featured</option>
            <option value=":hidden">Hidden</option>
            {categories.map(c => <option key={c}>{c}</option>)}
          </select>
        )}
        <div className="row">
          <button className="btn ghost" onClick={() => setChecked(new Set(visible.map(v => v.i)))}>Select all</button>
          {checked.size > 0 && (<>
            {isProjects && (<>
              <button className="btn" onClick={() => bulk(s => setMany(s, name, checked, { hidden: true }))}>Hide</button>
              <button className="btn" onClick={() => bulk(s => setMany(s, name, checked, { hidden: false }))}>Show</button>
              <button className="btn" onClick={() => bulk(s => setMany(s, name, checked, { featured: true }))}>Feature</button>
              <button className="btn" onClick={() => bulk(s => setMany(s, name, checked, { featured: false }))}>Unfeature</button>
            </>)}
            <button className="icon danger" aria-label={`Delete ${checked.size} selected`} onClick={() => bulk(s => removeMany(s, name, checked))}><Trash2 size={15} /></button>
            <button className="btn ghost" onClick={() => setChecked(new Set())}>Clear ({checked.size})</button>
          </>)}
        </div>
        <ul>
          {visible.map(({ item, i }) => (
            <li key={item.id ?? i} className={i === index ? 'on' : ''} draggable={!needle && !filter}
              onDragStart={() => setDragged(i)} onDragOver={e => e.preventDefault()} onDragEnd={() => setDragged(null)}
              onDrop={e => { e.preventDefault(); if (dragged !== null) reorder(dragged, i); setDragged(null); }}>
              <input type="checkbox" aria-label={`Select ${config.label(item)}`} checked={checked.has(i)} onChange={() => toggleCheck(i)} />
              <GripVertical size={14} className="grip" />
              {config.thumb && (config.thumb(item) ? <img src={config.thumb(item)} alt="" loading="lazy" /> : <span className="no-thumb" />)}
              <button className="pick" onClick={() => setSelected(i)}><b>{config.label(item)}</b><span>{item.hidden ? 'Hidden · ' : ''}{item.featured ? '★ ' : ''}{config.meta(item)}</span></button>
            </li>
          ))}
        </ul>
        <button className="btn primary" onClick={() => { bulk(s => addItem(s, name, config.blank)); setQuery(''); setFilter(''); setSelected(items.length); }}>
          <Plus size={14} /> Add {config.one}
        </button>
        {isProjects && (<>
          <button className="btn" disabled={importing.startsWith('Processing')} onClick={() => files.current.click()}><ImagePlus size={14} /> New from images</button>
          <input ref={files} type="file" hidden multiple accept="image/jpeg,image/png,image/webp"
            onChange={e => { createFromImages(Array.from(e.target.files)); e.target.value = ''; }} />
          {importing && <p className="hint" role="status">{importing}</p>}
        </>)}
      </aside>

      {items[index] ? (
        <section className="card">
          <header className="item-head">
            <h3>{config.label(items[index])}</h3>
            <button className="icon" aria-label="Move up" disabled={index === 0} onClick={() => reorder(index, index - 1)}><ArrowUp size={15} /></button>
            <button className="icon" aria-label="Move down" disabled={index === items.length - 1} onClick={() => reorder(index, index + 1)}><ArrowDown size={15} /></button>
            <button className="icon" aria-label="Duplicate" onClick={() => { bulk(s => duplicateItem(s, name, index)); setSelected(index + 1); }}><Copy size={15} /></button>
            <button className="icon danger" aria-label="Delete" title="Delete (undo with Ctrl+Z)" onClick={() => bulk(s => removeItem(s, name, index))}><Trash2 size={15} /></button>
          </header>
          <div className="pair-head"><span>English</span><span>العربية</span></div>
          {config.fields.map(field => (
            <Field key={`${index}-${items[index].id}-${field.key}`} field={field} library={library}
              en={items[index][field.key]} ar={arItems[index]?.[field.key]}
              onChange={(lang, value) => edit(s => setItemField(s, name, index, lang, field, value), `${name}.${index}.${field.key}.${lang}`)} />
          ))}
        </section>
      ) : <section className="card">Nothing here yet.</section>}
    </div>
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
