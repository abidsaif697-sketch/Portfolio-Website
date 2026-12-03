import { useRef, useState } from 'react';
import { ArrowLeft, ChevronLeft, ChevronRight, Copy, Eye, EyeOff, ImagePlus, Languages, Plus, Search, Star, Trash2 } from 'lucide-react';
import { Field, GalleryInput, ImageInput } from './fields';
import { LISTS } from './schema';
import { addItem, duplicateItem, moveItem, removeItem, removeMany, setItemField, setMany } from './listOps';
import { fillArabic, missingParts, titleFromFile } from './projectTools';
import { prepareUpload } from './storage';
import { duplicateIndexes, thumbnail } from './dedupe';

const CONFIG = LISTS.projects;
const FIELD = Object.fromEntries(CONFIG.fields.map(f => [f.key, f]));
const TABS = [['details', 'Details'], ['images', 'Images'], ['settings', 'Settings']];
const DETAILS = ['title', 'category', 'industry', 'company', 'year', 'desc', 'tags'];

function useImport(state, edit, onCreated) {
  const [status, setStatus] = useState('');
  const create = async files => {
    const images = files.filter(f => f.type.startsWith('image/'));
    if (!images.length) return;
    const urls = [];
    const failed = [];
    for (const [i, file] of images.entries()) {
      setStatus(`Processing ${i + 1} of ${images.length}…`);
      try { urls.push(await prepareUpload(file)); } catch (e) { failed.push(`${file.name}: ${e.message}`); }
    }
    if (urls.length) {
      const index = state.en.projects.length;
      edit(s => addItem(s, 'projects', { ...CONFIG.blank, title: titleFromFile(images[0].name), image: urls[0], screens: urls, hidden: true }));
      onCreated(index);
    }
    setStatus(failed.length ? `Skipped ${failed.length}: ${failed.slice(0, 3).join(' | ')}` : '');
  };
  return [status, create, status.startsWith('Processing')];
}

function Duplicates({ screens, onRemove }) {
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const run = async () => {
    setBusy(true);
    setMessage('Comparing images…');
    const repeats = new Set(duplicateIndexes(await Promise.all(screens.map(thumbnail))));
    if (repeats.size) onRemove(screens.filter((_, i) => !repeats.has(i)));
    setMessage(repeats.size ? `Removed ${repeats.size} duplicates, kept ${screens.length - repeats.size}. Undo with Ctrl+Z.` : 'No duplicates found.');
    setBusy(false);
  };
  return (
    <div className="row">
      <button className="btn" disabled={busy || screens.length < 2} onClick={run}><Copy size={14} /> Remove duplicate images</button>
      {message && <span className="hint" role="status">{message}</span>}
    </div>
  );
}

function Editor({ state, edit, library, index, open }) {
  const [tab, setTab] = useState('details');
  const en = state.en.projects[index];
  const ar = state.ar.projects[index];
  const total = state.en.projects.length;
  const missing = missingParts(en, ar);
  const categories = [...new Set(state.en.projects.map(p => p.category).filter(Boolean))];
  const change = field => (lang, value) => edit(s => setItemField(s, 'projects', index, lang, field, value), `projects.${index}.${field.key}.${lang}`);
  const row = key => (
    <Field key={`${en.id}-${key}`} field={FIELD[key]} library={library} en={en[key]} ar={ar?.[key]} onChange={change(FIELD[key])} />
  );

  return (
    <section className="card">
      <header className="item-head">
        <button className="btn ghost" onClick={() => open(null)}><ArrowLeft size={14} /> All projects</button>
        <h3>{en.title}</h3>
        <button className="icon" aria-label="Previous project" disabled={index === 0} onClick={() => open(index - 1)}><ChevronLeft size={16} /></button>
        <span className="hint">{index + 1} / {total}</span>
        <button className="icon" aria-label="Next project" disabled={index === total - 1} onClick={() => open(index + 1)}><ChevronRight size={16} /></button>
        <button className="btn" onClick={() => edit(s => setMany(s, 'projects', new Set([index]), { hidden: !en.hidden }))}>
          {en.hidden ? <><EyeOff size={14} /> Hidden</> : <><Eye size={14} /> Visible</>}
        </button>
      </header>
      {missing.length > 0 && <p className="warn-line">Still needed: {missing.join(', ')}</p>}
      <div className="tabs" role="tablist">
        {TABS.map(([key, label]) => (
          <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>
            {label}{key === 'images' ? ` (${en.screens?.length || 0})` : ''}
          </button>
        ))}
      </div>

      {tab === 'details' && (<>
        <div className="row">
          <button className="btn" onClick={() => edit(s => fillArabic(s, index))}><Languages size={14} /> Copy English into empty Arabic fields</button>
        </div>
        <div className="pair-head"><span>English</span><span>العربية</span></div>
        {DETAILS.map(row)}
        {categories.length > 0 && (
          <div className="row"><span className="hint">Reuse a category:</span>
            {categories.slice(0, 12).map(c => <button key={c} className="chip-a" onClick={() => change(FIELD.category)('en', c)}>{c}</button>)}
          </div>
        )}
      </>)}

      {tab === 'images' && (<>
        <p className="hint">Cover image</p>
        <ImageInput key={`cover-${en.id}`} value={en.image} library={library} onChange={v => change(FIELD.image)('en', v)} />
        <p className="hint">Slideshow screens. Drag to reorder, or use the star to make one the cover.</p>
        <Duplicates key={`dup-${en.id}`} screens={en.screens || []} onRemove={v => change(FIELD.screens)('en', v)} />
        <GalleryInput key={`screens-${en.id}`} value={en.screens} library={library} cover={en.image}
          onCover={v => change(FIELD.image)('en', v)} onChange={v => change(FIELD.screens)('en', v)} />
      </>)}

      {tab === 'settings' && (<>
        {['featured', 'hidden', 'accent'].map(row)}
        <div className="row">
          <button className="btn" disabled={index === 0} onClick={() => { edit(s => moveItem(s, 'projects', index, 0)); open(0); }}>Move to first</button>
          <button className="btn" onClick={() => { edit(s => duplicateItem(s, 'projects', index)); open(index + 1); }}><Copy size={14} /> Duplicate</button>
          <button className="btn danger" onClick={() => { edit(s => removeItem(s, 'projects', index)); open(null); }}><Trash2 size={14} /> Delete (Ctrl+Z undoes)</button>
        </div>
      </>)}
    </section>
  );
}

