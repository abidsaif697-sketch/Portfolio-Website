import { useEffect, useState } from 'react';
import { Download, Upload, X } from 'lucide-react';
import { listVersions, loadVersion, publish, publishLocal } from './github';
import { findWarnings, summarizeChanges } from './review';
import { mediaUsage, isVideo } from './media';
import { BASE, PUBLISHED_STATE, hydrate, markPublished, publishedPrint } from '../data/siteState';
import { toAssets, validateState } from '../data/siteModel';

const REPO_KEY = 'portfolio_admin_repo';
const TOKEN_KEY = 'portfolio_admin_token';
const DEFAULT_REPO = { owner: 'abidsaif697-sketch', repo: 'Portfolio-Website', branch: 'main' };

function readRepo() {
  try { return { ...DEFAULT_REPO, ...JSON.parse(localStorage.getItem(REPO_KEY)) }; } catch { return DEFAULT_REPO; }
}

// The dev server on this computer can publish without a token.
const IS_LOCAL = import.meta.env.DEV && ['localhost', '127.0.0.1'].includes(window.location.hostname);

const readToken = () => localStorage.getItem(TOKEN_KEY) || sessionStorage.getItem(TOKEN_KEY) || '';

/** Resolves to the places whose image fails to load. */
function useBrokenImages(state) {
  const [broken, setBroken] = useState(null);
  useEffect(() => {
    let live = true;
    const checks = [...mediaUsage(state)].filter(([src]) => !src.startsWith('data:') && !isVideo(src)).map(([src, places]) => new Promise(resolve => {
      const img = new window.Image();
      img.onload = () => resolve(null);
      img.onerror = () => resolve(`Image will not load: ${places[0]}`);
      img.src = src;
    }));
    Promise.all(checks).then(results => { if (live) setBroken(results.filter(Boolean)); });
    return () => { live = false; };
  }, [state]);
  return broken;
}

function Review({ state }) {
  const changes = summarizeChanges(PUBLISHED_STATE, state);
  const broken = useBrokenImages(state);
  const warnings = [...(broken || []), ...findWarnings(state)];
  return (
    <div className="review">
      <b>Changes</b>
      {changes.length ? <ul>{changes.map(line => <li key={line}>{line}</li>)}</ul> : <p className="hint">No differences from the version this page was built with.</p>}
      <b>{broken === null ? 'Checking images…' : `Warnings (${warnings.length})`}</b>
      {warnings.length > 0 && <ul className="warn">{warnings.map((line, i) => <li key={i}>{line}</li>)}</ul>}
    </div>
  );
}

export function HistoryCard({ edit }) {
  const [versions, setVersions] = useState(null);
  const [message, setMessage] = useState('');
  const [busy, setBusy] = useState(false);
  const settings = () => {
    const token = readToken();
    if (!token) throw new Error('Open Publish once and enter your token first.');
    return { ...readRepo(), token };
  };
  const run = async task => {
    setBusy(true);
    setMessage('');
    try { await task(); } catch (error) { setMessage(error.message); }
    setBusy(false);
  };
  const restore = sha => run(async () => {
    const raw = await loadVersion(settings(), sha);
    // The first version of the file is an empty object, meaning "built-in content".
    const next = hydrate(raw);
    const problems = validateState(next);
    if (problems.length) throw new Error(problems.join('; '));
    edit(() => next);
    setMessage('Version loaded into your draft. Check it, then Publish to make it live. Undo with Ctrl+Z.');
  });

  return (
    <section className="card">
      <h3>Publish history and rollback</h3>
      <button className="btn" disabled={busy} onClick={() => run(async () => setVersions(await listVersions(settings())))}>Load history</button>
      {message && <p className="hint" role="status">{message}</p>}
      {versions && !versions.length && <p className="hint">Nothing has been published yet.</p>}
      <ul className="sections">
        {versions?.map(v => (
          <li key={v.sha}>
            <b>{new Date(v.date).toLocaleString()} <small className="hint">{v.message}</small></b>
            <button className="btn" disabled={busy} onClick={() => restore(v.sha)}>Load into draft</button>
          </li>
        ))}
      </ul>
    </section>
  );
}

