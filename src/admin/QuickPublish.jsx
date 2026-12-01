import { useCallback, useEffect, useRef, useState } from 'react';
import { X } from 'lucide-react';
import { publishLocal } from './github';
import { BASE, markPublished, publishedPrint } from '../data/siteState';

const POLL_MS = 25000;
const MAX_POLLS = 14;

/** Follows the GitHub Pages deployment of one commit. The repository is public, so no token is needed. */
async function deployState(repo, sha) {
  const res = await fetch(`https://api.github.com/repos/${repo}/actions/runs?head_sha=${encodeURIComponent(sha)}`, { cache: 'no-store' });
  // Anonymous checks are limited per hour; past that the outcome cannot be read.
  if (res.status === 403 || res.status === 429) return 'unknown';
  if (!res.ok) throw new Error('GitHub did not answer');
  const run = (await res.json()).workflow_runs?.[0];
  if (!run || run.status !== 'completed') return 'running';
  return run.conclusion === 'success' ? 'live' : 'failed';
}

/** One click: publishes from this computer and reports until the site is live. */
export function useQuickPublish(state, onPublished) {
  const [toast, setToast] = useState(null);
  const timer = useRef(null);
  const busy = useRef(false);
  useEffect(() => () => clearTimeout(timer.current), []);

  const follow = useCallback(function poll(url, count = 0) {
    const match = /github\.com\/([^/]+\/[^/]+)\/commit\/([0-9a-f]+)/.exec(url);
    if (!match) return;
    timer.current = setTimeout(async () => {
      let status = 'running';
      try { status = await deployState(match[1], match[2]); } catch { /* try again */ }
      if (status === 'live') setToast({ kind: 'ok', text: 'Live. Refresh your site with Ctrl+F5.', url });
      else if (status === 'unknown') setToast({ kind: 'ok', text: 'Sent to GitHub. Progress cannot be checked right now; your site updates in a few minutes.', url });
      else if (status === 'failed') setToast({ kind: 'error', text: 'GitHub could not deploy this change.', url });
      else if (count < MAX_POLLS) poll(url, count + 1);
      else setToast({ kind: 'busy', text: 'Still deploying. Check GitHub later.', url });
    }, POLL_MS);
  }, []);

  const publishNow = useCallback(async () => {
    if (busy.current) return;
    busy.current = true;
    clearTimeout(timer.current);
    setToast({ kind: 'busy', text: 'Sending to GitHub…' });
    try {
      const result = await publishLocal(state, BASE, publishedPrint());
      markPublished(result.content);
      onPublished(state);
      if (result.unchanged) setToast({ kind: 'ok', text: 'Nothing new to publish.' });
      else {
        setToast({ kind: 'busy', text: 'Sent. GitHub is updating your site…', url: result.url });
        follow(result.url);
      }
    } catch (error) {
      setToast({ kind: 'error', text: error.message });
    }
    busy.current = false;
  }, [state, onPublished, follow]);

  const view = toast && (
    <div className={`toast ${toast.kind}`} role={toast.kind === 'error' ? 'alert' : 'status'}>
      {toast.kind === 'busy' && <span className="spinner" />}
      <span>{toast.text}</span>
      {toast.url && <a href={toast.url} target="_blank" rel="noreferrer">Details</a>}
      <button className="icon" aria-label="Dismiss" onClick={() => setToast(null)}><X size={13} /></button>
    </div>
  );
  return [publishNow, view];
}
