import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { week, link, byTry, devices, DEVICE, moved, remember, said, quiet, heard } from '../scripts/lib/week.mjs';
const A = { id: 'a', name: '가 도구' }, B = { id: 'b', name: '나 도구' };
const ans = (entities, o = {}) => ({ status: 'ok', week_start: '2026-01-04', entities, response_text: 'SECRET', ...o });
const bulk = (responses, w = '2026-01-04') => ({ results: [{ week_start: w, question: { slug: 'q-1', text: '질문', categories: ['cat'] },
  entities: [{ ...A, slug: '가-도구' }, { ...B, slug: 'b' }], responses }] });
test('counts an answer once per tool and sorts by count', () => {
  const q = week(bulk([ans([A, A, B]), ans([B])])).questions[0];
  assert.deepEqual(q.tools.map(t => [t.name, t.answers]), [['나 도구', 2], ['가 도구', 1]]); assert.equal(q.answers, 2);
});
test('skips failed answers and answers of another week', () => {
  const q = week(bulk([ans([A]), ans([A], { status: 'error' }), ans([A], { week_start: '2025-12-28' })])).questions[0];
  assert.equal(q.answers, 1); assert.equal(q.tools[0].answers, 1);
});
test('never carries answer text', () => assert.ok(!JSON.stringify(week(bulk([ans([A])]))).includes('SECRET')));
test('stops when weeks are mixed', () => assert.throws(() => week({ results: [...bulk([]).results, ...bulk([], '2026-01-11').results] })));
test('builds GenRank page links', () => assert.equal(link('e', '필모라'), 'https://www.genrank.com/ko-kr/e/' + encodeURIComponent('필모라')));

test('merges spellings of one tool and still counts an answer once', () => {
  const w = week(bulk([ans([A, B]), ans([B])]), [{ slug: 't', name: '도구', genrank: ['가 도구', '나 도구'] }]);
  assert.deepEqual(w.tools.map(t => [t.name, t.guide, t.answers]), [['도구', 't', 2]]);
  assert.equal(w.questions[0].tools[0].url, link('e', '가-도구'));
});
test('tries clear guides first and tools with a stated watermark last', () => {
  const g = [{ slug: 'y', mark: 'yes' }, { slug: 'n', mark: 'no' }, { slug: 'u', mark: 'unclear' }];
  assert.deepEqual(byTry([{ guide: 'y', answers: 6 }, { guide: null, answers: 5 }, { guide: 'u', answers: 1 }, { guide: 'n', answers: 1 }], g).map(t => t.guide), ['n', 'u', null, 'y']);
});
test('every guide says which devices it runs on and where that was read', () => {
  const { tools, onChecked } = JSON.parse(readFileSync('data/tools.json', 'utf8'));
  assert.match(onChecked, /^\d{4}-\d\d-\d\d$/);
  for (const t of tools) { assert.ok(t.on.length && t.on.every(k => DEVICE[k]), t.slug); assert.match(t.onSource, /^https:/, t.slug); }
  assert.equal(devices({ on: ['mac', 'ios'] }), '맥, 아이폰');
});

test('says what changed since last week, only when both weeks hold as many answers', () => {
  const w = { week_start: '2026-01-11', answers: 6, tools: [{ name: '가', answers: 5 }, { name: '나', answers: 3 }], last: { week_start: '2026-01-04', answers: 6, tools: { 가: 1, 나: 2, 다: 2 } } };
  assert.deepEqual(moved(w).map(m => [m.name, m.was, m.now]), [['가', 1, 5], ['다', 2, 0]]);
  assert.deepEqual(moved({ ...w, last: { ...w.last, answers: 5 } }), []); assert.deepEqual(moved({ ...w, last: undefined }), []);
  assert.deepEqual(remember(w), { week_start: '2026-01-11', answers: 6, tools: { 가: 5, 나: 3 } });
});
test('counts what the answers said, and never shows a reading of another week', () => {
  const w = { week_start: '2026-01-11', tools: [{ guide: 't', answers: 4 }] }, s = { week: '2026-01-11', rows: [['t', 'q', 'a', 'no'], ['t', 'q', 'b', 'yes'], ['x', 'q', 'a', 'may']] }, r = said('t', s, w);
  assert.deepEqual([r.no, r.yes, r.may, r.spoke, r.silent, r.split], [1, 1, 0, 2, 2, true]);
  assert.equal(said('t', { ...s, week: '2026-01-04' }, w), null);
});
test('the published readings are from the published week and fit its counts', () => {
  const s = JSON.parse(readFileSync('data/ai-says.json', 'utf8')), w = JSON.parse(readFileSync('data/week.json', 'utf8'));
  if (s.week === w.week_start) for (const slug of new Set(s.rows.map(r => r[0]))) assert.ok(said(slug, s, w).silent >= 0, slug);
  assert.ok(s.rows.every(r => r.length === 4)); // slugs and one word only, never answer text
});
test('points at an app only when its own page states a watermark and most answers leave that out', () => {
  const w = { week_start: 'a', tools: [{ guide: 't', answers: 4 }, { guide: 'u', answers: 9 }] }, g = { slug: 't', mark: 'yes', level: 'stated' }, s = { week: 'a', rows: [['t', 'q', 'a', 'yes']], paid: [['t', 'q', 'b']] };
  const x = quiet([g, { slug: 'u', mark: 'yes', level: 'inferred' }], s, w);
  assert.deepEqual([x.t.slug, x.r.named, x.r.silent, x.r.paid], ['t', 4, 3, 1]);
  assert.equal(quiet([g], { ...s, rows: ['a', 'b'].map(a => ['t', 'q', a, 'yes']) }, w), null); // half said it
  assert.equal(quiet([{ ...g, mark: 'no' }], s, w), null); assert.equal(quiet([{ ...g, paid: 'x' }], s, w), null); assert.equal(quiet([g], { ...s, week: 'b' }, w), null);
});
test('the result screen tells what the answers left out only when most of them did', () => {
  const w = { week_start: 'a', tools: [{ guide: 't', answers: 4, url: 'https://g/t' }, { guide: 'n', answers: 4 }] }, s = { week: 'a', rows: [['t', 'q', 'a', 'may']] };
  assert.deepEqual(heard('t', s, w), { named: 4, silent: 3, url: 'https://g/t' });
  assert.equal(heard('t', { ...s, rows: ['a', 'b'].map(a => ['t', 'q', a, 'no']) }, w), null); // half said it
  assert.equal(heard('n', s, w), null); // no GenRank.com page to point at
  assert.equal(heard('x', s, w), null); assert.equal(heard('t', { ...s, week: 'b' }, w), null); // not named, or read from another week
});
