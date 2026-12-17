// Every French hemp insulation company, page by page. Node 18+, no dependencies.
const API = 'https://hempin.org/api/v1';

let cursor = null;
const names = [];
do {
  const url = new URL(`${API}/companies`);
  url.searchParams.set('query', 'insulation');
  url.searchParams.set('country', 'FR');
  url.searchParams.set('limit', '20');
  if (cursor) url.searchParams.set('cursor', cursor);

  const res = await fetch(url, { headers: { accept: 'application/json' } });
  if (res.status === 429) {
    // 60 requests a minute: wait as long as the API says, then ask again.
    await new Promise((r) => setTimeout(r, Number(res.headers.get('retry-after') ?? 60) * 1000));
    continue;
  }
  const body = await res.json();
  if (!res.ok) throw new Error(body.error?.message ?? `HTTP ${res.status}`);

  for (const c of body.data.companies) names.push(c.name);
  cursor = body.next_cursor;
} while (cursor);

console.log(`${names.length} companies:`, names.join(', '));
