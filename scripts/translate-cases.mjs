#!/usr/bin/env node
/**
 * translate-cases.mjs — batch-translate every case prompt in cases.json into
 * Simplified Chinese through the local ollama server, writing
 * cases_with_trans.json (same envelope + prompt_zh on each case).
 *
 * Standalone: no dependencies beyond Node >= 18 (built-in fetch).
 *
 * Usage:
 *   node scripts/translate-cases.mjs                       # all pending cases
 *   node scripts/translate-cases.mjs --limit 5             # first 5 pending
 *   node scripts/translate-cases.mjs --only 532,17         # specific case ids
 *   node scripts/translate-cases.mjs --force               # retranslate everything
 *   node scripts/translate-cases.mjs --model qwen3.8:huihui --ctx 8192
 *
 * Resume: an existing cases_with_trans.json is loaded and every case that
 * already carries a non-empty prompt_zh is skipped, so the run can be
 * interrupted (Ctrl-C) and continued at any time. Progress is flushed every
 * --flush cases (default 5) and on exit, via an atomic tmp+rename write.
 *
 * Sanity gate per translation: the result must contain a meaningful share of
 * CJK characters (guards against the model echoing the English input); a
 * failing result is retried --retries times, then left empty for the next run.
 */
import { readFile, writeFile, rename } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const ROOT = dirname(dirname(fileURLToPath(import.meta.url)));

// ── args ────────────────────────────────────────────────────────────────────
function parseArgs(argv) {
  const out = {};
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    const next = () => argv[++i];
    if (a === '--in') out.inPath = resolve(next());
    else if (a === '--out') out.outPath = resolve(next());
    else if (a === '--model') out.model = next();
    else if (a === '--host') out.host = next();
    else if (a === '--limit') out.limit = Number(next());
    else if (a === '--only') out.only = String(next()).split(',').map((s) => Number(s.trim())).filter(Number.isInteger);
    else if (a === '--force') out.force = true;
    else if (a === '--ctx') out.ctx = Number(next());
    else if (a === '--flush') out.flushEvery = Number(next());
    else if (a === '--timeout-ms') out.timeoutMs = Number(next());
    else if (a === '--retries') out.retries = Number(next());
    else if (a === '-h' || a === '--help') { out.help = true; }
    else { console.error('unknown argument: ' + a); process.exit(2); }
  }
  return out;
}
const args = parseArgs(process.argv.slice(2));
if (args.help) {
  console.log('node scripts/translate-cases.mjs [--in cases.json] [--out cases_with_trans.json] [--model NAME] [--host URL] [--limit N] [--only id,id] [--force] [--ctx N] [--flush N] [--timeout-ms N] [--retries N]');
  process.exit(0);
}

const IN_PATH = args.inPath || join(ROOT, 'src', 'awesome-gpt-image-2', 'data', 'cases.json');
const OUT_PATH = args.outPath || join(ROOT, 'src', 'awesome-gpt-image-2', 'data', 'cases_with_trans.json');
const HOST = (args.host || 'http://127.0.0.1:11434').replace(/\/+$/, '');
// ornith-1.5:35b first: fastest usable text model on this host (the qwen3.8
// builds error with "unknown renderer" on the installed ollama runtime).
const PREFERRED = ['ornith-1.5:35b', 'qwen3.8:huihui', 'qwen3.8:huihui-mtp', 'qwen3.8:27b-8bit', 'qwen3.8:huihui-mlx'];
const CTX = args.ctx || 8192;
const TIMEOUT_MS = args.timeoutMs || 10 * 60 * 1000;
const RETRIES = args.retries ?? 2;
const FLUSH_EVERY = args.flushEvery || 5;

// ── data ────────────────────────────────────────────────────────────────────
const payload = JSON.parse(await readFile(IN_PATH, 'utf8'));
const cases = Array.isArray(payload.cases) ? payload.cases : [];
if (!cases.length) { console.error('no cases in ' + IN_PATH); process.exit(1); }

