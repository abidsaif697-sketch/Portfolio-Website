import { useState } from 'react';
import { Check } from 'lucide-react';
import { STYLE_GUIDES, fontsUrl } from '../data/styleGuides';
import { DEFAULT_THEME } from '../data/siteModel';

const GROUPS = ['All', ...new Set(STYLE_GUIDES.map(g => g.group))];
const SAMPLE_FONTS = [...new Set(STYLE_GUIDES.map(g => g.theme.displayFont))];

const isActive = (theme, guide) => Object.entries(guide.theme).every(([key, value]) => theme[key] === value);

export default function StyleGallery({ state, edit }) {
  const [group, setGroup] = useState('All');
  const [query, setQuery] = useState('');
  const needle = query.trim().toLowerCase();
  const shown = STYLE_GUIDES.filter(g => (group === 'All' || g.group === group)
    && `${g.name} ${g.theme.displayFont} ${g.theme.bodyFont}`.toLowerCase().includes(needle));

  return (
    <section className="card">
      <link rel="stylesheet" href={fontsUrl(SAMPLE_FONTS, '400,700')} />
      <h3>Style guides ({STYLE_GUIDES.length})</h3>
      <p className="hint">Click one to apply its colours and fonts to your draft. Undo with Ctrl+Z. Arabic keeps the Cairo font.</p>
      <div className="row">
        <input className="grow" aria-label="Search style guides" placeholder="Search by name or font" value={query} onChange={e => setQuery(e.target.value)} />
        <button className="btn ghost" onClick={() => edit(s => ({ ...s, theme: DEFAULT_THEME }))}>Original style</button>
      </div>
      <div className="row filters">
        {GROUPS.map(name => <button key={name} className={`btn${group === name ? ' on' : ''}`} aria-pressed={group === name} onClick={() => setGroup(name)}>{name}</button>)}
      </div>
      <div className="styles">
        {shown.map(guide => {
          const { theme } = guide;
          const active = isActive(state.theme, guide);
          return (
            <button key={guide.id} className={`style-card${active ? ' on' : ''}`} aria-pressed={active}
              onClick={() => edit(s => ({ ...s, theme: { ...theme } }))}>
              <span className="sample" style={{ background: theme.bg, color: theme.text }}>
                <span style={{ fontFamily: `'${theme.displayFont}'`, fontSize: 24 }}>Aa</span>
                <span className="dots">{[theme.accent, theme.accent2, theme.accent3, theme.lightBg].map((c, i) => <i key={i} style={{ background: c }} />)}</span>
              </span>
              <b>{active && <Check size={12} />} {guide.name}</b>
              <small>{theme.displayFont} + {theme.bodyFont}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}
