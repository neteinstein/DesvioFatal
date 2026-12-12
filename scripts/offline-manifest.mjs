#!/usr/bin/env node
// Writes offline.json into a game's built site: every file with its size and SHA-256, plus the
// version people know and when it was published. GameBox (https://github.com/neteinstein/GameBox)
// reads it to keep its offline copy of the game up to date without an app release.
//
// Format: https://github.com/neteinstein/GameBox/blob/main/docs/offline-games.md
// This file is copied as-is into each game repository; keep the copies in step with GameBox's.
//
// Usage, as the last step before deploying (after anything else that writes into the site):
//   node scripts/offline-manifest.mjs <site dir>
// The label comes from package.json's version and $GITHUB_SHA, when present.

import { createHash } from 'node:crypto';
import { existsSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join, relative, sep } from 'node:path';

const root = process.argv[2];
if (!root) {
  console.error('usage: node scripts/offline-manifest.mjs <site dir>');
  process.exit(2);
}

// A copy never holds these: the manifest itself, the service worker (GameBox's web build serves
// copies from its own origin, where a game's worker would take over), Cloudflare Pages config,
// dotfiles and source maps. Same rule as GameBox's scripts/bundle_games.py.
const SKIPPED = new Set(['offline.json', 'sw.js', '_headers', '_redirects']);
const SAFE_PATH = /^[A-Za-z0-9._~@+-]+(\/[A-Za-z0-9._~@+-]+)*$/;

const sha256 = (data) => createHash('sha256').update(data).digest('hex');
const walk = (dir) =>
  readdirSync(dir, { withFileTypes: true }).flatMap((entry) => {
    const path = join(dir, entry.name);
    if (entry.isDirectory()) return walk(path);
    return entry.isFile() ? [path] : [];
  });
const skipped = (path) => {
  const name = path.split('/').pop();
  return SKIPPED.has(name) || name.startsWith('.') || name.endsWith('.map');
};

const files = walk(root)
  .map((file) => ({ file, path: relative(root, file).split(sep).join('/') }))
  .filter(({ path }) => !skipped(path))
  .sort((a, b) => (a.path < b.path ? -1 : a.path > b.path ? 1 : 0))
  .map(({ file, path }) => {
    if (!SAFE_PATH.test(path) || path.split('/').some((part) => part === '.' || part === '..')) {
      throw new Error(`offline.json: unsupported file name ${path} (use letters, digits and . _ ~ @ + -)`);
    }
    const data = readFileSync(file);
    return { path, size: data.length, sha256: sha256(data) };
  });
if (!files.some((f) => f.path === 'index.html')) throw new Error(`offline.json: ${root} has no index.html`);

// Same files, same version: GameBox compares it with the copy it has.
const version = sha256(files.map((f) => `${f.path} ${f.sha256}`).join('\n')).slice(0, 16);
const packageVersion = existsSync('package.json') ? JSON.parse(readFileSync('package.json', 'utf8')).version : undefined;
const commit = (process.env.GITHUB_SHA || '').slice(0, 7);
const label = [packageVersion, commit && `(${commit})`].filter(Boolean).join(' ') || undefined;
const updated = new Date().toISOString().replace(/\.\d{3}Z$/, 'Z');

writeFileSync(join(root, 'offline.json'), `${JSON.stringify({ version, files, label, updated }, null, 2)}\n`);
console.log(`offline.json: ${files.length} files, version ${version}${label ? `, ${label}` : ''}`);