for (const c of cases) {
  if (typeof c.prompt_zh !== 'string') c.prompt_zh = '';
}
if (existsSync(OUT_PATH)) {
  let prev = null;
  try { prev = JSON.parse(await readFile(OUT_PATH, 'utf8')); } catch { prev = null; }
  if (prev && Array.isArray(prev.cases)) {
    const byId = new Map(prev.cases.map((c) => [c.id, c]));
    let resumed = 0;
    for (const c of cases) {
      const old = byId.get(c.id);
      if (!c.prompt_zh && old && typeof old.prompt_zh === 'string' && old.prompt_zh) {
        c.prompt_zh = old.prompt_zh;
        resumed++;
      }
    }
    if (resumed) console.log('resumed ' + resumed + ' existing translations from ' + OUT_PATH);
  }
}

// ── model pick ──────────────────────────────────────────────────────────────
async function pickModel() {
  let names = [];
  try {
    const r = await fetch(HOST + '/api/tags', { signal: AbortSignal.timeout(8000) });
    const j = await r.json();
    names = (j.models || []).map((m) => m.name);
  } catch (e) {
    console.error('cannot reach ollama at ' + HOST + ' (' + (e.code || e.message) + ') — is it running?');
    process.exit(1);
  }
  const want = args.model || PREFERRED.find((p) => names.includes(p));
  if (want && names.includes(want)) return want;
  const fallback = names.find((n) => /^qwen/i.test(n)) || names[0];
  if (!fallback) { console.error('no models installed in ollama'); process.exit(1); }
  console.log('model ' + (want || PREFERRED[0]) + ' not installed; using ' + fallback);
  return fallback;
}
const MODEL = await pickModel();

// ── queue ───────────────────────────────────────────────────────────────────
let queue = cases.filter((c) => args.force || !c.prompt_zh);
if (args.only) queue = queue.filter((c) => args.only.includes(c.id));
if (args.limit) queue = queue.slice(0, args.limit);
console.log('model=' + MODEL + ' ctx=' + CTX + ' pending=' + queue.length + ' total=' + cases.length);
if (!queue.length) { console.log('nothing to do'); process.exit(0); }

// ── translation core ────────────────────────────────────────────────────────
const SYSTEM = [
  'You are a professional English-to-Simplified-Chinese translator for AI image-generation prompts.',
  'Translate the user text into natural, precise Simplified Chinese.',
  'Rules: preserve the full meaning without omissions; keep paragraph breaks and list structure;',
  'keep ratios, numbers, and technical tokens (e.g. 9:16, RGB, UI, logo, brand names like LIMORA) as-is;',
  'IMPORTANT: when the text contains BOTH a [中文] section and an [English] section, translate the COMPLETE text: first reproduce the [中文] section content, then translate the entire [English] section fully; never translate only one section;',
  'output ONLY the translated text - no preamble, no explanations, no quotes, no code fences.'
].join(' ');

// Markdown fence chars, built without literal backticks (template safety).
const FENCE = String.fromCharCode(96).repeat(3);
const FENCE_OPEN = new RegExp('^' + FENCE + '[a-z]*[ ]?[\\r\\n]?', 'i');
const FENCE_CLOSE = new RegExp('[\\r\\n]' + FENCE + '[ ]*$', 'i');
const THINK_BLOCK = new RegExp('<think>[\\s\\S]*?</think>', 'gi');
const LEAD_IN = new RegExp('^(以下|这是|翻译如下|译文如下|译文)[^\\n]{0,30}[:：][ ]?[\\r\\n]?');

