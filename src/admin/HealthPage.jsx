import { useEffect, useState } from 'react';
import { checkSite, score } from './health';
import { isVideo, mediaUsage } from './media';

const HEAVY_KB = 500;

/** Loads every file once to find broken and oversized ones. */
function useFileIssues(state) {
  const [result, setResult] = useState(null);
  useEffect(() => {
    let live = true;
    const check = async ([src, places]) => {
      const issue = (message, weight) => ({ area: 'Media', page: places[0] === 'Hero background' ? 'hero' : 'media', message, weight });
      try {
        let bytes;
        if (src.startsWith('data:')) bytes = (src.length * 3) / 4;
        else {
          const res = await fetch(src, { method: 'HEAD' });
          // A dev server answers unknown paths with the HTML page, so check the type too.
          if (!res.ok || res.headers.get('content-type')?.includes('text/html')) return issue(`Missing file: ${places[0]}`, 8);
          bytes = Number(res.headers.get('content-length')) || 0;
        }
        const limit = isVideo(src) ? HEAVY_KB * 8 : HEAVY_KB;
        return bytes > limit * 1024 ? issue(`Heavy file (${Math.round(bytes / 1024)} KB): ${places[0]}`, 1) : null;
      } catch {
        return issue(`Could not check: ${places[0]}`, 1);
      }
    };
    Promise.all([...mediaUsage(state)].map(check)).then(found => { if (live) setResult(found.filter(Boolean)); });
    return () => { live = false; };
  }, [state]);
  return result;
}

export default function HealthPage({ state, goTo }) {
  const files = useFileIssues(state);
  const issues = [...checkSite(state), ...(files || [])].sort((a, b) => b.weight - a.weight);
  const areas = [...new Set(issues.map(i => i.area))];
  return (
    <>
      <section className="card">
        <h3>Site health: {files === null ? 'checking files…' : `${score(issues)} / 100`}</h3>
        <p className="hint">{issues.length ? `${issues.length} things to look at.` : 'No problems found.'} Links are checked for format only, not visited.</p>
      </section>
      {areas.map(area => (
        <section className="card" key={area}>
          <h3>{area}</h3>
          <ul className="sections">
            {issues.filter(i => i.area === area).map((issue, n) => (
              <li key={`${issue.message}-${n}`}><b>{issue.message}</b><button className="btn" onClick={() => goTo(issue.page)}>Fix</button></li>
            ))}
          </ul>
        </section>
      ))}
    </>
  );
}
