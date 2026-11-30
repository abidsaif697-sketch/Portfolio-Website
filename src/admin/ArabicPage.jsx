import { useState } from 'react';
import { arabicGaps, describePath, mirrorPath } from './locate';
import { setIn } from '../data/siteModel';

export default function ArabicPage({ state, edit }) {
  // The list is fixed when the page opens, so a row does not vanish while being typed into.
  const [rows] = useState(() => arabicGaps(state));
  const remaining = arabicGaps(state).length;
  const read = path => path.reduce((o, k) => o?.[k], state);
  const write = (path, value) => edit(s => setIn(s, path, value), `ar.${path.join('.')}`);

  return (
    <section className="card">
      <h3>Arabic helper: {remaining} to check</h3>
      <p className="hint">Shows Arabic that is empty or still identical to the English. Some are fine to leave, such as brand names. Nothing is translated automatically.</p>
      <ul className="gaps">
        {rows.slice(0, 80).map(row => {
          const target = mirrorPath(row.path, 'ar');
          return (
            <li key={row.path.join('.')}>
              <small className="hint">{describePath(state, row.path)}{row.missing ? ' · empty' : ' · same as English'}</small>
              <p>{row.english}</p>
              <div className="row">
                <textarea className="grow" dir="rtl" rows={2} aria-label={`Arabic for ${describePath(state, row.path)}`}
                  value={read(target) ?? ''} onChange={e => write(target, e.target.value)} />
                <button className="btn ghost" onClick={() => write(target, row.english)}>Use English</button>
              </div>
            </li>
          );
        })}
      </ul>
      {rows.length > 80 && <p className="hint">Showing 80 of {rows.length}. Reopen the page to see more.</p>}
      {!rows.length && <p className="ok">All Arabic text is filled in.</p>}
    </section>
  );
}
