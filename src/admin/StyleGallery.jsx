import { Check } from 'lucide-react';
import { GUIDE_FONTS, STYLE_GUIDES, fontsUrl, onColor } from '../data/styleGuides';
import { DEFAULT_THEME } from '../data/siteModel';

const RADIUS = { rounded: ['99px', '10px'], soft: ['10px', '8px'], square: ['0', '0'] };
const TRACKING = { tight: '-0.04em', wide: '0.05em', normal: '-0.01em' };

const isActive = (theme, guide) => Object.entries(guide.theme).every(([key, value]) => theme[key] === value);

/** A miniature of the visitor's own home screen in the style's default palette. */
function Miniature({ theme, name, role, photo }) {
  const light = theme.mode === 'light';
  const bg = light ? theme.lightBg : theme.bg;
  const text = light ? theme.lightText : theme.text;
  const accent = light ? theme.accentLight : theme.accent;
  const [pill, box] = RADIUS[theme.corners];
  const heading = {
    fontFamily: `'${theme.displayFont}'`, fontWeight: theme.headingWeight,
    textTransform: theme.headingCase === 'upper' ? 'uppercase' : 'none', letterSpacing: TRACKING[theme.headingTracking],
  };
  return (
    <span className="mini" style={{ background: bg, color: text, fontFamily: `'${theme.bodyFont}'` }}>
      <span className="mini-nav"><b style={heading}>{name}</b><i style={{ background: accent, color: onColor(accent), borderRadius: pill }}>Hire me</i></span>
      <span className="mini-body">
        <span className="mini-copy">
          <em style={{ color: accent }}>{role}</em>
          <span style={{ ...heading, fontSize: { big: 22, huge: 26 }[theme.headingSize] }}>Design that <span style={{ color: accent }}>works.</span></span>
          {theme.headingSize === 'normal' && <small>Interfaces and brand experiences.</small>}
          <i style={{ background: accent, color: onColor(accent), borderRadius: pill }}>View my work</i>
        </span>
        <span className="mini-photo" style={{ borderRadius: box }}>{photo && <img src={photo} alt="" />}</span>
      </span>
      <span className="mini-cards">{[0, 1, 2].map(i => <span key={i} style={{ borderRadius: box, background: `color-mix(in srgb, ${text} 9%, ${bg})` }}><i style={{ background: accent }} /></span>)}</span>
    </span>
  );
}

export default function StyleGallery({ state, edit }) {
  const media = state.en.hero.media || {};
  const photo = media.type === 'video' ? '' : media.src;
  const role = state.en.hero.roles?.[0] || state.en.nav.subtitle;

  return (
    <section className="card">
      <link rel="stylesheet" href={fontsUrl(GUIDE_FONTS, '400,500,600,700,800,900')} />
      <h3>Styles</h3>
      <p className="hint">Each changes colours, fonts, corners, spacing and headings. Undo with Ctrl+Z. Visitors can still switch light and dark. Arabic keeps the Cairo font.</p>
      <div className="row"><button className="btn ghost" onClick={() => edit(s => ({ ...s, theme: DEFAULT_THEME }))}>Back to my original</button></div>
      <div className="styles">
        {STYLE_GUIDES.map(guide => {
          const active = isActive(state.theme, guide);
          return (
            <button key={guide.id} className={`style-card${active ? ' on' : ''}`} aria-pressed={active} aria-label={`Apply ${guide.name}`}
              onClick={() => edit(s => ({ ...s, theme: { ...guide.theme } }))}>
              <Miniature theme={guide.theme} name={state.en.nav.name} role={role} photo={photo} />
              <b>{active && <Check size={13} />} {guide.name}</b>
              <small>{guide.about}</small>
            </button>
          );
        })}
      </div>
    </section>
  );
}
