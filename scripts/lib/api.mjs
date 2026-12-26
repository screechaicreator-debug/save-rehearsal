// Small GenRank API client: one request every 7 s, waits when told to, never prints the key.
import { mkdirSync, writeFileSync } from 'node:fs';
const key = process.env.GENRANK_API_KEY;
if (!key) { console.error('GENRANK_API_KEY is empty. Put the key in .env (not in chat, not in the repository).'); process.exit(1); }
const BASE = 'https://www.genrank.com/api/v2', wait = ms => new Promise(r => setTimeout(r, ms));
export async function get(path) {
  for (let i = 0; i < 3; i++) {
    const r = await fetch(BASE + path, { headers: { authorization: 'Bearer ' + key } });
    if (r.ok) { console.log('ok', path.split('?')[0], '| left today', r.headers.get('x-quota-remaining')); await wait(7000); return r.json(); }
    const e = await r.json().catch(() => ({}));
    if ((r.status === 429 || r.status === 503) && e.code !== 'QUOTA_EXCEEDED' && i < 2) { await wait((+r.headers.get('retry-after') || 60) * 1000 + 1000); continue; }
    throw new Error(`${r.status} ${e.code || ''} ${path.split('?')[0]}`);
  }
}
export const save = (n, d) => { mkdirSync('data/raw', { recursive: true }); writeFileSync(`data/raw/${n}.json`, JSON.stringify(d, null, 1)); };