export function PublishDialog({ state, onPublished, onClose }) {
  const [repo, setRepo] = useState(readRepo);
  const [token, setToken] = useState(readToken);
  // On by default, unless a token was deliberately kept for this tab only.
  const [remember, setRemember] = useState(() => !sessionStorage.getItem(TOKEN_KEY));
  const [stored, setStored] = useState(() => !!readToken());
  const [status, setStatus] = useState({ busy: false, step: '', error: '', result: null });

  const forget = () => {
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    setToken('');
    setStored(false);
  };

  const submit = async e => {
    e.preventDefault();
    if (IS_LOCAL) {
      setStatus({ busy: true, step: 'Publishing from this computer…', error: '', result: null });
      try {
        const result = await publishLocal(state, BASE, publishedPrint());
        markPublished(result.content);
        setStatus({ busy: false, step: '', error: '', result });
        onPublished(state);
      } catch (error) {
        setStatus({ busy: false, step: '', error: error.message, result: null });
      }
      return;
    }
    localStorage.setItem(REPO_KEY, JSON.stringify(repo));
    localStorage.removeItem(TOKEN_KEY);
    sessionStorage.removeItem(TOKEN_KEY);
    (remember ? localStorage : sessionStorage).setItem(TOKEN_KEY, token.trim());
    setStatus({ busy: true, step: 'Starting…', error: '', result: null });
    try {
      const result = await publish({ ...repo, token: token.trim() }, state, BASE, step => setStatus(s => ({ ...s, step })), publishedPrint());
      markPublished(result.content);
      setStatus({ busy: false, step: '', error: '', result });
      setStored(true);
      onPublished(state);
    } catch (error) {
      // A rejected token is useless, so forget it and ask again.
      if (error.status === 401) forget();
      setStatus({ busy: false, step: '', error: error.message, result: null });
    }
  };

  return (
    <div className="modal" role="dialog" aria-label="Publish">
      <form className="modal-box" onSubmit={submit}>
        <header><h3>Publish to your website</h3><button type="button" className="icon" aria-label="Close" disabled={status.busy} onClick={onClose}><X size={16} /></button></header>
        <Review state={state} />
        {IS_LOCAL && <p className="ok">No token needed: this computer publishes with its own GitHub sign-in.</p>}
        {!IS_LOCAL && (<>
        {['owner', 'repo', 'branch'].map(key => (
          <div className="field" key={key}><label htmlFor={`gh-${key}`}>{key}</label>
            <input id={`gh-${key}`} required value={repo[key]} onChange={e => setRepo({ ...repo, [key]: e.target.value.trim() })} /></div>
        ))}
        {stored ? (
          <div className="row">
            <span className="ok">GitHub token saved in this browser.</span>
            <button type="button" className="btn ghost" disabled={status.busy} onClick={forget}>Forget or change</button>
          </div>
        ) : (<>
          <div className="field"><label htmlFor="gh-token">GitHub token</label>
            <input id="gh-token" type="password" required autoComplete="off" value={token} onChange={e => setToken(e.target.value)} /></div>
          <label className="row hint"><input type="checkbox" checked={remember} onChange={e => setRemember(e.target.checked)} /> Remember token on this computer</label>
          <p className="hint">Create a fine-grained token at github.com/settings/tokens for this repository only, with “Contents: Read and write”. It is sent only to api.github.com. Publishing replaces the live content with this draft.</p>
        </>)}
        </>)}
        {status.error && <p className="error" role="alert">{status.error}</p>}
        {status.result && <p className="ok" role="status">{status.result.unchanged ? 'Nothing new to publish.' : `Published (${status.result.uploads} new files). The site updates after GitHub finishes deploying.`}{status.result.url && <> <a href={status.result.url} target="_blank" rel="noreferrer">View commit</a></>}</p>}
        <button className="btn primary" disabled={status.busy}>{status.busy ? status.step : 'Publish now'}</button>
      </form>
    </div>
  );
}

export function BackupCard({ state, edit, onDiscard }) {
  const [message, setMessage] = useState('');

  const download = () => {
    const url = URL.createObjectURL(new Blob([JSON.stringify(toAssets(state, BASE), null, 2)], { type: 'application/json' }));
    const link = Object.assign(document.createElement('a'), { href: url, download: `portfolio-backup-${new Date().toISOString().slice(0, 10)}.json` });
    link.click();
    URL.revokeObjectURL(url);
  };

  const restore = async file => {
    try {
      const raw = JSON.parse(await file.text());
      const problems = validateState(raw);
      if (problems.length) throw new Error(problems.join('; '));
      edit(() => hydrate(raw));
      setMessage('Backup loaded into the draft. Undo with Ctrl+Z.');
    } catch (error) {
      setMessage(`Could not load: ${error.message}`);
    }
  };

  return (
    <section className="card">
      <h3>Backup and reset</h3>
      <div className="row">
        <button className="btn" onClick={download}><Download size={14} /> Download backup</button>
        <label className="btn"><Upload size={14} /> Restore backup
          <input type="file" hidden accept="application/json" onChange={e => { if (e.target.files[0]) restore(e.target.files[0]); e.target.value = ''; }} /></label>
        <button className="btn ghost" onClick={onDiscard}>Discard draft</button>
      </div>
      {message && <p className="hint" role="status">{message}</p>}
    </section>
  );
}
