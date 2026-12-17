import { test } from 'node:test';
import assert from 'node:assert/strict';
import { parse, buildUrl, run } from '../bin/hempin.mjs';

const B = 'https://example.test';

function fakeFetch(status, body, headers = {}) {
  const calls = [];
  const f = async (url, init) => {
    calls.push({ url, init });
    return { ok: status < 400, status, json: async () => body, headers: new Headers(headers) };
  };
  f.calls = calls;
  return f;
}

async function capture(argv, fetchImpl) {
  let out = '', err = '';
  const code = await run(argv, { fetchImpl, base: B, write: (s) => (out += s), error: (s) => (err += s) });
  return { code, out, err };
}

test('builds every route', () => {
  const u = (a) => buildUrl(parse(a), B);
  assert.equal(u(['companies', 'hemp', 'blocks', '--country', 'FR']), `${B}/api/v1/companies?query=hemp+blocks&country=FR`);
  assert.equal(u(['company', 'isohemp']), `${B}/api/v1/companies/isohemp`);
  assert.equal(u(['company-tenders', 'isohemp']), `${B}/api/v1/companies/isohemp/tenders`);
  assert.equal(u(['tenders', '--topic=construction', '--limit', '5']), `${B}/api/v1/tenders?topic=construction&limit=5`);
  assert.equal(u(['law', 'United', 'Kingdom']), `${B}/api/v1/countries/United%20Kingdom`);
  assert.equal(u(['term', 'hempcrete']), `${B}/api/v1/terms/hempcrete`);
  assert.equal(u(['events', '--cursor', 'bzoy']), `${B}/api/v1/events?cursor=bzoy`);
  assert.equal(u(['cea', 'shives', '--type', 'processor']), `${B}/api/v1/circular-economy-act?query=shives&company_type=processor`);
});

test('refuses bad usage with exit 2 and no request', async () => {
  for (const argv of [['nope'], ['company'], ['tenders', '--bogus', '1'], ['tenders', 'words'], ['law', '--country']]) {
    const f = fakeFetch(200, {});
    const r = await capture(argv, f);
    assert.equal(r.code, 2, argv.join(' '));
    assert.equal(f.calls.length, 0);
    assert.match(r.err, /hempin --help/);
  }
});

test('prints the summary and the next page command', async () => {
  const f = fakeFetch(200, { summary: '2 companies', data: [], next_cursor: 'bzoy' });
  const r = await capture(['companies', 'insulation', '--limit', '2', '--cursor', 'bzoa'], f);
  assert.equal(r.code, 0);
  assert.match(r.out, /^2 companies\n/);
  assert.match(r.out, /More: hempin companies insulation --limit 2 --cursor bzoy\n$/);
  assert.equal(f.calls[0].init.headers['user-agent'], 'hempin-cli/0.1.0');
});

test('--json prints the raw body', async () => {
  const body = { summary: 's', data: { name: 'IsoHemp' } };
  const r = await capture(['company', 'isohemp', '--json'], fakeFetch(200, body));
  assert.deepEqual(JSON.parse(r.out), body);
});

test('API errors exit 1 with the message and hint', async () => {
  const r = await capture(['term', 'zzz'], fakeFetch(404, { error: { code: 'not_found', message: 'No entry', hint: 'Try a list route' } }));
  assert.equal(r.code, 1);
  assert.equal(r.err, 'hempin: No entry\nTry a list route\n');
});

test('rate limit tells when to retry', async () => {
  const r = await capture(['events'], fakeFetch(429, { error: { message: 'Too many requests' } }, { 'retry-after': '12' }));
  assert.equal(r.code, 1);
  assert.match(r.err, /Try again in 12 s/);
});

test('network failure exits 1', async () => {
  const r = await capture(['events'], async () => { throw new Error('offline'); });
  assert.equal(r.code, 1);
  assert.match(r.err, /could not reach/);
});

test('help and version', async () => {
  assert.match((await capture([], fakeFetch(200, {}))).out, /^hempin 0\.1\.0/);
  assert.equal((await capture(['--version'], fakeFetch(200, {}))).out, '0.1.0\n');
});
