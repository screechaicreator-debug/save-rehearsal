// Checks data/ai-says.json (what a person read in the AI answers) against the saved raw answers.
// Every row must point at a real answer that names the tool and talks about watermarks. Lists answers nobody has sorted yet.
// Run: npm run says        Needs data/raw/results.json (npm run fetch).
import { readFileSync } from 'node:fs';
const J = p => JSON.parse(readFileSync(p, 'utf8'));
const says = J('data/ai-says.json'), { tools } = J('data/tools.json'), raw = J('data/raw/results.json').results, bad = [], seen = new Set();
if (raw[0].week_start !== says.week) bad.push(`answers are from ${raw[0].week_start}, ai-says.json is from ${says.week}: read the new answers`);
const MARK = /워터마크|watermark|로고/i;
for (const [slug, q, ai, v] of says.rows) {
  const at = [slug, q, ai].join(' | '), t = tools.find(t => t.slug === slug), x = raw.find(r => r.question.slug === q)?.responses.find(r => r.model_id === ai && r.status === 'ok');
  if (seen.has(at)) bad.push('twice: ' + at); seen.add(at);
  if (!['no', 'yes', 'may'].includes(v)) bad.push('unknown value: ' + at);
  if (!x) bad.push('no such answer: ' + at);
  else if (!x.entities.some(e => t.genrank.includes(e.name))) bad.push('answer does not name the tool: ' + at);
  else if (!MARK.test(x.response_text)) bad.push('answer says nothing about watermarks: ' + at);
}
for (const r of raw) for (const x of r.responses) if (x.status === 'ok' && MARK.test(x.response_text) && !says.rows.some(s => s[1] === r.question.slug && s[2] === x.model_id)) console.log('mentions watermarks, not sorted to a tool in the guide:', r.question.slug, '|', x.model_id);
for (const [slug, q, ai] of says.paid || []) { // answers that name a price but say nothing about the watermark
  const at = 'paid: ' + [slug, q, ai].join(' | '), t = tools.find(t => t.slug === slug), x = raw.find(r => r.question.slug === q)?.responses.find(r => r.model_id === ai && r.status === 'ok');
  if (seen.has(at)) bad.push('twice: ' + at); seen.add(at);
  if (says.rows.some(r => r[0] === slug && r[1] === q && r[2] === ai)) bad.push('already sorted as saying it: ' + at);
  if (!x || !x.entities.some(e => t.genrank.includes(e.name))) bad.push('no such answer: ' + at);
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
console.log('ok', says.rows.length, 'rows match the answers of', says.week);
