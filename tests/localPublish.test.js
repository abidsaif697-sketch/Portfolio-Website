import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import path from 'node:path';
import { Buffer } from 'node:buffer';
import { isLocalRequest, publishFromDisk } from '../scripts/localPublish.js';
import { fingerprint } from '../src/data/fingerprint.js';

const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] }).trim();

function sandbox(t) {
  const dir = mkdtempSync(path.join(tmpdir(), 'publish-'));
  t.after(() => rmSync(dir, { recursive: true, force: true }));
  const remote = path.join(dir, 'remote.git');
  const root = path.join(dir, 'work');
  git(dir, 'init', '--bare', '-b', 'main', remote);
  git(dir, 'clone', remote, root);
  git(root, 'config', 'user.email', 'test@example.test');
  git(root, 'config', 'user.name', 'Test');
  mkdirSync(path.join(root, 'src/data'), { recursive: true });
  writeFileSync(path.join(root, 'src/data/published.json'), '{}\n');
  writeFileSync(path.join(root, 'code.js'), 'one\n');
  git(root, 'checkout', '-B', 'main');
  git(root, 'add', '.');
  git(root, 'commit', '-m', 'start');
  git(root, 'push', 'origin', 'main');
  return { root, remote };
}

const upload = { path: 'uploads/0123456789abcdef0123.webp', base64: Buffer.from('img').toString('base64') };
const content = { en: { a: 1 }, ar: {} };
const onDisk = root => fingerprint(JSON.parse(readFileSync(path.join(root, 'src/data/published.json'), 'utf8')));

test('publishes only content and uploads, leaving other work alone', async t => {
  const { root, remote } = sandbox(t);
  writeFileSync(path.join(root, 'code.js'), 'unfinished\n');
  git(root, 'add', 'code.js');
  const result = await publishFromDisk(root, { content, files: [upload], base: onDisk(root) });
  assert.equal(result.uploads, 1);
  assert.deepEqual(git(remote, 'show', '--name-only', '--format=', 'main').split('\n').sort(), ['public/uploads/0123456789abcdef0123.webp', 'src/data/published.json']);
  assert.match(git(root, 'status', '--porcelain'), /code\.js/);
  assert.equal((await publishFromDisk(root, { content, files: [upload], base: onDisk(root) })).unchanged, true);
});

test('refuses unpushed commits and unsafe file names', async t => {
  const { root } = sandbox(t);
  await assert.rejects(publishFromDisk(root, { content, files: [{ path: '../evil.js', base64: '' }] }), /unexpected name/);
  await assert.rejects(publishFromDisk(root, { content: {} }), /incomplete/);
  writeFileSync(path.join(root, 'code.js'), 'two\n');
  git(root, 'commit', '-am', 'local only');
  await assert.rejects(publishFromDisk(root, { content }), /not on GitHub yet/);
});

test('only this computer may call the publish endpoint', () => {
  const good = { host: 'localhost:5174', origin: 'http://localhost:5174', 'x-local-publish': '1', 'content-type': 'application/json' };
  assert.ok(isLocalRequest(good));
  assert.ok(!isLocalRequest({ ...good, origin: 'https://evil.test' }));
  assert.ok(!isLocalRequest({ ...good, host: 'evil.test', origin: 'http://evil.test' }));
  assert.ok(!isLocalRequest({ ...good, 'x-local-publish': undefined }));
});

test('pulls newer code but refuses to overwrite content published elsewhere', async t => {
  const { root, remote } = sandbox(t);
  const other = `${root}-other`;
  git(path.dirname(root), 'clone', remote, other);
  git(other, 'config', 'user.email', 'other@example.test');
  git(other, 'config', 'user.name', 'Other');
  writeFileSync(path.join(other, 'code.js'), 'newer\n');
  git(other, 'commit', '-am', 'code');
  git(other, 'push', 'origin', 'main');
  assert.equal((await publishFromDisk(root, { content, base: onDisk(root) })).uploads, 0);
  const old = onDisk(root);
  git(other, 'pull', 'origin', 'main');
  writeFileSync(path.join(other, 'src/data/published.json'), '{"x":1}\n');
  git(other, 'commit', '-am', 'content');
  git(other, 'push', 'origin', 'main');
  await assert.rejects(publishFromDisk(root, { content, base: old }), /newer content/);
  await assert.rejects(publishFromDisk(root, { content }), /newer content/);
});
