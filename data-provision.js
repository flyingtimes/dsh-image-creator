// Dataset auto-provisioning: npm installs ship code only (src/ is 154 MB of
// images), so the first run without a local dataRoot fetches the dataset once
// from the plugin's own GitHub repo into ~/.dsh/dsh-image-creator/data.
import { createWriteStream, mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { Readable, Transform } from 'node:stream';
import { pipeline } from 'node:stream/promises';
import { mkdir, readFile, rename, rm, stat } from 'node:fs/promises';
import { homedir } from 'node:os';
import { dirname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { gunzipSync } from 'node:zlib';

const PLUGIN_ROOT = dirname(fileURLToPath(import.meta.url));
const PKG = JSON.parse(readFileSync(join(PLUGIN_ROOT, 'package.json'), 'utf8'));

export const DATA_CACHE = join(homedir(), '.dsh', 'dsh-image-creator', 'data');
const TARBALLS = [
  'https://codeload.github.com/flyingtimes/dsh-image-creator/tar.gz/refs/tags/v' + PKG.version,
  'https://codeload.github.com/flyingtimes/dsh-image-creator/tar.gz/refs/heads/main'
];
export const DATA_PENDING = Symbol('data-pending');

/** Provisioning state surfaced via GET /data-status (never throws into routes). */
export const dataState = { phase: 'idle', received: 0, total: 0, files: 0, error: '' };
let dataProvision = null;

export async function isDataRoot(root) {
  // A usable root must hold a REAL dataset, not just a cases.json file: the
  // file has to be substantial and parse into a non-empty cases array. This
  // rejects empty/partial/corrupt caches (e.g. a 2-byte "{}" left by an
  // interrupted provisioning) instead of trusting them blindly.
  try {
    const info = await stat(join(root, 'cases.json'));
    if (!info.isFile() || info.size < 64) return false;
    const payload = JSON.parse(await readFile(join(root, 'cases.json'), 'utf8'));
    return Array.isArray(payload.cases) && payload.cases.length > 0;
  } catch {
    return false;
  }
}

/** Stream-to-file download with byte accounting. Size is uncapped by design:
 *  the source is the plugin's own repo tarball, and the host operator owns the
 *  DSH_IMAGE_CREATOR_DATA_URL override used for mirrors and tests. */
async function downloadTo(url, dest) {
  const res = await fetch(url, { redirect: 'follow' });
  if (!res.ok) throw Object.assign(new Error('DOWNLOAD_HTTP_' + res.status), { status: res.status });
  if (!res.body) throw new Error('DOWNLOAD_EMPTY_BODY');
  dataState.total = Number(res.headers.get('content-length')) || 0;
  dataState.received = 0;
  const counter = new Transform({
    transform(chunk, _enc, cb) { dataState.received += chunk.length; cb(null, chunk); }
  });
  await pipeline(Readable.fromWeb(res.body), counter, createWriteStream(dest));
}

/** Tar header field as trimmed utf8 (fields are NUL-padded). */
function field(b) {
  const end = b.indexOf(0);
  return b.toString('utf8', 0, end === -1 ? b.length : end).trim();
}

/**
 * Minimal in-memory tar extractor for the dataset tarball (154 MB class is
 * fine in one Buffer). Only regular files under src/awesome-gpt-image-2/data/
 * survive; every candidate path is re-resolved with prefix confinement —
 * '..', absolute names, and symlink/hardlink entries never touch the disk.
 * pax "path=" records are honored (git archive emits them for long names).
 */
export function extractDatasetTar(gzPath, destDir) {
  const tar = gunzipSync(readFileSync(gzPath));
  const KEEP = ['src', 'awesome-gpt-image-2', 'data'];
  const CHUNK = 512;
  let off = 0, paxPath = null, files = 0;
  while (off + CHUNK <= tar.length) {
    const head = tar.subarray(off, off + CHUNK);
    if (head.every((b) => b === 0)) break; // end-of-archive marker
    let name = field(head.subarray(0, 100));
    const prefix = field(head.subarray(345, 500));
    if (prefix) name = prefix + '/' + name;
    const type = String.fromCharCode(head[156]);
    const size = parseInt(field(head.subarray(124, 136)) || '0', 8) || 0;
    off += CHUNK;
    const body = tar.subarray(off, off + size);
    off += Math.ceil(size / CHUNK) * CHUNK;
    if (type === 'x') { // pax per-file header: next entry's path override
      const text = body.toString('utf8');
      const at = text.indexOf(' path=');
      if (at !== -1) paxPath = text.slice(at + 6).split(String.fromCharCode(10))[0];
      continue;
    }
    if (type === 'g') continue; // pax global header: nothing we need
    const entryPath = paxPath || name;
    paxPath = null;
    if (type !== '0' && type !== '') continue; // regular files only
    if (entryPath.startsWith('/') || /^[A-Za-z]:[\\/]/.test(entryPath)) continue; // absolute names: reject
    const parts = entryPath.split('/').filter(Boolean);
    const relParts = parts.slice(1); // drop the "<repo>-<ref>/" codeload prefix
    if (KEEP.some((seg, i) => relParts[i] !== seg)) continue;
    const rel = relParts.slice(KEEP.length).join('/');
    if (!rel || rel.split('/').some((p) => p === '..' || p === '.' || p === '._' || p === '__MACOSX' || p.startsWith('._'))) continue;
    const target = resolve(destDir, rel);
    if (target !== destDir && !target.startsWith(destDir + sep)) continue; // paranoia
    mkdirSync(dirname(target), { recursive: true });
    writeFileSync(target, body);
    dataState.files = ++files;
  }
  if (!files) throw new Error('EXTRACT_EMPTY: no dataset files in tarball');
}

/** Idempotent provision: download (tag, then main fallback) + extract + install. */
export async function provisionData() {
  if (dataProvision) return dataProvision;
  dataState.phase = 'downloading';
  dataState.error = '';
  dataState.files = 0;
  const scratch = DATA_CACHE + '.tmp-' + process.pid;
  dataProvision = (async () => {
    try {
      await rm(scratch, { recursive: true, force: true });
      await mkdir(scratch, { recursive: true });
      const gz = join(scratch, 'data.tar.gz');
      const urls = process.env.DSH_IMAGE_CREATOR_DATA_URL ? [process.env.DSH_IMAGE_CREATOR_DATA_URL] : TARBALLS;
      let lastErr = null;
      for (const url of urls) {
        try { await downloadTo(url, gz); lastErr = null; break; }
        catch (e) { lastErr = e; if (e?.status !== 404) throw e; }
      }
      if (lastErr) throw lastErr;
      dataState.phase = 'extracting';
      const stage = join(scratch, 'stage');
      await mkdir(stage, { recursive: true });
      // the extractor writes data-relative paths straight into stage/, so the
      // staged dir IS the final dataset root
      extractDatasetTar(gz, stage);
      dataState.phase = 'installing';
      await rm(DATA_CACHE, { recursive: true, force: true });
      await rename(stage, DATA_CACHE);
      writeFileSync(join(DATA_CACHE, '.version'), PKG.version + '\n');
      dataState.phase = 'done';
    } catch (e) {
      dataState.phase = 'error';
      dataState.error = String(e?.message || e);
      throw e;
    } finally {
      await rm(scratch, { recursive: true, force: true }).catch(() => {});
      dataProvision = null;
    }
  })().catch(() => {});
  return dataProvision;
}

/** Resolve the serving root, or throw DATA_PENDING for a 503 + progress body.
 *  The cache is version-keyed: upgrading the plugin re-provisions once so the
 *  dataset always matches the installed release (the tarball ships with it). */
let dataRootMemo = null;
export async function servingDataRoot(preferred) {
  if (dataRootMemo) return dataRootMemo;
  if (await isDataRoot(preferred)) { dataRootMemo = preferred; return preferred; }
  const cacheOk = await stat(join(DATA_CACHE, '.version'))
    .then((s) => s.isFile() && readFileSync(join(DATA_CACHE, '.version'), 'utf8').trim() === PKG.version)
    .catch(() => false);
  if (cacheOk && (await isDataRoot(DATA_CACHE))) { dataRootMemo = DATA_CACHE; return DATA_CACHE; }
  provisionData().then(async () => {
    if (!dataRootMemo && (await isDataRoot(DATA_CACHE))) dataRootMemo = DATA_CACHE;
  });
  throw DATA_PENDING;
}
