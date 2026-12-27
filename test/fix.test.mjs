import test from 'node:test'; import assert from 'node:assert/strict'; import { readFileSync } from 'node:fs';
import { fixHtml } from '../src/fix.js';
const { tools } = JSON.parse(readFileSync('data/tools.json', 'utf8')), esc = s => String(s).replace(/</g, '&lt;');
test('every written fix has steps, a source and the day it was read', () => {
  for (const t of tools.filter(t => t.fix)) { const f = t.fix; assert.ok(f.steps.length >= 2 && f.title && f.note, t.slug); assert.match(f.source, /^https:\/\//); assert.match(f.read, /^\d{4}-\d\d-\d\d$/); assert.equal(typeof f.free, 'boolean'); }
});
test('apps that say free videos carry a watermark never get a free way', () => { for (const t of tools.filter(t => t.mark === 'yes')) assert.equal(t.fix?.free, false, t.slug); });
test('without an official page the steps are marked as ours', () => { for (const t of [undefined, ...tools.filter(t => !t.fix)]) assert.match(fixHtml(t, esc), /공식 안내가 아니에요/); });
test('an official fix links its page', () => { const t = tools.find(t => t.slug === 'capcut'); assert.ok(fixHtml(t, esc).includes(t.fix.source)); });
