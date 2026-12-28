// Turns saved API results into the small public file the site is built from (data/week.json).
// Keeps question text, tool names, page links and our own counts. Never copies answer text or citations.
const SITE = 'https://www.genrank.com/ko-kr';
export const link = (kind, slug) => `${SITE}/${kind}/${encodeURIComponent(slug)}`; // q = question, c = category, e = brand

// known: [{ slug, name, genrank: [names used by GenRank] }]. Names of one tool are merged before counting.
export function week(bulk, known = []) {
  const weeks = [...new Set(bulk.results.map(r => r.week_start))];
  if (weeks.length !== 1) throw new Error('results mix weeks: ' + weeks.join(', '));
  const own = new Map(known.flatMap(t => t.genrank.map(n => [n, t])));
  const count = (map, answer, pages) => {
    const seen = new Map();
    for (const e of answer.entities || []) {
      const t = own.get(e.name), key = t ? t.slug : e.id;
      if (!seen.has(key) || (t && t.genrank[0] === e.name)) seen.set(key, { key, name: t ? t.name : e.name, guide: t ? t.slug : null, page: pages.get(e.id) || null });
    }
    for (const [key, s] of seen) {
      const row = map.get(key) || { name: s.name, guide: s.guide, answers: 0, url: null };
      row.answers++; row.url ||= s.page && link('e', s.page); map.set(key, row);
    }
  };
  const list = map => [...map.values()].sort((a, b) => b.answers - a.answers || a.name.localeCompare(b.name, 'ko'));
  const total = new Map(); let answers = 0;
  const questions = bulk.results.map(r => {
    const pages = new Map(r.entities.map(e => [e.id, e.slug]));
    // The preferred spelling's page wins, so links do not jump between spellings of one tool.
    for (const t of known) { const main = r.entities.find(e => e.name === t.genrank[0]); if (main) for (const e of r.entities) if (t.genrank.includes(e.name)) pages.set(e.id, main.slug); }
    const ok = r.responses.filter(x => x.status === 'ok' && x.week_start === r.week_start), tools = new Map();
    for (const x of ok) { count(tools, x, pages); count(total, x, pages); }
    answers += ok.length;
    return { slug: r.question.slug, text: r.question.text, url: link('q', r.question.slug), categories: (r.question.categories || []).map(c => link('c', c)), answers: ok.length, tools: list(tools) };
  });
  return { source: 'GenRank.com', week_start: weeks[0], answers, tools: list(total), questions };
}

// Devices a tool runs on, in plain words. Keys are the ones in data/tools.json.
export const DEVICE = { win: '윈도우', mac: '맥', ios: '아이폰', android: '안드로이드' };
export const devices = t => (t?.on || []).map(k => DEVICE[k]).join(', ');

// What to try first: guides that promise no watermark, then the unclear ones, then unread, then guides that say there is one.
const ORDER = { no: 0, unclear: 1, unstated: 1, unread: 2, yes: 3 };
export const markOf = (tool, guides) => guides.find(g => g.slug === tool.guide)?.mark || 'unread';
export const byTry = (tools, guides) => [...tools].sort((a, b) => ORDER[markOf(a, guides)] - ORDER[markOf(b, guides)] || b.answers - a.answers);

// Last week's counts, kept inside week.json so the site can show what changed.
export const remember = w => ({ week_start: w.week_start, answers: w.answers, tools: Object.fromEntries(w.tools.map(t => [t.name, t.answers])) });
// Tools named in at least two more or two fewer answers than the week before. Empty when the two weeks do not hold the same number of answers.
export function moved(w) {
  if (!w.last || w.last.answers !== w.answers) return [];
  const now = Object.fromEntries(w.tools.map(t => [t.name, t.answers])), names = new Set([...Object.keys(now), ...Object.keys(w.last.tools)]);
  return [...names].map(name => ({ name, was: w.last.tools[name] || 0, now: now[name] || 0 })).filter(m => Math.abs(m.now - m.was) >= 2)
    .sort((a, b) => Math.abs(b.now - b.was) - Math.abs(a.now - a.was) || b.now - a.now);
}

// What the AI answers said about one tool's watermark (data/ai-says.json, read answer by answer). null when that reading is from another week.
export const SAID = { no: '없다', yes: '있다', may: '그때그때 다르다' };
export function said(slug, says, w) {
  if (says.week !== w.week_start) return null;
  const rows = says.rows.filter(r => r[0] === slug), n = v => rows.filter(r => r[3] === v).length, named = w.tools.find(t => t.guide === slug)?.answers || 0;
  const c = { no: n('no'), yes: n('yes'), may: n('may') };
  const paid = (says.paid || []).filter(r => r[0] === slug).length; // answers that name a price but not the watermark
  return { ...c, named, paid, spoke: rows.length, silent: named - rows.length, split: [c.no, c.yes, c.may].filter(Boolean).length > 1, rows };
}
// For the result screen: how many answers named this app without a word about its watermark. null when that is not most of them.
export function heard(slug, says, w) {
  const r = said(slug, says, w), url = w.tools.find(t => t.guide === slug)?.url;
  return r && url && r.silent * 2 > r.named ? { named: r.named, silent: r.silent, url } : null;
}
// The app whose own page says free videos carry a watermark, while more than half of the answers naming it leave that out. Most answers left out first.
export const quiet = (tools, says, w) => tools.filter(t => t.mark === 'yes' && t.level === 'stated' && !t.paid).map(t => ({ t, r: said(t.slug, says, w) }))
  .filter(x => x.r && x.r.silent * 2 > x.r.named).sort((a, b) => b.r.silent - a.r.silent)[0] || null;
