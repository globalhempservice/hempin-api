#!/usr/bin/env node
// hempin: the Hemp'in API from your terminal. No dependencies, Node 18+.
// Reads the same public, read-only data as https://hempin.org/developers.

const VERSION = '0.1.0';
const BASE = (process.env.HEMPIN_API_URL || 'https://hempin.org').replace(/\/+$/, '');

const HELP = `hempin ${VERSION}: industrial hemp facts from hempin.org

Usage
  hempin companies [words] [--country FR] [--category insulation]   search companies
  hempin company <slug>                                              one company
  hempin company-tenders <slug>                                      tenders that fit a company
  hempin tenders [--country FR] [--topic construction]               open public tenders
  hempin law <country>                                               hemp law in a country (FR, Canada...)
  hempin term <word>                                                 encyclopedia definition
  hempin events [--country FR]                                       upcoming events
  hempin cea [words] [--type building]                               EU Circular Economy Act for hemp

Options
  --limit N      how many results (list commands)
  --cursor C     next page (the cursor printed after a list)
  --json         print the raw JSON data instead of text
  --version, --help

Topics: construction insulation textile bedding food agriculture research
Types:  processor textile packaged building marketplace grower
No key or account needed. Data: https://hempin.org  Docs: https://hempin.org/developers`;

// command -> [path builder, positional name, allowed flags]
const COMMANDS = {
  companies: { path: () => '/api/v1/companies', words: 'query', flags: ['country', 'category', 'limit', 'cursor'] },
  company: { path: (a) => `/api/v1/companies/${enc(a)}`, needs: 'slug', flags: [] },
  'company-tenders': { path: (a) => `/api/v1/companies/${enc(a)}/tenders`, needs: 'slug', flags: [] },
  tenders: { path: () => '/api/v1/tenders', flags: ['country', 'topic', 'limit', 'cursor'] },
  law: { path: (a) => `/api/v1/countries/${enc(a)}`, needs: 'country', flags: [] },
  term: { path: (a) => `/api/v1/terms/${enc(a)}`, needs: 'word', flags: [] },
  events: { path: () => '/api/v1/events', flags: ['country', 'limit', 'cursor'] },
  cea: { path: () => '/api/v1/circular-economy-act', words: 'query', flags: ['type'], rename: { type: 'company_type' } },
};

function enc(s) { return encodeURIComponent(String(s)); }

export function parse(argv) {
  const out = { cmd: null, words: [], flags: {}, json: false };
  for (let i = 0; i < argv.length; i++) {
    const a = argv[i];
    if (a === '--json') out.json = true;
    else if (a === '--help' || a === '-h') out.help = true;
    else if (a === '--version' || a === '-v') out.version = true;
    else if (a.startsWith('--')) {
      const eq = a.indexOf('=');
      const key = eq > 0 ? a.slice(2, eq) : a.slice(2);
      const val = eq > 0 ? a.slice(eq + 1) : argv[++i];
      if (val === undefined || val.startsWith('--')) throw usage(`--${key} needs a value`);
      out.flags[key] = val;
    } else if (!out.cmd) out.cmd = a;
    else out.words.push(a);
  }
  return out;
}

function usage(msg) { const e = new Error(msg); e.usage = true; return e; }

export function buildUrl(p, base = BASE) {
  const spec = COMMANDS[p.cmd];
  if (!spec) throw usage(`unknown command "${p.cmd}"`);
  for (const k of Object.keys(p.flags)) {
    if (!spec.flags.includes(k)) throw usage(`"${p.cmd}" does not take --${k}`);
  }
  let path;
  if (spec.needs) {
    const v = p.words.join(' ').trim();
    if (!v) throw usage(`"${p.cmd}" needs a ${spec.needs}`);
    path = spec.path(v);
  } else {
    if (p.words.length && !spec.words) throw usage(`"${p.cmd}" takes no words, use options`);
    path = spec.path();
  }
  const u = new URL(base + path);
  if (spec.words && p.words.length) u.searchParams.set(spec.words, p.words.join(' '));
  for (const [k, v] of Object.entries(p.flags)) u.searchParams.set(spec.rename?.[k] || k, v);
  return u.toString();
}

export async function run(argv, { fetchImpl = fetch, base = BASE, write = (s) => process.stdout.write(s), error = (s) => process.stderr.write(s) } = {}) {
  let p;
  try { p = parse(argv); } catch (e) { error(`hempin: ${e.message}\nTry: hempin --help\n`); return 2; }
  if (p.version) { write(VERSION + '\n'); return 0; }
  if (p.help || !p.cmd || p.cmd === 'help') { write(HELP + '\n'); return 0; }
  let url;
  try { url = buildUrl(p, base); } catch (e) { error(`hempin: ${e.message}\nTry: hempin --help\n`); return 2; }

  let res, body;
  try {
    res = await fetchImpl(url, { headers: { accept: 'application/json', 'user-agent': `hempin-cli/${VERSION}` } });
    body = await res.json();
  } catch (e) {
    error(`hempin: could not reach ${base} (${e.message})\n`);
    return 1;
  }
  if (!res.ok) {
    const err = body?.error || {};
    error(`hempin: ${err.message || `HTTP ${res.status}`}${err.hint ? `\n${err.hint}` : ''}\n`);
    if (res.status === 429) {
      const wait = res.headers.get('retry-after');
      if (wait) error(`Try again in ${wait} s.\n`);
    }
    return 1;
  }
  if (p.json) write(JSON.stringify(body, null, 2) + '\n');
  else {
    write((body.summary || JSON.stringify(body.data, null, 2)).trim() + '\n');
    if (body.next_cursor) {
      const rest = argv.filter((a, i) => a !== '--cursor' && argv[i - 1] !== '--cursor' && !a.startsWith('--cursor='));
      write(`\nMore: hempin ${rest.join(' ')} --cursor ${body.next_cursor}\n`);
    }
  }
  return 0;
}

import { realpathSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

function isMain() {
  try { return import.meta.url === pathToFileURL(realpathSync(process.argv[1])).href; } catch { return false; }
}
if (isMain()) {
  run(process.argv.slice(2)).then((code) => { process.exitCode = code; });
}
