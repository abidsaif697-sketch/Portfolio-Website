import { useState } from 'react';
import { Check, X } from 'lucide-react';
import { ImageInput } from './fields';
import { LIMITS, SEO_DEFAULTS, resolveSeo, seoChecks, seoScore } from '../data/seo';
import { setIn } from '../data/siteModel';

const TABS = [['search', 'Search result'], ['social', 'Link preview'], ['advanced', 'Advanced']];

function Counted({ id, label, value, placeholder, limits, rows, dir, onChange }) {
  const length = (value || placeholder).length;
  const good = length >= limits[0] && length <= limits[1];
  const Tag = rows ? 'textarea' : 'input';
  return (
    <div className="field">
      <label htmlFor={id}>{label}<small className={good ? 'ok' : 'warn-line'}>{length} / {limits[1]}</small></label>
      <Tag id={id} dir={dir} rows={rows} value={value} placeholder={placeholder} onChange={e => onChange(e.target.value)} />
      <progress className={good ? 'good' : ''} max={limits[1]} value={Math.min(length, limits[1])} aria-label={`${label} length`} />
    </div>
  );
}

export default function SeoPage({ state, edit, library }) {
  const [tab, setTab] = useState('search');
  const [lang, setLang] = useState('en');
  const [mobile, setMobile] = useState(false);
  const [keyword, setKeyword] = useState('');
  const seo = { ...SEO_DEFAULTS, ...state.seo };
  const set = (key, value) => edit(s => setIn(s, ['seo', key], value), `seo.${key}`);
  const shown = resolveSeo(state, lang);
  const checks = seoChecks(state);
  const score = seoScore(checks);
  const ar = lang === 'ar';
  const titleKey = ar ? 'titleAr' : 'title';
  const descriptionKey = ar ? 'descriptionAr' : 'description';
  const host = shown.siteUrl.replace(/^https:\/\//, '').replace(/\/$/, '');
  const clip = (text, max) => (text.length > max ? `${text.slice(0, max)}…` : text);
  const preview = seo.image.startsWith('data:') ? seo.image : seo.image || state.en.hero.media?.src;

  const addKeyword = () => {
    const word = keyword.trim();
    if (word && !seo.keywords.includes(word)) set('keywords', [...seo.keywords, word]);
    setKeyword('');
  };

  return (
    <>
      <section className="card">
        <div className="score">
          <div className="ring" style={{ '--score': score }} role="img" aria-label={`SEO score ${score} out of 100`}><b>{score}</b></div>
          <ul>
            {checks.map(check => (
              <li key={check.label} className={check.ok ? 'pass' : 'fail'}>
                {check.ok ? <Check size={13} /> : <X size={13} />}<span>{check.label}</span>
                {!check.ok && check.suggest && <button className="btn ghost" onClick={() => set(check.suggest.key, check.suggest.value)}>Use suggestion</button>}
              </li>
            ))}
          </ul>
        </div>
      </section>

      <section className="card">
        <div className="tabs" role="tablist">
          {TABS.map(([key, label]) => <button key={key} role="tab" aria-selected={tab === key} className={tab === key ? 'on' : ''} onClick={() => setTab(key)}>{label}</button>)}
        </div>

        {tab === 'search' && (<>
          <div className="row">
            {[['en', 'English'], ['ar', 'العربية']].map(([key, label]) => <button key={key} className={`btn${lang === key ? ' on' : ''}`} onClick={() => setLang(key)}>{label}</button>)}
            <button className="btn ghost" onClick={() => setMobile(!mobile)}>{mobile ? 'Phone view' : 'Desktop view'}</button>
          </div>
          <Counted id="seo-title" label="Page title" dir={ar ? 'rtl' : 'ltr'} limits={LIMITS.title} value={seo[titleKey]} placeholder={shown.title} onChange={v => set(titleKey, v)} />
          <Counted id="seo-desc" label="Description" rows={3} dir={ar ? 'rtl' : 'ltr'} limits={LIMITS.description} value={seo[descriptionKey]} placeholder={shown.description} onChange={v => set(descriptionKey, v)} />
          <p className="hint">How it can look in Google (search engines may rewrite it):</p>
          <div className={`serp${mobile ? ' mobile' : ''}`} dir={ar ? 'rtl' : 'ltr'}>
            <small dir="ltr">{host}</small>
            <b>{clip(shown.title, mobile ? 55 : 60)}</b>
            <p>{clip(shown.description, mobile ? 120 : 160)}</p>
          </div>
        </>)}

        {tab === 'social' && (<>
          <p className="hint">The picture and text shown when you share your link. A wide 1200 × 630 image works best. WhatsApp and LinkedIn keep old previews for a while.</p>
          <ImageInput value={seo.image} library={library} label="Choose share image" onChange={v => set('image', v)} />
          <div className="share">
            {preview ? <img src={preview} alt="Share preview" /> : <div className="no-image">No image</div>}
            <div><small>{host}</small><b>{resolveSeo(state).title}</b><p>{clip(resolveSeo(state).description, 110)}</p></div>
          </div>
        </>)}

        {tab === 'advanced' && (<>
          <div className="field">
            <label htmlFor="seo-keyword">Keywords<small>Google ignores the keywords tag; use these to guide your wording</small></label>
            <div className="chips">
              {seo.keywords.map(k => <span key={k} className="chip-a">{k}<button aria-label={`Remove ${k}`} onClick={() => set('keywords', seo.keywords.filter(x => x !== k))}><X size={11} /></button></span>)}
            </div>
            <input id="seo-keyword" value={keyword} placeholder="Type and press Enter" onChange={e => setKeyword(e.target.value)} onBlur={addKeyword}
              onKeyDown={e => { if (e.key === 'Enter') { e.preventDefault(); addKeyword(); } }} />
          </div>
          <div className="field"><label htmlFor="seo-url">Website address</label>
            <input id="seo-url" type="url" value={seo.siteUrl} onChange={e => set('siteUrl', e.target.value)} /></div>
          <label className="row"><input type="checkbox" checked={seo.hideFromSearch} onChange={e => set('hideFromSearch', e.target.checked)} /> Hide my site from search engines</label>
          <p className="hint">Structured data sent to search engines (built from your profile):</p>
          <pre className="json">{JSON.stringify(resolveSeo(state).jsonLd, (key, v) => (typeof v === 'string' && v.startsWith('data:') ? '(uploaded image)' : v), 2)}</pre>
        </>)}
      </section>
    </>
  );
}
