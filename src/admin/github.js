// Publishes the draft as one commit through GitHub's Git Data API.
import { mapStrings, toAssets } from '../data/siteModel.js';
import { STALE_MESSAGE, fingerprint } from '../data/fingerprint.js';

const CONTENT_PATH = 'src/data/published.json';
const HINTS = {
  401: 'The token is invalid or expired.',
  403: 'The token lacks "Contents: write" permission.',
  404: 'Repository or branch not found, or the token cannot see it.',
};
const EXT = { 'image/webp': 'webp', 'image/jpeg': 'jpg', 'image/png': 'png', 'video/mp4': 'mp4', 'video/webm': 'webm' };

function client({ owner, repo, token }) {
  return async (path, body, method = body ? 'POST' : 'GET') => {
    const res = await fetch(`https://api.github.com/repos/${encodeURIComponent(owner)}/${encodeURIComponent(repo)}${path}`, {
      method,
      cache: 'no-store',
      headers: { Authorization: `Bearer ${token}`, Accept: 'application/vnd.github+json' },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (!res.ok) {
      const detail = await res.json().catch(() => ({}));
      throw Object.assign(new Error(HINTS[res.status] || `GitHub ${res.status}: ${detail.message || res.statusText}`), { status: res.status });
    }
    return res.json();
  };
}

async function hash(text) {
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return Array.from(new Uint8Array(digest).slice(0, 10), b => b.toString(16).padStart(2, '0')).join('');
}

/** Replaces embedded data: URLs with "asset:uploads/..." and lists the files to commit. */
export async function extractUploads(state) {
  const found = new Set();
  mapStrings(state, s => { if (s.startsWith('data:')) found.add(s); return s; });
  const files = new Map();
  for (const url of found) {
    const match = /^data:([^;,]+);base64,(.*)$/s.exec(url);
    if (!match || !EXT[match[1]]) throw new Error('One upload has an unsupported file type.');
    files.set(url, { path: `uploads/${await hash(match[2])}.${EXT[match[1]]}`, base64: match[2] });
  }
  return {
    state: mapStrings(state, s => (files.has(s) ? `asset:${files.get(s).path}` : s)),
    files: [...files.values()],
  };
}

/** On localhost the dev server commits with this computer's git sign-in. */
export async function publishLocal(draft, base, known) {
  const { state, files } = await extractUploads(toAssets(draft, base));
  const res = await fetch(`${base}__publish`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Local-Publish': '1' },
    body: JSON.stringify({ content: state, files, base: known }),
  });
  const reply = await res.json().catch(() => ({ error: 'The local server did not answer. Restart it and try again.' }));
  if (!res.ok || reply.error) throw new Error(reply.error || 'Publishing failed.');
  return { ...reply, content: state };
}

export async function publish(settings, draft, base, onStep, known) {
  const api = client(settings);
  const branch = settings.branch.split('/').map(encodeURIComponent).join('/');

  onStep('Checking repository…');
  const ref = await api(`/git/ref/heads/${branch}`);
  const head = await api(`/git/commits/${ref.object.sha}`);
  try {
    await api(`/contents/${CONTENT_PATH}?ref=${ref.object.sha}`);
  } catch (error) {
    if (error.status !== 404) throw error;
    throw new Error(`${CONTENT_PATH} is not on GitHub yet. Commit and push the new admin code first, then publish.`, { cause: error });
  }

  if (known !== undefined && fingerprint(await loadVersion(settings, ref.object.sha)) !== known) throw new Error(STALE_MESSAGE);

  const { state, files } = await extractUploads(toAssets(draft, base));
  const tree = [];
  for (const [i, file] of files.entries()) {
    onStep(`Uploading file ${i + 1} of ${files.length}…`);
    const blob = await api('/git/blobs', { content: file.base64, encoding: 'base64' });
    tree.push({ path: `public/${file.path}`, mode: '100644', type: 'blob', sha: blob.sha });
  }
  tree.push({ path: CONTENT_PATH, mode: '100644', type: 'blob', content: `${JSON.stringify(state, null, 2)}\n` });

  onStep('Creating commit…');
  const newTree = await api('/git/trees', { base_tree: head.tree.sha, tree });
  const commit = await api('/git/commits', { message: 'content: publish from admin panel', tree: newTree.sha, parents: [ref.object.sha] });
  // force:false makes this fail if someone else committed in the meantime.
  await api(`/git/refs/heads/${branch}`, { sha: commit.sha, force: false }, 'PATCH');

  return { url: `https://github.com/${settings.owner}/${settings.repo}/commit/${commit.sha}`, uploads: files.length, content: state };
}

/** Past publishes: every commit that touched the content file, newest first. */
export async function listVersions(settings) {
  const commits = await client(settings)(`/commits?path=${CONTENT_PATH}&sha=${encodeURIComponent(settings.branch)}&per_page=20`);
  return commits.map(c => ({ sha: c.sha, date: c.commit.author.date, message: c.commit.message.split('\n')[0] }));
}

export async function loadVersion(settings, sha) {
  const api = client(settings);
  const file = await api(`/contents/${CONTENT_PATH}?ref=${encodeURIComponent(sha)}`);
  const blob = await api(`/git/blobs/${file.sha}`);
  const bytes = Uint8Array.from(atob(blob.content.replace(/\s/g, '')), c => c.charCodeAt(0));
  return JSON.parse(new TextDecoder().decode(bytes));
}
