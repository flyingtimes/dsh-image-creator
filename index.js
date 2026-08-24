/**
 * dsh-image-creator — host half.
 *
 * Serves the awesome-gpt-image-2 gallery dataset over the profile's webServer:
 *
 *   GET  /image-gallery/                   tiny JSON index
 *   GET  /image-gallery/cases.json         529 case records (no-cache)
 *   GET  /image-gallery/style-library.json taxonomy + templates (no-cache)
 *   GET  /image-gallery/images/...         case images & category covers (immutable)
 *   POST /image-gallery/generate           {prompt} -> run "ollama run draw <prompt>"
 *                                          server-side (serialized, 5 min cap) and
 *                                          return {ok, image: dataURL}; the CLI's
 *                                          stdout is parsed for an image (whole-body
 *                                          base64, an embedded base64 run, or a
 *                                          written image file path).
 *
 * The dataset root defaults to the awesome-gpt-image-2 checkout cloned at
 * <pluginRoot>/src/awesome-gpt-image-2/data and can be overridden with the
 * row config dataRoot (resolved against the plugin package).
 *
 * Route registration uses runtime injection with a guard, so the package also
 * loads harmlessly in profiles that carry no webServer (TUI/headless).
 */
import { spawn } from 'node:child_process';
import { createReadStream, existsSync, readFileSync, unlinkSync } from 'node:fs';
import { lstat, readFile, stat } from 'node:fs/promises';
import { dirname, extname, join, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import { DATA_CACHE, DATA_PENDING, dataState, provisionData, servingDataRoot } from './data-provision.js';

const PLUGIN_ROOT = dirname(fileURLToPath(import.meta.url));

export const ROUTE = '/image-gallery';

const MIME = {
  '.json': 'application/json; charset=utf-8',
  '.jpg': 'image/jpeg',
  '.jpeg': 'image/jpeg',
  '.png': 'image/png',
  '.webp': 'image/webp',
  '.gif': 'image/gif',
  '.svg': 'image/svg+xml'
};

export const inject = [];

export function apply(ctx, config = {}) {
  const dataRoot = resolve(PLUGIN_ROOT, config.dataRoot || join('src', 'awesome-gpt-image-2', 'data'));

  // Guarded registration: works on web profiles, no-ops elsewhere.
  const withService = (name, fn) => {
    let svc = null;
    try { svc = ctx[name]; } catch { /* undeclared */ }
    if (svc) { fn(svc); return; }
    try {
      if (typeof ctx.inject === 'function') {
        ctx.inject([name], (c) => {
          try { fn(c[name]); } catch (e) {
            ctx.logger?.warn?.('image-creator: route registration failed: ' + (e?.message || e));
          }
        });
      }
    } catch { /* service absent on this profile */ }
  };

  let webServerRef = null;
  withService('webServer', (webServer) => {
    webServerRef = webServer;
    ctx.effect(
      () => webServer.register({ kind: 'prefix', path: ROUTE, handler: serve }),
      'image-creator: gallery data route'
    );
  });

  // Capture the profile's llm service for smart-search; absent on profiles
  // without model providers (the endpoint then answers 503 LLM_UNAVAILABLE).
  withService('llm', (svc) => { llmService = svc; });

  // Environment bootstrap (non-blocking, never throws): on load probe the
  // local ollama server; when it is up but the draw model is missing, start
  // the pull x/z-image-turbo → cp draw sequence in the background.
  probeOllama(true)
    .then((p) => { if (p.running && !p.drawReady) startEnsure(); })
    .catch(() => { /* startup must never fail on this */ });

  async function serve(req, res) {
    let pathname;
    try {
      pathname = decodeURIComponent(new URL(req.url ?? '/', 'http://x').pathname);
    } catch {
      res.writeHead(400);
      res.end();
      return;
    }

    const rel = normalizeRel(pathname.slice(ROUTE.length));
    if (rel === null) {
      res.writeHead(404);
      res.end();
      return;
    }

    if (rel === 'generate') {
      await handleGenerate(req, res);
      return;
    }
    if (rel === 'smart-search') {
      let smartRoot = dataRoot;
      try { smartRoot = await servingDataRoot(dataRoot); }
      catch (e) {
        if (e === DATA_PENDING) {
          res.writeHead(503, { 'content-type': 'application/json; charset=utf-8', 'retry-after': '3' });
          res.end(Buffer.from(JSON.stringify({ ok: false, reason: 'DATA_PENDING', ...dataState })));
          return;
        }
        throw e;
      }
      await handleSmartSearch(req, res, config, smartRoot, webServerRef);
      return;
    }

    if (rel === 'ollama-status') {
      await handleOllamaStatus(req, res);
      return;
    }
    if (rel === 'ollama-ensure') {
      await handleOllamaEnsure(req, res);
      return;
    }

    // Dataset provisioning status / retry (npm installs download on first use).
    if (rel === 'data-status') {
      const body = Buffer.from(JSON.stringify({ ok: true, ...dataState, cache: DATA_CACHE }));
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }
    if (rel === 'data-ensure') {
      if (req.method !== 'POST') { res.writeHead(405, { allow: 'POST' }); res.end(); return; }
      if (!sameOrigin(req)) { res.writeHead(403); res.end(); return; }
      provisionData();
      const body = Buffer.from(JSON.stringify({ ok: true, ...dataState }));
      res.writeHead(202, { 'content-type': 'application/json; charset=utf-8' });
      res.end(body);
      return;
    }

    if (req.method !== 'GET' && req.method !== 'HEAD') {
      res.writeHead(405, { allow: 'GET, HEAD' });
      res.end();
      return;
    }

    // Resolve the serving root; while the dataset is being provisioned answer
    // 503 with progress so the client can poll and render a download state.
    let root;
    try {
      root = await servingDataRoot(dataRoot);
    } catch (e) {
      if (e === DATA_PENDING) {
        const body = Buffer.from(JSON.stringify({ ok: false, reason: 'DATA_PENDING', ...dataState }));
        res.writeHead(503, { 'content-type': 'application/json; charset=utf-8', 'retry-after': '3', 'cache-control': 'no-cache' });
        res.end(body);
        return;
      }
      throw e;
    }

    if (rel === '') {
      const body = Buffer.from(JSON.stringify({
        ok: true,
        plugin: 'dsh-image-creator',
        dataRoot: root,
        files: ['cases.json', 'cases_with_trans.json', 'style-library.json', 'images/*']
      }));
      res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-cache' });
      res.end(req.method === 'HEAD' ? undefined : body);
      return;
    }

    const file = resolve(root, rel);
    if (file !== root && !file.startsWith(root + sep)) {
      res.writeHead(404);
      res.end();
      return;
    }

    let info;
    try {
      // lstat on purpose: a symlink planted inside the data root (git carries
      // symlinks) must NOT resolve outside it — links fail the isFile check.
      info = await lstat(file);
    } catch {
      res.writeHead(404);
      res.end();
      return;
    }
    if (!info.isFile()) {
      res.writeHead(404);
      res.end();
      return;
    }

    const ext = extname(file).toLowerCase();
    const type = MIME[ext];
    if (type === undefined) {
      res.writeHead(415);
      res.end();
      return;
    }

    const headers = {
      'content-type': type,
      'content-length': String(info.size),
      'x-content-type-options': 'nosniff',
      // Images are content-stable per case id; the two JSON files are regenerated.
      'cache-control': ext === '.json' ? 'no-cache' : 'public, max-age=31536000, immutable'
    };
    // SVG is a document format that can carry scripts: neutralize any script
    // execution while keeping gradients/filters renderable.
    if (ext === '.svg') headers['content-security-policy'] = "default-src 'none'; style-src 'unsafe-inline'";
    res.writeHead(200, headers);
    if (req.method === 'HEAD') {
      res.end();
      return;
    }
    const stream = createReadStream(file);
    stream.on('error', () => {
      if (!res.headersSent) res.writeHead(500);
      res.end();
    });
    stream.pipe(res);
  }
}

// ───────────────────────── generation: ollama run draw ─────────────────────────

const GENERATE_TIMEOUT_MS = 5 * 60 * 1000;
const PROMPT_LIMIT = 20000;
/** Serialize generations: one "ollama run draw" at a time. */
let generateChain = Promise.resolve();
/** Bound the parked queue: each entry eventually runs a 5-minute GPU job. */
const MAX_PENDING = 16;
let pendingGenerations = 0;

function readJsonBody(req, limitBytes = 65536) {
  return new Promise((resolve, reject) => {
    const chunks = [];
    let size = 0;
    req.on('data', (c) => {
      size += c.length;
      if (size > limitBytes) {
        reject(new Error('BODY_TOO_LARGE'));
        req.destroy();
        return;
      }
      chunks.push(c);
    });
    req.on('end', () => {
      try {
        resolve(chunks.length ? JSON.parse(Buffer.concat(chunks).toString('utf8')) : {});
      } catch {
        reject(new Error('INVALID_JSON'));
      }
    });
    req.on('error', reject);
  });
}

/** Magic-byte sniff to a mime type, or null when the buffer is not a raster image. */
function sniffImage(buf) {
  if (!buf || buf.length < 12) return null;
  if (buf[0] === 0x89 && buf[1] === 0x50 && buf[2] === 0x4e && buf[3] === 0x47) return 'image/png';
  if (buf[0] === 0xff && buf[1] === 0xd8 && buf[2] === 0xff) return 'image/jpeg';
  if (buf.slice(0, 4).toString('ascii') === 'RIFF' && buf.slice(8, 12).toString('ascii') === 'WEBP') return 'image/webp';
  if (buf.slice(0, 3).toString('ascii') === 'GIF') return 'image/gif';
  return null;
}

const WS = new RegExp('\\s+'); // whitespace run
const B64_RUN = new RegExp('[A-Za-z0-9+/]{1024,}={0,2}', 'g'); // long base64 run
const WIN_DRIVE = new RegExp('^[A-Za-z]:[\\\\/]'); // C:\ or C:/
const IMG_EXT = new RegExp('\\.(png|jpe?g|webp)$', 'i');
const TRIM_EDGES = new RegExp('^[^/A-Za-z0-9]+|[^/A-Za-z0-9]+$');
// "Image saved to: <name>" lines printed by ollama run draw.
const SAVED_TO = new RegExp('image saved to:[ ]*([^\\r\\n]+)', 'ig');

/**
 * Best-effort image extraction from the CLI stdout: a whole-body base64
 * payload, an embedded long base64 run, or an image file path the CLI printed
 * (some image models write the render to disk). Synchronous by design: it
 * runs inside the child's close handler.
 */
function extractImage(stdout) {
  const text = (stdout || '').trim();
  if (!text) return null;

  const whole = text.split(WS).join('');
  if (whole.length > 256 && /^[A-Za-z0-9+/=]+$/.test(whole)) {
    const buf = Buffer.from(whole, 'base64');
    const mime = sniffImage(buf);
    if (mime) return { mime, buf };
  }

  const runs = text.match(B64_RUN) || [];
  for (const run of runs) {
    const buf = Buffer.from(run, 'base64');
    const mime = sniffImage(buf);
    if (mime) return { mime, buf };
  }

  // Read one image candidate file; on success unlink it (the CLI's artifact
  // would otherwise pile up in the dsh working directory — it is already
  // slurped into memory here).
  const tryFile = (name) => {
    if (!name || !IMG_EXT.test(name)) return null;
    // Only relative names the CLI writes into this process's cwd: the model
    // controls stdout, so an absolute or cwd-escaping path found there must
    // never be read — let alone unlinked (arbitrary image read/delete).
    if (name.charCodeAt(0) === 47 /* / */ || WIN_DRIVE.test(name)) return null;
    const cwd = process.cwd();
    const abs = resolve(cwd, name);
    if (abs !== cwd && !abs.startsWith(cwd + sep)) return null;
    try {
      if (!existsSync(abs)) return null;
      const buf = readFileSync(abs);
      const mime = sniffImage(buf);
      if (!mime) return null;
      try { unlinkSync(abs); } catch { /* keep the file */ }
      return { mime, buf };
    } catch { /* unreadable candidate */ }
    return null;
  };

  // 1) Explicit "Image saved to: <name>" lines first — the name is taken
  //    verbatim (it may legitimately START with dashes when the prompt slug
  //    begins with punctuation; trimming those breaks the disk match).
  SAVED_TO.lastIndex = 0;
  let m;
  while ((m = SAVED_TO.exec(text)) !== null) {
    const line = m[1].trim().replace(/^["']+|["']+$/g, '');
    const hit = tryFile(line);
    if (hit) return hit;
  }

  // 2) Generic path tokens as fallback: raw word first, then an
  //    edge-trimmed variant (strips wrapping quotes/punctuation).
  for (const word of text.split(WS)) {
    if (!word) continue;
    const trimmed = word.replace(TRIM_EDGES, '');
    const candidates = word === trimmed ? [word] : [word, trimmed];
    for (const p of candidates) {
      const hit = tryFile(p);
      if (hit) return hit;
    }
  }
  return null;
}

/** Spawn "ollama run draw <prompt>" and settle one result object. */
function runDraw(prompt) {
  return new Promise((resolve) => {
    let child;
    try {
      child = spawn('ollama', ['run', 'draw', prompt], { stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
      resolve({ ok: false, error: 'SPAWN_FAILED: ' + (e?.message || e) });
      return;
    }
    let out = '';
    let err = '';
    let settled = false;
    const timer = setTimeout(() => {
      if (settled) return;
      settled = true;
      try { child.kill('SIGKILL'); } catch { /* already gone */ }
      resolve({ ok: false, error: 'TIMEOUT: ollama 未在 5 分钟内返回' });
    }, GENERATE_TIMEOUT_MS);
    child.stdout.on('data', (d) => { out += d; });
    child.stderr.on('data', (d) => { if (err.length < 8192) err += d; });
    child.on('error', (e) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      resolve({ ok: false, error: '无法启动 ollama（' + (e?.code || e?.message || e) + '）— 请确认 ollama 已安装并在 PATH' });
    });
    child.on('close', (code) => {
      if (settled) return;
      settled = true;
      clearTimeout(timer);
      const img = extractImage(out);
      if (img) {
        resolve({ ok: true, image: 'data:' + img.mime + ';base64,' + img.buf.toString('base64') });
        return;
      }
      resolve({
        ok: false,
        error: '未能从 ollama 输出中解析出图片',
        exitCode: code,
        stdoutTail: out.slice(-400),
        stderrTail: err.slice(-400)
      });
    });
  });
}

// ───────────────────────── environment: ollama + draw model ─────────────────────────
// On load the plugin probes the local ollama server; when it is up but the
// draw model is missing, x/z-image-turbo is pulled and tagged as draw.

const OLLAMA_BASE = (process.env.OLLAMA_HOST || 'http://127.0.0.1:11434').replace(/\/+$/, '');
const DRAW_SOURCE = 'x/z-image-turbo';
const DRAW_TARGET = 'draw';
const PROBE_TTL_MS = 4000;

let ollamaCache = { at: 0, running: false, drawReady: false, error: '' };
let ensureState = { active: false, phase: 'idle', startedAt: 0, pct: null, tail: '', error: null };

async function probeOllama(force = false) {
  const now = Date.now();
  if (!force && now - ollamaCache.at < PROBE_TTL_MS) return ollamaCache;
  let running = false;
  let drawReady = false;
  let error = '';
  try {
    const r = await fetch(OLLAMA_BASE + '/api/tags', { signal: AbortSignal.timeout(1500) });
    if (r.ok) {
      running = true;
      const j = await r.json();
      drawReady = (j.models || []).some((m) => { const n = String(m.name || '').toLowerCase(); return n === 'draw' || n.startsWith('draw:'); });
    } else {
      error = 'HTTP ' + r.status;
    }
  } catch (e) {
    error = String(e?.cause?.code || e?.code || e?.message || e);
  }
  ollamaCache = { at: now, running, drawReady, error };
  return ollamaCache;
}

function pushEnsureOutput(chunk) {
  const t = (ensureState.tail || '') + chunk;
  ensureState.tail = t.length > 2000 ? t.slice(-2000) : t;
  const m = t.match(/(\d{1,3})%/g);
  if (m && m.length) ensureState.pct = parseInt(m[m.length - 1], 10);
}

/** pull x/z-image-turbo → cp to draw → drop the source tag. */
function runEnsureSequence() {
  ensureState = { active: true, phase: 'pulling', startedAt: Date.now(), pct: null, tail: '', error: null };
  const step = (args, phase, timeoutMs) => new Promise((resolveP, rejectP) => {
    ensureState.phase = phase;
    let child;
    try {
      child = spawn('ollama', args, { stdio: ['ignore', 'pipe', 'pipe'] });
    } catch (e) {
      rejectP(e);
      return;
    }
    const timer = timeoutMs > 0 ? setTimeout(() => {
      try { child.kill('SIGKILL'); } catch { /* gone */ }
      rejectP(new Error(phase + ': TIMEOUT'));
    }, timeoutMs) : null;
    child.stdout.on('data', (d) => pushEnsureOutput(d.toString()));
    child.stderr.on('data', (d) => pushEnsureOutput(d.toString()));
    child.on('error', (e) => { if (timer) clearTimeout(timer); rejectP(e); });
    child.on('close', (code) => {
      if (timer) clearTimeout(timer);
      if (code === 0) resolveP();
      else rejectP(new Error(phase + ': exit ' + code));
    });
  });
  step(['pull', DRAW_SOURCE], 'pulling', 0)
    .then(() => step(['cp', DRAW_SOURCE, DRAW_TARGET], 'copying', 120000))
    .then(() => step(['rm', DRAW_SOURCE], 'cleaning', 30000).catch(() => { /* tag cleanup is optional */ }))
    .then(() => {
      ensureState.active = false;
      ensureState.phase = 'done';
      ensureState.pct = 100;
      return probeOllama(true);
    })
    .catch((e) => {
      ensureState.active = false;
      ensureState.phase = 'error';
      ensureState.error = String(e?.message || e);
    });
}

/** Idempotent: probes; starts the sequence only when needed. Never throws. */
async function startEnsure() {
  if (ensureState.active) return { ok: true, alreadyRunning: true };
  const p = await probeOllama(true);
  if (!p.running) return { ok: false, need: 'ollama' };
  if (p.drawReady) return { ok: true, ready: true };
  runEnsureSequence();
  return { ok: true, started: true };
}

function publicEnsure() {
  return {
    active: ensureState.active,
    phase: ensureState.phase,
    pct: ensureState.pct,
    error: ensureState.error,
    startedAt: ensureState.startedAt || null,
    tail: (ensureState.tail || '').slice(-800)
  };
}

async function handleOllamaStatus(req, res) {
  if (req.method !== 'GET' && req.method !== 'HEAD') {
    res.writeHead(405, { allow: 'GET, HEAD' });
    res.end();
    return;
  }
  const p = await probeOllama();
  const body = JSON.stringify({ ok: true, running: p.running, drawReady: p.drawReady, error: p.error, ensure: publicEnsure() });
  res.writeHead(200, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': Buffer.byteLength(body) });
  res.end(req.method === 'HEAD' ? undefined : body);
}

async function handleOllamaEnsure(req, res) {
  const send = (status, payload) => {
    const body = JSON.stringify(payload);
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': Buffer.byteLength(body) });
    res.end(body);
  };
  if (req.method !== 'POST') { send(405, { ok: false, error: 'METHOD_NOT_ALLOWED' }); return; }
  if (!sameOrigin(req)) { send(403, { ok: false, error: 'CROSS_ORIGIN_BLOCKED' }); return; }
  const result = await startEnsure();
  send(200, { ...result, state: publicEnsure() });
}

// ───────────────────────── smart search via the profile's llm service ───────
// The profile's "llm" cordis service (dsh-llm) is captured at apply() time.
// The endpoint builds a compact catalog (id | title | category | tags |
// prompt preview, one line per case) and asks the model to rank case ids by
// semantic relevance to the user query.

let llmService = null;
let llmRoute = null; // { provider, model } once resolved
const SMART_MAX_IDS = 24;
const SMART_TIMEOUT_MS = 90 * 1000;
const smartCache = new Map(); // lowercase query -> result, bounded at 32

/** Minimal user message in dsh-llm's wire shape (createUserMessage equivalent). */
function llmUserMessage(text) {
  return Object.freeze({
    id: crypto.randomUUID(),
    role: 'user',
    content: Object.freeze([{ type: 'text', text }]),
    source: Object.freeze({ kind: 'plugin', plugin: 'dsh-image-creator' })
  });
}

/** Consume ctx.llm.stream into plain text; throws on terminal failure. */
async function llmComplete(options) {
  let out = '';
  let finish = null;
  for await (const chunk of llmService.stream(options)) {
    if (chunk.type === 'text-delta') out += chunk.text;
    else if (chunk.type === 'finish') finish = chunk.reason;
  }
  if (finish && finish.kind === 'error') {
    const f = finish.failure || {};
    throw new Error('LLM_FAILED: ' + (f.code || '') + ' ' + (f.message || ''));
  }
  if (finish && finish.kind === 'aborted') throw new Error('LLM_ABORTED');
  return out;
}

/** One RPC round-trip against the app's own /api/<method> carrier. */
async function apiRpc(webServer, method, payload) {
  const r = await fetch('http://127.0.0.1:' + webServer.port + '/api/' + method, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    body: JSON.stringify({ type: 'client-request', rpcId: crypto.randomUUID(), method, payload })
  });
  if (!r.ok) throw new Error('RPC_TRANSPORT ' + method + ': HTTP ' + r.status);
  const env = await r.json();
  const result = env && env.result;
  if (!result || !result.ok) throw new Error('RPC_' + method + ': ' + JSON.stringify(result && result.error || env).slice(0, 200));
  return result.value;
}

/**
 * Resolve the llm route for smart-search. Priority:
 *  1. the ACTIVE session's currently selected model (session.list newest →
 *     session.models current) — the model the user is actually talking to;
 *  2. explicit row config (llmProvider / llmModel);
 *  3. first configured provider + its first model.
 * The session route is re-read on every call (30s floor cache) so switching
 * the model in the GUI is picked up live.
 */
let sessionRouteCache = { at: 0, route: null };
async function activeSessionRoute(webServer) {
  const now = Date.now();
  if (sessionRouteCache.route && now - sessionRouteCache.at < 30000) return sessionRouteCache.route;
  const list = await apiRpc(webServer, 'session.list', {});
  const items = (list && list.items || []).filter((s) => !s.origin);
  if (!items.length) return null;
  const newest = items.reduce((a, b) => (b.updatedAt > a.updatedAt ? b : a));
  const models = await apiRpc(webServer, 'session.models', { sessionId: newest.sessionId });
  const current = models && models.current;
  const route = current && current.provider && current.model
    ? { provider: current.provider, model: current.model, source: 'active-session' }
    : null;
  sessionRouteCache = { at: now, route };
  return route;
}

async function resolveLlmRoute(config, webServer) {
  // 1) active session's model, validated against registered providers
  if (webServer && typeof webServer.port === 'number') {
    try {
      const route = await activeSessionRoute(webServer);
      if (route && llmService.listProviders().some((p) => p.id === route.provider)) {
        return route;
      }
    } catch { /* fall through to config/default */ }
  }
  // 2) explicit config, 3) first provider/model
  const providers = llmService.listProviders();
  if (!providers.length) throw new Error('NO_PROVIDERS: this profile has no LLM provider configured');
  if (config.llmProvider && config.llmModel) {
    return { provider: config.llmProvider, model: config.llmModel, source: 'config' };
  }
  const providerId = config.llmProvider || providers[0].id;
  const provider = providers.find((p) => p.id === providerId);
  if (!provider) throw new Error('PROVIDER_NOT_FOUND: ' + providerId + ' (available: ' + providers.map((p) => p.id).join(', ') + ')');
  const models = await llmService.listModels(provider.id);
  if (!models.length) throw new Error('NO_MODELS: provider ' + provider.id + ' lists no models');
  let model = config.llmModel || models[0].id;
  if (!models.some((m) => m.id === model)) model = models[0].id;
  return { provider: provider.id, model, source: 'default' };
}

/** cases.json cache keyed by mtime so data edits are picked up live. */
let casesCache = { at: 0, path: '', cases: [] };
async function loadCases(dataRoot) {
  const path = join(dataRoot, 'cases.json');
  const info = await stat(path).catch(() => null);
  if (!info) throw new Error('CASES_MISSING: ' + path);
  if (casesCache.path === path && casesCache.at === info.mtimeMs) return casesCache.cases;
  const payload = JSON.parse(await readFile(path, 'utf8'));
  const cases = Array.isArray(payload.cases) ? payload.cases : [];
  casesCache = { at: info.mtimeMs, path, cases };
  return cases;
}

/** Compact one-line-per-case catalog for the ranking prompt. */
function buildCatalog(cases) {
  return cases.map((c) => {
    const tags = (c.styles || []).concat(c.scenes || []).join('/');
    const prev = String(c.promptPreview || c.prompt || '').replace(/\s+/g, ' ').slice(0, 160);
    return c.id + ' | ' + String(c.title || '').slice(0, 60) + ' | ' + (c.category || '') + ' | ' + tags + ' | ' + prev;
  }).join('\n');
}

/** Tolerant JSON-array-of-ints extraction from model text. */
function parseIdList(text) {
  const s = text.indexOf('[');
  const e = text.lastIndexOf(']');
  if (s === -1 || e <= s) return [];
  let arr;
  try { arr = JSON.parse(text.slice(s, e + 1)); } catch { return []; }
  if (!Array.isArray(arr)) return [];
  return arr.map((v) => Number(v)).filter(Number.isInteger);
}

async function handleSmartSearch(req, res, config, dataRoot, webServer) {
  const send = (status, payload) => {
    const body = JSON.stringify(payload);
    res.writeHead(status, { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', 'content-length': Buffer.byteLength(body) });
    res.end(body);
  };
  if (req.method !== 'POST') { send(405, { ok: false, error: 'METHOD_NOT_ALLOWED' }); return; }
  if (!sameOrigin(req)) { send(403, { ok: false, error: 'CROSS_ORIGIN_BLOCKED' }); return; }
  if (!llmService) { send(503, { ok: false, error: 'LLM_UNAVAILABLE: this profile carries no llm service' }); return; }
  let body;
  try { body = await readJsonBody(req); } catch (e) { send(400, { ok: false, error: String(e?.message || e) }); return; }
  const query = typeof body.query === 'string' ? body.query.trim() : '';
  if (!query) { send(400, { ok: false, error: 'QUERY_REQUIRED' }); return; }
  if (query.length > 500) { send(413, { ok: false, error: 'QUERY_TOO_LONG' }); return; }

  const cacheKey = query.toLowerCase();
  const cached = smartCache.get(cacheKey);
  if (cached) { send(200, { ...cached, cached: true }); return; }

  let route;
  try { route = await resolveLlmRoute(config, webServer); } catch (e) { send(503, { ok: false, error: String(e?.message || e) }); return; }

  let cases;
  try { cases = await loadCases(dataRoot); } catch (e) { send(500, { ok: false, error: String(e?.message || e) }); return; }

  const system = [
    'You are a semantic search filter over an image-generation prompt case library.',
    'Each line is one case: "id | title | category | styles/scenes | prompt preview".',
    'Given the user query, select the cases MOST relevant to its meaning (not just literal',
    'word matches: understand intent, subject, style, scene, technique).',
    'Reply with ONLY a JSON array of case ids, best match first, at most ' + SMART_MAX_IDS + ' ids.',
    'Reply [] when nothing is relevant. No prose, no explanations.'
  ].join(' ');
  const user = [
    'Case library (' + cases.length + ' cases):',
    buildCatalog(cases),
    '',
    'User query: ' + query
  ].join('\n');

  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), SMART_TIMEOUT_MS);
  let text;
  try {
    text = await llmComplete({
      provider: route.provider,
      model: route.model,
      system,
      messages: [llmUserMessage(user)],
      // Reasoning-capable models spend output budget on thinking before the
      // answer: 600 tokens starved them to empty text; 4096 leaves ample room.
      maxTokens: 4096,
      temperature: 0,
      purpose: 'image-gallery-smart-search',
      signal: ctrl.signal
    });
  } catch (e) {
    clearTimeout(timer);
    send(502, { ok: false, error: 'SMART_SEARCH_FAILED: ' + String(e?.message || e) });
    return;
  }
  clearTimeout(timer);

  const valid = new Set(cases.map((c) => c.id));
  const ids = parseIdList(text).filter((id) => valid.has(id)).slice(0, SMART_MAX_IDS);
  const result = {
    ok: true,
    query,
    ids,
    provider: route.provider,
    model: route.model,
    routeSource: route.source || 'default',
    rawTail: ids.length ? undefined : String(text || '').trim().slice(0, 200)
  };
  if (smartCache.size >= 32) smartCache.delete(smartCache.keys().next().value);
  smartCache.set(cacheKey, result);
  send(200, result);
}

/** Same-origin gate for mutating endpoints: browsers attach Sec-Fetch-Site and
 *  Origin to any cross-site POST (fetch no-cors included); header-less local
 *  clients (curl, tests) remain allowed. */
function sameOrigin(req) {
  const fetchSite = req.headers['sec-fetch-site'];
  if (fetchSite && fetchSite !== 'same-origin' && fetchSite !== 'none') return false;
  const origin = req.headers.origin;
  if (origin) {
    const host = req.headers.host;
    if (!host || (origin !== 'http://' + host && origin !== 'https://' + host)) return false;
  }
  return true;
}

async function handleGenerate(req, res) {
  const send = (status, payload) => {
    const body = JSON.stringify(payload);
    res.writeHead(status, {
      'content-type': 'application/json; charset=utf-8',
      'cache-control': 'no-store',
      'content-length': Buffer.byteLength(body)
    });
    res.end(body);
  };
  if (req.method !== 'POST') {
    send(405, { ok: false, error: 'METHOD_NOT_ALLOWED' });
    return;
  }
  if (!sameOrigin(req)) {
    send(403, { ok: false, error: 'CROSS_ORIGIN_BLOCKED' });
    return;
  }
  let body;
  try {
    body = await readJsonBody(req);
  } catch (e) {
    send(400, { ok: false, error: String(e?.message || e) });
    return;
  }
  const prompt = typeof body.prompt === 'string' ? body.prompt.trim() : '';
  if (!prompt) {
    send(400, { ok: false, error: 'PROMPT_REQUIRED' });
    return;
  }
  if (prompt.length > PROMPT_LIMIT) {
    send(413, { ok: false, error: 'PROMPT_TOO_LONG' });
    return;
  }
  if (pendingGenerations >= MAX_PENDING) {
    send(503, { ok: false, error: 'QUEUE_FULL' });
    return;
  }
  pendingGenerations++;
  let result;
  try {
    const job = generateChain.then(() => runDraw(prompt));
    generateChain = job.catch(() => {});
    result = await job;
  } finally {
    pendingGenerations--;
  }
  send(result.ok ? 200 : 502, result);
}

/** Normalize the sub-path under ROUTE; '' for the index, null to reject. */
function normalizeRel(raw) {
  let rel = raw.split('\\').join('/');
  if (rel === '/' || rel === '') return '';
  while (rel.startsWith('/')) rel = rel.slice(1);
  if (rel.split('/').some((part) => part === '..' || part === '.' || part === '')) return null;
  return rel;
}
