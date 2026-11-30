import { useState } from 'react';
import { Trash2 } from 'lucide-react';
import { Field } from './fields';
import { colorWarnings } from './health';
import { CORNERS, FONTS, FONT_NAME, MOTION, SPACING, setIn } from '../data/siteModel';

const COLORS = [
  ['bg', 'Dark background', '#080808'], ['text', 'Dark text', '#f2ede8'], ['lightBg', 'Light background', '#f8f5f0'], ['lightText', 'Light text', '#080808'],
  ['accent', 'Accent (dark)'], ['accentLight', 'Accent (light)'], ['accent2', 'Second accent'], ['accent3', 'Third accent'],
];
const OPTIONS = [['corners', 'Corners', CORNERS], ['spacing', 'Section spacing', SPACING], ['motion', 'Animation', MOTION]];

function FontInput({ id, label, value, onChange }) {
  const [text, setText] = useState(value);
  const [shown, setShown] = useState(value);
  // Follow changes made elsewhere (style cards, undo) without an effect.
  if (shown !== value) { setShown(value); setText(value); }
  const valid = FONT_NAME.test(text);
  const commit = () => { if (valid) onChange(text.trim()); };
  return (
    <div className="field">
      <label htmlFor={id}>{label}<small>any Google Font name, English only</small></label>
      <input id={id} list="font-list" value={text} onChange={e => setText(e.target.value)} onBlur={commit}
        onKeyDown={e => e.key === 'Enter' && commit()} />
      {!valid && <p className="error">Use letters, numbers and spaces only.</p>}
    </div>
  );
}

export default function StyleBuilder({ state, edit }) {
  const [name, setName] = useState('');
  const { theme } = state;
  const saved = state.savedStyles || [];
  const set = (key, value) => edit(s => setIn(s, ['theme', key], value), `theme.${key}`);
  const warnings = colorWarnings(theme);

  const save = () => {
    const label = name.trim();
    if (!label) return;
    edit(s => ({ ...s, savedStyles: [...(s.savedStyles || []).filter(x => x.name !== label), { name: label, theme: { ...s.theme } }] }));
    setName('');
  };

  return (
    <section className="card">
      <h3>Style builder</h3>
      <div className="pair">
        <div>
          {COLORS.map(([key, label, fallback]) => (
            <Field key={key} field={{ label, type: 'color', shared: true }} en={theme[key] || fallback} onChange={(_, v) => set(key, v)} />
          ))}
        </div>
        <div>
          <datalist id="font-list">{FONTS.map(f => <option key={f} value={f} />)}</datalist>
          <FontInput id="displayFont" label="Heading font" value={theme.displayFont} onChange={v => set('displayFont', v)} />
          <FontInput id="bodyFont" label="Body font" value={theme.bodyFont} onChange={v => set('bodyFont', v)} />
          {OPTIONS.map(([key, label, options]) => (
            <div className="field" key={key}>
              <label htmlFor={key}>{label}</label>
              <select id={key} value={theme[key] || options[0]} onChange={e => set(key, e.target.value)}>
                {options.map(o => <option key={o} value={o}>{o}</option>)}
              </select>
            </div>
          ))}
        </div>
      </div>
      {warnings.length
        ? <ul className="warn-list" role="alert">{warnings.map(w => <li key={w}>{w}</li>)}</ul>
        : <p className="ok">Colour contrast looks good.</p>}
      <div className="row">
        <input className="grow" aria-label="Style name" placeholder="Name this style" value={name} onChange={e => setName(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && save()} />
        <button className="btn" disabled={!name.trim()} onClick={save}>Save style</button>
      </div>
      {saved.length > 0 && (
        <ul className="sections">
          {saved.map(style => (
            <li key={style.name}>
              <b>{style.name}</b>
              <button className="btn" onClick={() => edit(s => ({ ...s, theme: { ...style.theme } }))}>Apply</button>
              <button className="icon danger" aria-label={`Delete ${style.name}`}
                onClick={() => edit(s => ({ ...s, savedStyles: s.savedStyles.filter(x => x.name !== style.name) }))}><Trash2 size={14} /></button>
            </li>
          ))}
        </ul>
      )}
    </section>
  );
}