export default function ProjectsPage({ state, edit, library, start = null }) {
  const [current, setCurrent] = useState(start);
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState('');
  const [checked, setChecked] = useState(() => new Set());
  const [dragged, setDragged] = useState(null);
  const [over, setOver] = useState(false);
  const files = useRef(null);
  const [status, create, busy] = useImport(state, edit, setCurrent);
  const items = state.en.projects;
  const open = index => { setCurrent(index); setChecked(new Set()); };

  if (current !== null && items[current]) {
    return <Editor key={items[current].id} state={state} edit={edit} library={library} index={current} open={open} />;
  }

  const needle = query.trim().toLowerCase();
  const shown = items.map((item, i) => ({ item, i, missing: missingParts(item, state.ar.projects[i]) }))
    .filter(({ item, i }) => !needle || [item, state.ar.projects[i]].some(p => [p?.title, p?.category, p?.company, p?.year, p?.desc, ...(p?.tags || [])].join(' ').toLowerCase().includes(needle)))
    .filter(({ item, missing }) => !filter || (filter === ':hidden' ? item.hidden : filter === ':featured' ? item.featured : filter === ':todo' ? missing.length : item.category === filter));
  const categories = [...new Set(items.map(i => i.category).filter(Boolean))].sort();
  const sortable = !needle && !filter;
  // Indexes shift after structural edits, so the selection is cleared each time.
  const bulk = change => { edit(change); setChecked(new Set()); };
  const toggle = i => setChecked(selected => {
    const next = new Set(selected);
    if (!next.delete(i)) next.add(i);
    return next;
  });
  const isFileDrag = e => e.dataTransfer.types.includes('Files');

  return (
    <section className={`card projects${over ? ' over' : ''}`}
      onDragOver={e => { if (isFileDrag(e)) { e.preventDefault(); setOver(true); } }}
      onDragLeave={e => { if (!e.currentTarget.contains(e.relatedTarget)) setOver(false); }}
      onDrop={e => { if (isFileDrag(e)) { e.preventDefault(); setOver(false); if (!busy) create(Array.from(e.dataTransfer.files)); } }}>
      <div className="row">
        <button className="btn primary" onClick={() => { edit(s => addItem(s, 'projects', { ...CONFIG.blank, hidden: true })); open(items.length); }}><Plus size={14} /> New project</button>
        <button className="btn" disabled={busy} onClick={() => files.current.click()}><ImagePlus size={14} /> New from images</button>
        <input ref={files} type="file" hidden multiple accept="image/jpeg,image/png,image/webp"
          onChange={e => { create(Array.from(e.target.files)); e.target.value = ''; }} />
        <span className="search grow"><Search size={14} /><input aria-label="Search projects" placeholder="Search title, company, tag…" value={query} onChange={e => { setQuery(e.target.value); setChecked(new Set()); }} /></span>
      </div>
      <p className="hint" role="status">{status || 'Drop images anywhere here to create a project. New projects stay hidden until you make them visible.'}</p>
      <div className="row filters">
        {[['', `All ${items.length}`], [':featured', 'Featured'], [':hidden', 'Hidden'], [':todo', 'Needs work']].map(([value, label]) => (
          <button key={value || 'all'} className={`btn${filter === value ? ' on' : ''}`} aria-pressed={filter === value} onClick={() => { setFilter(value); setChecked(new Set()); }}>{label}</button>
        ))}
        {categories.length > 0 && (
          <select className="category" aria-label="Filter by category" value={categories.includes(filter) ? filter : ''}
            onChange={e => { setFilter(e.target.value); setChecked(new Set()); }}>
            <option value="">All categories</option>
            {categories.map(c => <option key={c} value={c}>{c}</option>)}
          </select>
        )}
      </div>
      <div className="row bulk">
        <button className="btn ghost" onClick={() => setChecked(new Set(shown.map(s => s.i)))}>Select all shown</button>
        {checked.size > 0 && (<>
          <b>{checked.size} selected</b>
          <button className="btn" onClick={() => bulk(s => setMany(s, 'projects', checked, { hidden: false }))}>Show</button>
          <button className="btn" onClick={() => bulk(s => setMany(s, 'projects', checked, { hidden: true }))}>Hide</button>
          <button className="btn" onClick={() => bulk(s => setMany(s, 'projects', checked, { featured: true }))}>Feature</button>
          <button className="btn" onClick={() => bulk(s => setMany(s, 'projects', checked, { featured: false }))}>Unfeature</button>
          <button className="btn danger" onClick={() => bulk(s => removeMany(s, 'projects', checked))}><Trash2 size={14} /> Delete</button>
          <button className="btn ghost" onClick={() => setChecked(new Set())}>Clear</button>
        </>)}
      </div>

      <ul className="project-grid">
        {shown.map(({ item, i, missing }) => (
          <li key={item.id} className={`${checked.has(i) ? 'on' : ''}${item.hidden ? ' off' : ''}`} draggable={sortable}
            onDragStart={() => setDragged(i)} onDragEnd={() => setDragged(null)}
            onDragOver={e => { if (dragged !== null) e.preventDefault(); }}
            onDrop={e => { if (dragged !== null) { e.preventDefault(); bulk(s => moveItem(s, 'projects', dragged, i)); setDragged(null); } }}>
            <button className="cover" onClick={() => open(i)} aria-label={`Edit ${item.title}`}>
              {item.image ? <img src={item.image} alt="" loading="lazy" draggable={false} /> : <span>No cover</span>}
            </button>
            <input type="checkbox" aria-label={`Select ${item.title}`} checked={checked.has(i)} onChange={() => toggle(i)} />
            <button className="meta" onClick={() => open(i)}>
              <b>{item.title}</b>
              <small>{CONFIG.meta(item) || 'No category'}</small>
              <small className={missing.length ? 'todo' : 'done'}>{missing.length ? `Needs ${missing.join(', ')}` : 'Complete'}</small>
            </button>
            <div className="quick">
              <button className="icon" aria-label={item.hidden ? `Show ${item.title}` : `Hide ${item.title}`} title={item.hidden ? 'Hidden: click to show' : 'Visible: click to hide'}
                onClick={() => bulk(s => setMany(s, 'projects', new Set([i]), { hidden: !item.hidden }))}>{item.hidden ? <EyeOff size={14} /> : <Eye size={14} />}</button>
              <button className="icon" aria-label={`Feature ${item.title}`} aria-pressed={!!item.featured}
                onClick={() => bulk(s => setMany(s, 'projects', new Set([i]), { featured: !item.featured }))}><Star size={14} fill={item.featured ? 'currentColor' : 'none'} /></button>
              <button className="icon" aria-label={`Move ${item.title} earlier`} disabled={!sortable || i === 0} onClick={() => bulk(s => moveItem(s, 'projects', i, i - 1))}><ChevronLeft size={14} /></button>
              <button className="icon" aria-label={`Move ${item.title} later`} disabled={!sortable || i === items.length - 1} onClick={() => bulk(s => moveItem(s, 'projects', i, i + 1))}><ChevronRight size={14} /></button>
              <button className="icon" aria-label={`Duplicate ${item.title}`} onClick={() => bulk(s => duplicateItem(s, 'projects', i))}><Copy size={14} /></button>
              <button className="icon danger" aria-label={`Delete ${item.title}`} title="Delete (Ctrl+Z undoes)" onClick={() => bulk(s => removeItem(s, 'projects', i))}><Trash2 size={14} /></button>
            </div>
          </li>
        ))}
      </ul>
      {!shown.length && <p className="hint">No projects match.</p>}
    </section>
  );
}
