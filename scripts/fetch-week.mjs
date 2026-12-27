// Finds the video-editing questions, saves the raw answers to data/raw/ (never committed)
// and writes the public counts to data/week.json. Stops when a result is not from the latest finished week.
// Run: npm run fetch        Needs GENRANK_API_KEY in .env.
import { get, save } from './lib/api.mjs';
import { existsSync, readFileSync, writeFileSync } from 'node:fs';
import { week, remember } from './lib/week.mjs';
const runs = await get('/runs?language=ko'); save('runs', runs);
const done = runs.runs.filter(r => r.status === 'completed' && r.scope === 'national').map(r => r.week_start).sort().at(-1);
const cats = await get('/categories?language=ko&q=' + encodeURIComponent('영상 편집')); save('categories', cats);
const hit = cats.categories.filter(c => /영상\s*편집/.test(c.name_ko || ''));
const use = (hit.length ? hit : cats.categories).slice(0, 3), qs = new Map();
for (const c of use) for (const q of (await get(`/categories/${c.key}/questions?language=ko&limit=200`)).questions) if (q.status === 'active' && !q.region_id) qs.set(q.slug, q);
const all = [...qs.values()]; save('questions', all);
console.log('questions', all.length); for (const q of all) console.log(' ', q.slug, '|', q.text);
const list = all.slice(0, 50);
if (!list.length) throw new Error('no video-editing questions found; look at data/raw/categories.json');
const res = await get('/questions/results?language=ko&slugs=' + list.map(q => q.slug).join(',')); save('results', res);
const got = new Set(res.results.map(r => r.question.slug)), gone = list.filter(q => !got.has(q.slug));
if (gone.length) throw new Error(`${gone.length} questions came back without results; data/week.json was not changed`);
const late = res.results.filter(r => r.week_start !== done);
if (late.length) throw new Error(`${late.length} results are not from ${done}; data/week.json was not changed`);
const out = week(res, JSON.parse(readFileSync('data/tools.json', 'utf8')).tools);
const old = existsSync('data/week.json') ? JSON.parse(readFileSync('data/week.json', 'utf8')) : null;
if (old) out.last = old.week_start === out.week_start ? old.last : remember(old);
writeFileSync('data/week.json', JSON.stringify(out, null, 1) + '\n');
console.log('week', out.week_start, '| questions', out.questions.length, '| answers', out.answers, '| tools', out.tools.length);