function sanitize(text) {
  let t = String(text || '');
  t = t.replace(THINK_BLOCK, '');
  t = t.replace(FENCE_OPEN, '').replace(FENCE_CLOSE, '');
  t = t.replace(LEAD_IN, '');
  return t.trim();
}
function cjkRatio(t) {
  if (!t) return 0;
  const cjk = (t.match(/[\u4e00-\u9fff]/g) || []).length;
  return cjk / t.length;
}
// The reference length for the sanity gate: 161 prompts are bilingual
// ([中文]…[English]…); the [中文] half is a concise restatement, so a faithful
// translation of the [English] section alone is naturally much shorter than
// the whole prompt. Compare against the English section when present.
function gateReferenceLen(en) {
  const m = /\[English\]([\s\S]*)$/.exec(en || '');
  return (m ? m[1] : en || '').trim().length || (en || '').length;
}
function looksTranslated(zh, en) {
  const ref = gateReferenceLen(en);
  // proportional floor: short prompts legitimately translate to short zh;
  // clamp between 10 chars and the fixed 30-char floor for normal prompts.
  const minLen = Math.min(30, Math.max(10, Math.ceil(ref * 0.6)));
  if (!zh || zh.length < minLen) return false;
  if (ref && zh.length > ref * 2.5) return false;
  return cjkRatio(zh) >= 0.15;
}
async function translateOnce(prompt) {
  const ctrl = new AbortController();
  const timer = setTimeout(() => ctrl.abort(), TIMEOUT_MS);
  try {
    const r = await fetch(HOST + '/api/chat', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({
        model: MODEL,
        stream: false,
        messages: [
          { role: 'system', content: SYSTEM },
          { role: 'user', content: prompt }
        ],
        options: { temperature: 0.3, num_ctx: CTX, num_predict: -1 }
      }),
      signal: ctrl.signal
    });
    if (!r.ok) throw new Error('HTTP ' + r.status + ' ' + (await r.text()).slice(0, 200));
    const j = await r.json();
    return sanitize(j?.message?.content);
  } finally {
    clearTimeout(timer);
  }
}
async function translateWithRetry(prompt) {
  let lastErr = null;
  for (let attempt = 0; attempt <= RETRIES; attempt++) {
    try {
      const zh = await translateOnce(prompt);
      if (looksTranslated(zh, prompt)) return { zh, err: null };
      lastErr = new Error('sanity gate failed (len=' + zh.length + ' cjk=' + (cjkRatio(zh) * 100).toFixed(0) + '%)');
    } catch (e) {
      lastErr = e;
      if (String(e?.message).includes('abort')) lastErr = new Error('timeout after ' + TIMEOUT_MS + 'ms');
    }
    if (attempt < RETRIES) await new Promise((r) => setTimeout(r, 3000 * (attempt + 1)));
  }
  return { zh: '', err: lastErr };
}

// ── run loop with incremental flush ─────────────────────────────────────────
let stop = false;
process.on('SIGINT', () => { if (stop) process.exit(130); stop = true; console.log('\ninterrupted - flushing...'); });

let dirty = 0;
let done = 0, failed = [];
async function flush(final) {
  if (!dirty && !final) return;
  const body = JSON.stringify({ ...payload, cases }, null, 2) + '\n';
  const tmp = OUT_PATH + '.tmp';
  await writeFile(tmp, body, 'utf8');
  await rename(tmp, OUT_PATH);
  dirty = 0;
  if (final) console.log('written ' + OUT_PATH);
}

const t0 = Date.now();
for (const c of queue) {
  if (stop) break;
  const started = Date.now();
  const { zh, err } = await translateWithRetry(c.prompt);
  c.prompt_zh = zh;
  dirty++; done++;
  if (err) failed.push(c.id);
  const secs = ((Date.now() - started) / 1000).toFixed(1);
  console.log(
    '[' + done + '/' + queue.length + '] case ' + c.id + ' ' + c.prompt.length + '->' + zh.length + ' chars ' + secs + 's ' + (err ? 'FAIL(' + err.message.slice(0, 80) + ')' : 'ok')
  );
  if (dirty >= FLUSH_EVERY) await flush(false);
}
await flush(true);
const totalMin = ((Date.now() - t0) / 60000).toFixed(1);
console.log('done: ' + done + ' translated, ' + failed.length + ' failed, ' + totalMin + ' min');
if (failed.length) console.log('failed ids (will retry next run): ' + failed.join(','));
process.exit(failed.length && !stop ? 1 : 0);
