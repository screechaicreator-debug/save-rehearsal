// Static site: every page's text is in its first HTML. Output: dist/
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { byTry, markOf } from './lib/week.mjs';
const SITE = (process.env.SITE_URL || 'http://localhost:5180').replace(/\/$/, ''); // public address, for share pictures and the sitemap
if (process.argv.includes('--release') && !/^https:\/\//.test(process.env.SITE_URL || '')) { console.error('SITE_URL must be the public https address for a release build.'); process.exit(1); }
const ROOT = process.env.SITE_ROOT || '/', NAME = '저장 리허설', TAG = '무료 편집 도구, 5초로 미리 저장해 보기';
const { tools, checked } = JSON.parse(readFileSync('data/tools.json', 'utf8'));
const week = JSON.parse(readFileSync('data/week.json', 'utf8'));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist', { recursive: true });
cpSync('static', 'dist', { recursive: true });
for (const f of ['style.css', 'app.js', 'analyze.js']) cpSync('src/' + f, 'dist/' + f);
const cards = [], urls = [];
function page(path, title, desc, body, script = '', card = title.split(' | ')[0]) {
  const og = `og/${path ? path.replace(/\/$/, '').replaceAll('/', '-') : 'home'}.png`; cards.push({ file: og, text: card }); urls.push(path);
  mkdirSync('dist/' + path, { recursive: true });
  writeFileSync(`dist/${path}index.html`, `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}/${path}"><link rel="canonical" href="${SITE}/${path}">
${existsSync('static/' + og) ? `<meta property="og:image" content="${SITE}/${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Cpath fill='%23808080' d='M0 0h16v9H0z'/%3E%3Cpath fill='%23fff' d='M5 3h6v3H5z'/%3E%3C/svg%3E">
<link rel="stylesheet" href="${ROOT}style.css"></head><body>
<header class="bar"><b><a href="${ROOT}">${NAME}</a><small>${TAG}</small></b><nav><a href="${ROOT}questions/">AI 답에 나온 도구</a><a href="${ROOT}tools/">도구별 안내</a><a href="${ROOT}method/">판정 방법</a></nav></header>
<main>${body}</main>
<footer><p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>, ${esc(week.week_start)} 주 측정. 답변 수는 저장 리허설이 직접 셌고 GenRank 점수가 아닙니다. 공식 안내 확인일 ${checked}. 만든 곳 Backoffice Kit. 이 사이트는 GenRank.com과 소개한 도구의 회사들이 만들거나 보증하지 않습니다.</p></footer>
${script}</body></html>`);
}
const LEVEL = { stated: '공식 페이지에 적혀 있음', inferred: '공식 페이지에서 추정', unclear: '적혀 있지만 뜻이 분명하지 않음', unstated: '읽은 페이지에 적혀 있지 않음' };
const MARK = { yes: '있다고 안내', no: '없다고 안내', unclear: '분명하지 않음', unstated: '안내를 못 찾음' };
const clear = t => ['yes', 'no'].includes(markOf(t, tools));
const guide = slug => tools.find(t => t.slug === slug);
const triedLine = t => t?.tried ? `${t.tried.date}에 ${t.tried.app}로 직접 저장: ${t.tried.found}` : '';
const trial = t => t.tried ? `<h2>직접 저장해 본 결과</h2><p class="sub">아무것도 고치지 않고 검사 영상을 저장했습니다. ${esc(t.tried.found)}.</p>
<dl class="v"><div><dt>워터마크</dt><dd>${esc(t.tried.mark)}</dd></div><div><dt>해상도</dt><dd>${esc(t.tried.size)}</dd></div><div><dt>덧붙은 장면</dt><dd>${esc(t.tried.extra)}</dd></div><div><dt>소리</dt><dd>${esc(t.tried.audio)}</dd></div><div><dt>저장한 날</dt><dd>${esc(t.tried.date)}</dd></div><div><dt>쓴 앱</dt><dd>${esc(t.tried.app)}, ${esc(t.tried.account)}</dd></div><div><dt>저장 설정</dt><dd>${esc(t.tried.settings)}</dd></div></dl>
<p class="note" style="margin-top:14px">한 번 저장한 결과입니다. ${esc(t.tried.limit)}</p>` : '';
const kind = t => t.paid ? '체험판' : '무료판';
const josa = (w, a, b) => { const c = w.charCodeAt(w.length - 1); return w + (c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? a : b); };
const go = (t, q) => `${ROOT}?${q ? `q=${q.slug}&amp;` : ''}tool=${encodeURIComponent(t.guide || t.name)}`;
const GROUPS = [['no', '워터마크가 없다고 안내하는 도구', '안내와 실제가 같은지 한 번만 확인하면 됩니다.'], ['ask', '안내만으로는 알 수 없는 도구', '공식 페이지를 읽었지만 분명한 답이 없었습니다. 먼저 저장해 보세요.'], ['yes', '무료판에 워터마크가 있다고 안내하는 도구', '무료로 끝낼 생각이라면 다른 도구부터 해 보세요.'], ['unread', '공식 안내를 아직 읽지 않은 도구', '영상 편집 도구가 아닌 것도 섞여 있을 수 있습니다.']];
const group = t => { const m = markOf(t, tools); return m === 'unclear' || m === 'unstated' ? 'ask' : m; };
const lists = (list, q) => GROUPS.map(([k, h, p]) => { const l = byTry(list, tools).filter(t => group(t) === k); return l.length ? `<h2>${h}</h2><p>${p}</p><ul class="tl">${l.map(t => `<li><div><b>${t.guide ? `<a href="${ROOT}tools/${t.guide}/">${esc(t.name)}</a>` : esc(t.name)}</b><span>AI 답 ${q.answers}개 중 ${t.answers}개에 나옴${t.url ? `, <a href="${t.url}" rel="noopener">GenRank.com에서 보기</a>` : ''}</span>${t.guide && guide(t.guide).paid ? `<span>${esc(guide(t.guide).paid)}</span>` : ''}${t.guide && guide(t.guide).tried ? `<span>${esc(triedLine(guide(t.guide)))}</span>` : ''}</div><a class="btn plain" href="${go(t, q)}">검사하기</a></li>`).join('')}</ul>` : ''; }).join('');
const fact = q => { const read = q.tools.filter(t => t.guide), ok = read.filter(clear); return `AI가 이름을 댄 것은 ${q.tools.length}개입니다. 이 가운데 ${read.length}개의 공식 페이지를 읽었고, 무료판 워터마크가 있는지 없는지 분명히 적힌 것은 ${ok.length}개였습니다.`; };
const top = week.tools[0], topAsk = group(top) === 'ask';
const DATA = { answers: week.answers, tools: tools.map(({ slug, name, source, mark, paid }) => ({ slug, name, source, mark, paid })), all: byTry(week.tools, tools), qs: week.questions.map(q => ({ slug: q.slug, text: q.text, answers: q.answers, tools: byTry(q.tools, tools) })) };
page('', `${NAME}: ${TAG}`, '5초짜리 검사 영상을 무료 편집 프로그램으로 저장해 보면 워터마크, 해상도, 덧붙은 장면, 소리를 바로 확인합니다.', `
<h1>다 만든 뒤에 워터마크를 만나지 않으려면, 저장부터 해 보세요.</h1>
<p class="sub">무료 편집 프로그램을 깔았다면 본작업 전에 5초짜리 검사 영상을 한 번 저장해 보세요. 저장된 파일에 무엇이 달라졌는지 찾아 드립니다.</p>
${topAsk ? `<p class="fact">이번 주 AI 답 ${week.answers}개 가운데 ${top.answers}개에 ${josa(esc(top.name), '이', '가')} 나왔습니다. 그런데 무료판에 워터마크가 붙는지는 공식 안내만 읽어서는 분명하지 않습니다. ${guide(top.guide).tried ? `그래서 직접 저장해 봤습니다. <a href="${ROOT}tools/${top.guide}/">${esc(top.name)} 저장 결과 보기</a>` : `<a href="${ROOT}tools/${top.guide}/">${esc(top.name)} 안내 보기</a>`}</p>` : ''}
<ol class="steps">
<li><i>1</i><div><h3>무엇을 하려고 하나요</h3><p>AI에게 많이 묻는 질문입니다. 고르면 AI 답에 나온 도구를 보여 드립니다. 이미 정한 도구가 있으면 건너뛰세요.</p>
<div class="qs">${week.questions.map(q => `<label><input type="radio" name="q" value="${q.slug}"><span>${esc(q.text)}</span></label>`).join('')}</div>
<div id="picks" aria-live="polite"><p class="note">질문마다 따로 볼 수도 있습니다: <a href="${ROOT}questions/">AI 답에 나온 도구</a></p></div></div></li>
<li><i>2</i><div><h3>검사 영상 받기</h3><p>5초, 1920x1080, 회색 화면입니다.</p><a class="btn" href="${ROOT}check-clip.mp4" download="check-clip.mp4">검사 영상 받기</a></div></li>
<li id="save"><i>3</i><div><h3>쓰려는 도구에서 그대로 저장하기</h3><p>프로젝트를 가로 16:9로 두고, 아무것도 고치지 말고 무료판으로 MP4 저장을 하세요.</p>
<label class="row">도구 <select id="tool"><option value="">고르지 않음</option>${tools.map(t => `<option>${esc(t.name)}</option>`).join('')}${week.tools.filter(t => !t.guide).map(t => `<option>${esc(t.name)}</option>`).join('')}<option>다른 도구</option></select></label></div></li>
<li><i>4</i><div><h3>저장된 파일 넣기</h3><p>파일은 이 기기 안에서만 읽습니다. 어디로도 보내지 않습니다.</p>
<label class="drop" id="drop"><input type="file" id="file" accept="video/*" aria-label="저장된 영상 파일"></label>
<p class="note" style="margin-top:14px">아직 저장한 파일이 없나요?</p><button class="plain" id="example" type="button">예시 파일로 해 보기</button></div></li></ol>
<section class="out" id="out" aria-live="polite" hidden></section>
<section id="past" hidden><h2>이 기기에서 검사한 기록</h2><table><thead><tr><th>날짜</th><th>도구</th><th>결과</th></tr></thead><tbody id="pastRows"></tbody></table><p style="margin-top:14px"><button class="plain" id="wipe" type="button">기록 지우기</button></p></section>`,
`<script>window.ROOT=${JSON.stringify(ROOT)};window.DATA=${JSON.stringify(DATA).replace(/</g, '\\u003c')}</script><script type="module" src="${ROOT}app.js"></script>`, '편집을 시작하기 전에, 무료판 저장부터 해 보세요');
page('tools/', `무료 편집 도구의 저장 제한 안내 | ${NAME}`, `영상 편집 도구 ${tools.length}개의 공식 페이지가 무료판 저장에 대해 무엇을 적고 있는지 모았습니다.`, `
<h1>공식 페이지는 무료판 저장을 어떻게 안내할까</h1><p class="sub">도구 ${tools.length}개의 공식 페이지를 ${checked}에 읽었습니다. 순위가 아닙니다. 요금제는 바뀔 수 있으니 직접 한 번 저장해 보는 것이 가장 정확합니다.</p>
<table><thead><tr><th>도구</th><th>무료판 워터마크</th><th>근거</th></tr></thead><tbody>${tools.map(t => `<tr><td><a href="${ROOT}tools/${t.slug}/">${esc(t.name)}</a></td><td>${MARK[t.mark]}</td><td>${LEVEL[t.level]}${t.tried ? `<br><b>직접 저장: ${esc(t.tried.found)}</b>` : ''}</td></tr>`).join('')}</tbody></table>`);
for (const t of tools) page(`tools/${t.slug}/`, `${t.name} ${kind(t)}으로 저장하면 워터마크가 있을까 | ${NAME}`, t.says, `
<h1>${esc(t.name)} ${kind(t)}, 저장하면 어떻게 될까</h1>${trial(t)}<h2>공식 페이지의 안내</h2><p class="sub">${esc(t.says)}</p>
<dl class="v"><div><dt>워터마크</dt><dd>${MARK[t.mark]}</dd></div><div><dt>근거</dt><dd>${LEVEL[t.level]}</dd></div><div><dt>확인일</dt><dd>${checked}</dd></div><div><dt>원문</dt><dd><a href="${t.source}" rel="noopener">${esc(t.source)}</a></dd></div></dl>
${(t2 => t2 ? `<h2>AI 답에는 얼마나 나왔나</h2><p>${esc(week.week_start)} 주에 AI 답 ${week.answers}개 가운데 ${t2.answers}개가 이 도구를 말했습니다.${t2.url ? ` <a href="${t2.url}" rel="noopener">GenRank.com의 ${esc(t.name)} 페이지</a>` : ''}</p><ul class="tl">${week.questions.flatMap(q => q.tools.filter(x => x.guide === t.slug).map(x => `<li><div><b><a href="${ROOT}questions/${q.slug}/">${esc(q.text)}</a></b><span>AI 답 ${q.answers}개 중 ${x.answers}개</span></div></li>`)).join('')}</ul>` : `<h2>AI 답에는 얼마나 나왔나</h2><p>${esc(week.week_start)} 주에 읽은 AI 답 ${week.answers}개에는 이 도구가 나오지 않았습니다. 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a></p>`)(week.tools.find(x => x.guide === t.slug))}
<h2>내 기기에서 확인하기</h2><p>같은 도구라도 기기, 버전, 쓴 템플릿에 따라 다를 수 있습니다. 5초짜리 검사 영상을 저장해 보면 바로 알 수 있습니다.</p><a class="btn" href="${ROOT}?tool=${t.slug}">${esc(t.name)} 검사 시작</a>`);
page('method/', `판정 방법 | ${NAME}`, '검사 영상의 원래 모습을 알고 있어서, 저장된 파일에서 달라진 것을 찾아냅니다.', `
<h1>어떻게 알아내나</h1><p class="sub">검사 영상은 가운데 흰 상자만 빼고 전부 같은 회색입니다. 그래서 회색 자리에 다른 것이 보이면 저장하면서 붙은 것입니다.</p>
<dl class="v"><div><dt>워터마크</dt><dd>0.25초마다 한 장면씩 봅니다. 회색과 다른 부분이 본 장면의 40% 이상에 나오면 워터마크로 봅니다. 그보다 적게 나오면 잠깐 나타난 것으로 알려 드립니다. 밝기가 전체로 바뀐 것과 가장자리 여백은 워터마크로 세지 않습니다.</dd></div>
<div><dt>해상도</dt><dd>저장된 파일의 크기를 1920x1080과 견줍니다. 도구의 저장 설정 때문일 수도 있습니다.</dd></div>
<div><dt>다른 장면</dt><dd>검사 영상이 아닌 장면이 앞, 중간, 뒤에 있는지 봅니다.</dd></div>
<div><dt>길이</dt><dd>원본 5초와 0.5초 넘게 차이 나는지 봅니다.</dd></div>
<div><dt>소리</dt><dd>원본에 넣은 440Hz 검사음이 5초 내내 남아 있는지 봅니다.</dd></div></dl>
<h2>못 잡는 것</h2><p>거의 보이지 않을 만큼 옅거나 아주 작은 표시, 0.25초보다 짧게 스친 표시, 가운데 흰 상자 위와 바로 옆의 표시, 저장 횟수 제한, 긴 영상에서만 걸리는 제한, 유료 효과를 썼을 때만 생기는 제한은 이 검사로 알 수 없습니다.</p>
<h2>파일은 어디로 가나</h2><p>어디로도 가지 않습니다. 브라우저가 기기 안에서 읽습니다. 검사 기록도 이 기기에만 남고, 첫 화면에서 지울 수 있습니다.</p>`);
page('questions/', `AI가 말한 영상 편집 도구, 무료판 저장은 괜찮을까 | ${NAME}`, `영상 편집에 대한 질문 ${week.questions.length}개에 대한 AI의 답에 나온 도구와, 무료판 저장에 대한 공식 안내를 함께 봅니다.`, `
<h1>AI가 말한 도구, 무료판으로 저장해도 괜찮을까</h1><p class="sub">AI에게 많이 묻는 질문을 고르면, AI가 이름을 댄 도구를 공식 저장 안내에 따라 나눠 보여 드립니다.</p>
<ul class="tl">${week.questions.map(q => `<li><div><b><a href="${ROOT}questions/${q.slug}/">${esc(q.text)}</a></b><span>AI 답 ${q.answers}개, 도구 ${q.tools.length}개. <a href="${q.url}" rel="noopener">GenRank.com 원래 질문</a></span></div></li>`).join('')}</ul>
<p class="note">${esc(week.week_start)} 주 측정. 질문 하나에 답이 ${Math.max(...week.questions.map(q => q.answers))}개뿐이라 매주 달라집니다. 흐름만 참고하세요.</p>`);
for (const q of week.questions) page(`questions/${q.slug}/`, `${q.text} AI 답에 나온 도구의 무료판 저장 | ${NAME}`, fact(q), `
<h1>${esc(q.text)}</h1><p class="sub">${fact(q)}</p>
<p class="note">출처: <a href="${q.url}" rel="noopener">GenRank.com의 이 질문</a>${q.categories[0] ? `, <a href="${q.categories[0]}" rel="noopener">영상 편집 분야</a>` : ''}. ${esc(week.week_start)} 주에 측정한 AI 답 ${q.answers}개에서 도구 이름이 나온 답을 셌습니다. 순위나 품질 평가가 아닙니다.</p>
${lists(q.tools, q)}`, '', q.text);
page('404/', `찾는 쪽이 없습니다 | ${NAME}`, '주소가 바뀌었거나 없는 쪽입니다.', `<h1>찾는 쪽이 없습니다</h1><p>AI 답은 매주 바뀌어서 주소가 없어졌을 수 있습니다.</p><a class="btn" href="${ROOT}">첫 화면으로</a>`);
cpSync('dist/404/index.html', 'dist/404.html'); rmSync('dist/404', { recursive: true });
urls.pop(); cards.pop();
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${SITE}/${u}</loc></url>`).join('')}</urlset>\n`);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
mkdirSync('data/raw', { recursive: true }); writeFileSync('data/raw/cards.json', JSON.stringify(cards));
const missing = cards.filter(c => !existsSync('static/' + c.file)).length;
console.log('built', urls.length, 'pages, week', week.week_start, missing ? `| ${missing} share pictures missing: npm run cards, then build again` : '');
