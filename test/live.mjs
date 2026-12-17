// Smoke test against the live API: node test/live.mjs  (HEMPIN_API_URL to point elsewhere)
import { run } from '../bin/hempin.mjs';
const cases = [
  [['companies', 'insulation', '--country', 'FR', '--limit', '2'], 0, /hemp companies match/],
  [['company', 'isohemp'], 0, /IsoHemp/],
  [['company-tenders', 'isohemp'], 0, /./],
  [['tenders', '--limit', '2'], 0, /./],
  [['law', 'fr'], 0, /France/],
  [['term', 'hempcrete'], 0, /Hempcrete/],
  [['events', '--limit', '1'], 0, /./],
  [['cea', '--type', 'building'], 0, /Circular Economy Act/],
  [['term', 'zz-no-such-word'], 1, null],
];
let bad = 0;
for (const [argv, want, re] of cases) {
  let out = '';
  const code = await run(argv, { write: (s) => (out += s), error: (s) => (out += s) });
  const ok = code === want && (!re || re.test(out));
  if (!ok) bad++;
  console.log(`${ok ? 'ok  ' : 'FAIL'} hempin ${argv.join(' ')} -> exit ${code}`);
}
process.exitCode = bad ? 1 : 0;
