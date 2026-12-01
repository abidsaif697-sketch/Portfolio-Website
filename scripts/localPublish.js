// Dev-server only: publishes the admin draft with this computer's own git sign-in, so no token is needed.
import { execFile } from 'node:child_process';
import { watchFile, unwatchFile } from 'node:fs';
import { mkdir, readFile, writeFile } from 'node:fs/promises';
import path from 'node:path';
import process from 'node:process';
import { Buffer } from 'node:buffer';
import { promisify } from 'node:util';
import { STALE_MESSAGE, fingerprint } from '../src/data/fingerprint.js';

const run = promisify(execFile);
const CONTENT = 'src/data/published.json';
const UPLOAD = /^uploads\/[0-9a-f]{20}\.(webp|jpg|png|mp4|webm)$/;
const LOCAL_HOST = /^(localhost|127\.0\.0\.1)(:\d+)?$/;
const MAX_BYTES = 200 * 1024 * 1024;

/** Rejects other websites and DNS-rebinding: both Host and Origin must be this machine. */
export function isLocalRequest({ host = '', origin = '', 'x-local-publish': marker, 'content-type': type = '' }) {
  return LOCAL_HOST.test(host) && origin === `http://${host}` && marker === '1' && type.startsWith('application/json');
}

export async function publishFromDisk(root, { content, files = [], base }, branch = 'main') {
  if (!content || typeof content !== 'object' || !content.en || !content.ar) throw new Error('The draft is incomplete.');
  if (!Array.isArray(files) || files.some(f => !UPLOAD.test(f?.path) || typeof f.base64 !== 'string')) throw new Error('An upload has an unexpected name.');

  const git = async (...args) => (await run('git', args, { cwd: root, timeout: 120000, env: { ...process.env, GIT_TERMINAL_PROMPT: '0' } })).stdout.trim();

  if (await git('rev-parse', '--abbrev-ref', 'HEAD') !== branch) throw new Error(`Switch the project to the "${branch}" branch first.`);
  await git('fetch', 'origin', branch);
  const [behind, ahead] = (await git('rev-list', '--left-right', '--count', `origin/${branch}...HEAD`)).split(/\s+/).map(Number);
  // A push sends every local commit, so never publish on top of unpushed work.
  if (ahead) throw new Error('This computer has commits that are not on GitHub yet. Push or remove them first.');
  if (behind) await git('merge', '--ff-only', `origin/${branch}`);
  // Writing a draft made from older content would silently undo whatever was published since.
  if (fingerprint(JSON.parse(await readFile(path.join(root, CONTENT), 'utf8'))) !== base) throw new Error(STALE_MESSAGE);

  const paths = [CONTENT];
  for (const file of files) {
    const relative = `public/${file.path}`;
    await mkdir(path.join(root, 'public/uploads'), { recursive: true });
    await writeFile(path.join(root, relative), Buffer.from(file.base64, 'base64'));
    paths.push(relative);
  }
  await writeFile(path.join(root, CONTENT), `${JSON.stringify(content, null, 2)}\n`);

  await git('add', '--', ...paths);
  if (!await git('diff', '--cached', '--name-only', '--', ...paths)) return { uploads: 0, unchanged: true };
  // Naming the paths keeps any other work in progress out of this commit.
  await git('commit', '-m', 'content: publish from admin panel', '--', ...paths);
  try {
    await git('push', 'origin', branch);
  } catch (error) {
    await git('reset', '--soft', 'HEAD~1');
    throw new Error(`Could not push to GitHub: ${String(error.stderr || error.message).split('\n')[0]}`, { cause: error });
  }
  const remote = (await git('remote', 'get-url', 'origin')).replace(/\.git$/, '');
  return { uploads: files.length, url: remote.startsWith('https://') ? `${remote}/commit/${await git('rev-parse', 'HEAD')}` : '' };
}

export default function localPublish() {
  let busy = false;
  return {
    name: 'local-publish',
    apply: 'serve',
    configureServer(server) {
      // The main watcher ignores this file to avoid reloading mid-publish. Without this the
      // server would keep serving an old copy after a git pull.
      const content = path.join(server.config.root, CONTENT);
      watchFile(content, { interval: 1000 }, () => server.moduleGraph.onFileChange(content.replace(/\\/g, '/')));
      server.httpServer?.on('close', () => unwatchFile(content));
      server.middlewares.use((req, res, next) => {
        if (!req.url?.endsWith('/__publish') || req.method !== 'POST') { next(); return; }
        const reply = (status, body) => {
          res.writeHead(status, { 'Content-Type': 'application/json' });
          res.end(JSON.stringify(body));
        };
        if (!isLocalRequest(req.headers)) { reply(403, { error: 'Publishing is only allowed from this computer.' }); return; }
        if (busy) { reply(409, { error: 'A publish is already running.' }); return; }
        const chunks = [];
        let size = 0;
        req.on('data', chunk => {
          size += chunk.length;
          if (size > MAX_BYTES) req.destroy();
          else chunks.push(chunk);
        });
        req.on('end', async () => {
          busy = true;
          try {
            const root = server.config.root;
            const result = await publishFromDisk(root, JSON.parse(Buffer.concat(chunks).toString('utf8')));
            // The watcher ignores this file (a reload would cut off the reply), so refresh it by hand.
            server.moduleGraph.onFileChange(path.join(root, CONTENT).replace(/\\/g, '/'));
            reply(200, result);
          } catch (error) {
            reply(400, { error: error.message });
          } finally {
            busy = false;
          }
        });
      });
    },
  };
}
