// Static site: every page's text is in its first HTML. Output: dist/
import { readFileSync, writeFileSync, mkdirSync, cpSync, rmSync, existsSync } from 'node:fs';
import { fixHtml } from '../src/fix.js';
import { byTry, markOf, devices, moved, said, quiet, heard, SAID } from './lib/week.mjs';
const SITE = (process.env.SITE_URL || 'http://localhost:5180').replace(/\/$/, ''); // public address, for share pictures and the sitemap
if (process.argv.includes('--release') && !/^https:\/\//.test(process.env.SITE_URL || '')) { console.error('SITE_URL must be the public https address for a release build.'); process.exit(1); }
const ROOT = process.env.SITE_ROOT || '/', NAME = '저장 리허설', TAG = '무료 편집 앱, 5초로 미리 저장해 보기';
const { tools, checked, onChecked } = JSON.parse(readFileSync('data/tools.json', 'utf8'));
const week = JSON.parse(readFileSync('data/week.json', 'utf8')), says = JSON.parse(readFileSync('data/ai-says.json', 'utf8'));
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist', { recursive: true });
cpSync('static', 'dist', { recursive: true });
for (const f of ['style.css', 'app.js', 'analyze.js', 'fix.js']) cpSync('src/' + f, 'dist/' + f);
const cards = [], urls = [];
function page(path, title, desc, body, script = '', card = title.split(' | ')[0], hero = '') {
  const og = `og/${path ? path.replace(/\/$/, '').replaceAll('/', '-') : 'home'}.png`; cards.push({ file: og, text: card }); urls.push(path);
  mkdirSync('dist/' + path, { recursive: true });
  writeFileSync(`dist/${path}index.html`, `<!doctype html><html lang="ko"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">
<title>${esc(title)}</title><meta name="description" content="${esc(desc)}"><meta property="og:title" content="${esc(title)}"><meta property="og:description" content="${esc(desc)}"><meta property="og:type" content="website"><meta property="og:url" content="${SITE}/${path}"><link rel="canonical" href="${SITE}/${path}">
${existsSync('static/' + og) ? `<meta property="og:image" content="${SITE}/${og}"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">` : ''}
<link rel="icon" href="data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 9'%3E%3Cpath fill='%23111216' d='M0 -4h16v17H0z'/%3E%3Ccircle cx='8' cy='4.500' r='3' fill='none' stroke='%23ff6b61' stroke-width='1.500'/%3E%3C/svg%3E">
<meta name="theme-color" content="#111216">
<link rel="stylesheet" href="${ROOT}style.css"></head><body>
<header class="bar"><b><a href="${ROOT}">${NAME}</a></b><nav><a href="${ROOT}questions/">AI 추천 앱</a><a href="${ROOT}tools/">앱별 워터마크</a><a href="${ROOT}method/">확인 방법</a></nav></header>
${hero}<main>${body}</main>
<footer><p>출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a>, ${esc(week.week_start)} 주 측정. 답변 수는 저장 리허설이 직접 센 것이고 GenRank 점수가 아니에요. 홈페이지 설명은 ${checked}에 읽었어요. 만든 곳 Backoffice Kit. GenRank.com이나 소개한 앱의 회사가 만들거나 보증하는 사이트가 아니에요.</p></footer>
${script}</body></html>`);
}
const LEVEL = { stated: '홈페이지에 적혀 있어요', inferred: '홈페이지 글을 보고 짐작했어요', unclear: '적혀 있지만 뜻이 애매해요', unstated: '찾아본 페이지에는 없어요' };
const MARK = { yes: '있다고 해요', no: '없다고 해요', unclear: '애매해요', unstated: '설명이 없어요' };
const cls = m => ({ yes: 'yes', no: 'no' }[m] || 'ask');
const byMark = l => [...l].sort((a, b) => !!a.paid - !!b.paid || !!b.tried - !!a.tried || ['no', 'unclear', 'unstated', 'yes'].indexOf(a.mark) - ['no', 'unclear', 'unstated', 'yes'].indexOf(b.mark));
const clear = t => ['yes', 'no'].includes(markOf(t, tools));
const guide = slug => tools.find(t => t.slug === slug);
const day = d => { const [, m, n] = d.split('-').map(Number); return `${m}월 ${n}일`; };
const triedLine = t => t?.tried ? `직접 저장해 봤어요(${day(t.tried.date)}): ${t.tried.found}` : '';
const trial = t => t.tried ? `<h2>저희가 직접 저장해 봤어요</h2><div class="verdict good"><h2>${esc(t.tried.found)}</h2><p>5초 영상을 아무것도 고치지 않고 저장한 결과예요.</p></div>
<dl class="v"><div><dt>워터마크</dt><dd>${esc(t.tried.mark)}</dd></div><div><dt>화질</dt><dd>${esc(t.tried.size)} 그대로</dd></div><div><dt>추가된 장면</dt><dd>${esc(t.tried.extra)}</dd></div><div><dt>소리</dt><dd>${esc(t.tried.audio)}</dd></div><div><dt>해 본 날</dt><dd>${esc(t.tried.date)}</dd></div><div><dt>쓴 앱</dt><dd>${esc(t.tried.app)}, ${esc(t.tried.account)}</dd></div><div><dt>저장 설정</dt><dd>${esc(t.tried.settings)}</dd></div></dl>
<p class="note">딱 한 번 저장해 본 결과예요. ${esc(t.tried.limit)}</p>` : '';
const kind = t => t.paid ? '체험판' : '무료판';
const go = (t, q) => `${ROOT}?${q ? `q=${q.slug}&amp;` : ''}tool=${encodeURIComponent(t.guide || t.name)}`;
const GROUPS = [['no', '워터마크가 없다고 하는 앱', '정말 그런지 한 번만 저장해 보면 돼요.'], ['ask', '설명만 봐서는 모르겠는 앱', '홈페이지를 읽어 봤지만 확실한 답이 없었어요. 먼저 저장해 보세요.'], ['yes', '무료로 쓰면 워터마크가 있다는 앱', '무료로 끝까지 만들 생각이라면 다른 앱부터 써 보세요.'], ['unread', '아직 저희가 알아보지 않은 앱', '영상 편집 앱이 아닌 것도 섞여 있을 수 있어요.']];
const group = t => { const m = markOf(t, tools); return m === 'unclear' || m === 'unstated' ? 'ask' : m; };
const lists = (list, q) => GROUPS.map(([k, h, p]) => { const l = byTry(list, tools).filter(t => group(t) === k); return l.length ? `<h2>${h}</h2><p>${p}</p><ul class="tl">${l.map(t => `<li><div><b>${t.guide ? `<a href="${ROOT}tools/${t.guide}/">${esc(t.name)}</a>` : esc(t.name)}</b>${t.guide && guide(t.guide).tried ? `<em class="no">${esc(triedLine(guide(t.guide)))}</em>` : ''}${t.guide && guide(t.guide).paid ? `<em class="ask">${esc(guide(t.guide).paid)}</em>` : ''}${t.guide ? `<span>${devices(guide(t.guide))}에서 써요</span>` : ''}<span>AI 답 ${q.answers}개 중 ${t.answers}개에 나왔어요${t.url ? `. <a href="${t.url}" rel="noopener">GenRank.com에서 보기</a>` : ''}</span></div><a class="btn plain" href="${go(t, q)}">확인하기</a></li>`).join('')}</ul>` : ''; }).join('');
const fact = q => { const read = q.tools.filter(t => t.guide), ok = read.filter(clear); return `AI가 추천한 앱은 ${q.tools.length}개예요. 그중 ${read.length}개의 홈페이지를 읽어 봤는데, 무료로 쓸 때 워터마크가 있는지 확실히 적어 둔 앱은 ${ok.length}개뿐이었어요.`; };
const DATA = { week: week.week_start, answers: week.answers, tools: tools.map(({ slug, name, source, mark, paid, tried, on, fix }) => ({ slug, name, source, mark, paid, fix, tried: triedLine({ tried }), on, devices: devices({ on }), heard: heard(slug, says, week) })), all: byTry(week.tools, tools), qs: week.questions.map(q => ({ slug: q.slug, text: q.text, url: q.url, answers: q.answers, tools: byTry(q.tools, tools) })) };
const scene = mark => `<svg viewBox="0 0 320 180" aria-hidden="true"><path fill="#f3b58c" d="M0 0h320v180H0z"/><circle cx="244" cy="62" r="24" fill="#fff0d2"/><path fill="#a4655f" d="M0 122 70 70l58 46 50-34 142 66v32H0z"/><path fill="#54394d" d="M0 146q90-34 180-6t140-10v50H0z"/><g fill="#1a1418"><path d="M112 156c-3-30 8-52 28-54 22-2 34 20 34 54z"/><path d="M116 154c-22 3-34-8-30-24 2-7 11-6 10 1-2 10 8 14 22 11z"/><circle cx="147" cy="88" r="19"/><path d="m129 84 1-26 16 13zM165 84l-1-26-16 13z"/></g><g fill="#f3b58c"><circle cx="140" cy="87" r="2.500"/><circle cx="154" cy="87" r="2.500"/></g>${mark ? '<text x="250" y="153" text-anchor="middle" font-size="21" font-weight="800" fill="#fff" font-family="sans-serif">워터마크</text><path d="M192 148q-2-25 58-25 60 1 58 24-3 23-60 22-55-1-56-23" fill="none" stroke="#e5262f" stroke-width="5" stroke-linecap="round"/>' : ''}</svg>`;
// What the AI answers said, as a strip of film: one frame per answer that named the tool.
const AI = { 'anthropic/claude-haiku-5.5': '클로드', 'google/gemini-3.5-flash-lite': '제미나이', 'openai/gpt-6-luna': 'GPT', 'serpapi/google-ai-overview': '구글 AI 요약', 'serpapi/naver-ai-mode': '네이버 AI 탭', 'serpapi/naver-ai-overview': '네이버 AI 요약' };
const aiName = id => AI[id] || id.split('/').pop();
const KINDS = [['no', SAID.no], ['yes', SAID.yes], ['may', SAID.may], ['silent', '말 안 함']];
const strip = r => `<div class="film" role="img" aria-label="AI 답 ${r.named}개. ${KINDS.filter(([k]) => r[k]).map(([k, w]) => `${w} ${r[k]}개`).join(', ')}">${KINDS.map(([k]) => `<i class="f-${k}"></i>`.repeat(r[k])).join('')}</div>
<ul class="key">${KINDS.filter(([k]) => r[k]).map(([k, w]) => `<li><i class="f-${k}"></i>${w} <b>${r[k]}</b></li>`).join('')}</ul>`;
const headline = (t, r) => !r ? '이번 주 AI 답은 아직 읽는 중이에요' : !r.named ? '이번 주 AI 답에는 안 나왔어요' : !r.spoke ? 'AI가 이 앱의 워터마크는 말해 주지 않았어요' : r.split ? 'AI마다 말이 달라요' : r.yes && t.tried?.mark === '없음' ? `AI ${r.yes > 1 ? r.yes + '개' : '하나'}는 있다는데, 해 보니 안 보였어요` : `${r.spoke > 1 ? 'AI는' : 'AI 하나가'} ${r.no ? '없다고' : r.yes ? '있다고' : '그때그때 다르다고'} 해요`;
const source = t => { const w = week.tools.find(x => x.guide === t.slug); return `<p class="note src">출처: <a href="${w?.url || 'https://www.genrank.com/ko-kr'}" rel="noopener">GenRank.com${w?.url ? `의 ${esc(t.name)}` : ''}</a>, ${esc(week.week_start)} 주</p>`; };
const known = t => t.tried ? (t.tried.mark === '없음' ? '저장해 보니 워터마크가 안 보였어요' : esc(t.tried.found)) : t.paid ? esc(t.paid) : { yes: '무료로 쓰면 워터마크가 있대요', no: '홈페이지는 워터마크가 없대요', unclear: '홈페이지만 봐서는 모르겠어요', unstated: '홈페이지에 설명이 없어요' }[t.mark];
const appCard = (t, on) => { const r = said(t.slug, says, week), w = week.tools.find(x => x.guide === t.slug); return `<article class="app" data-app="${t.slug}"${on ? '' : ' hidden'}>
<h3>${esc(t.name)}</h3><p class="known">${known(t)}</p>
<dl class="v"><div><dt>직접 저장</dt><dd>${t.tried ? `${esc(t.tried.found)} (${day(t.tried.date)}, 컴퓨터)` : '아직 안 해 봤어요'}</dd></div><div><dt>홈페이지</dt><dd><em class="${cls(t.mark)}">${t.paid ? esc(t.paid) : `워터마크 ${MARK[t.mark]}`}</em></dd></div>${w ? `<div><dt>AI 추천</dt><dd>답 ${week.answers}개 중 ${w.answers}개에 나왔어요. ${!r ? '' : r.spoke ? `이 앱의 워터마크를 말한 답은 ${r.spoke}개예요.` : '이 앱의 워터마크를 말한 답은 없어요.'}</dd></div>` : ''}<div><dt>기기</dt><dd>${devices(t)}</dd></div></dl>
<button type="button" data-use="${esc(t.name)}">이 앱으로 저장 리허설하기</button>
<p class="more"><a href="${ROOT}tools/${t.slug}/">${esc(t.name)} 자세히</a></p>${source(t)}</article>`; };
// Tools with the most to tell come first: the ones AI disagrees on, then the most named.
const shown = tools.filter(t => week.tools.some(w => w.guide === t.slug)).sort((a, b) => { const n = t => week.tools.find(w => w.guide === t.slug).answers; return n(b) - n(a); });
const first = shown[0] || tools[0], saidAll = shown.map(t => ({ t, r: said(t.slug, says, week) })).filter(x => x.r?.spoke), star = saidAll.find(x => x.r.split), hush = quiet(tools, says, week);
// The example result as the checker reports it, drawn into the first HTML. app.js runs the check again on the visitor's device.
const EX = { frames: 21, box: 'left:77.5%;top:88.89%;width:20%;height:8.89%' };
const moves = moved(week).slice(0, 5);
const top1 = said(first.slug, says, week);
page('', `${NAME}: ${TAG}`, '무료 편집 앱으로 첫 편집을 시작하기 직전, 5초짜리 영상을 먼저 저장해 보세요. 워터마크, 화질, 소리가 달라졌는지 바로 찾아 드려요.', `
<p class="verdict look" id="stale" hidden></p><noscript><p class="verdict look">이 브라우저에서 자바스크립트가 꺼져 있어요. 켜야 영상을 확인할 수 있어요. 앱 설명은 그대로 볼 수 있어요.</p></noscript>
<section class="out" id="out" aria-live="polite" hidden></section>
<section id="past" hidden><h2>내가 확인한 앱</h2><ul class="tl" id="pastRows"></ul><p><button class="plain small" id="wipe" type="button">기록 지우기</button></p></section>
<section class="which"><h2 class="big">어떤 앱으로 만들 건가요?</h2>
<p>AI가 많이 추천한 순서예요. ${first && top1?.silent ? `${week.tools[0].guide === first.slug ? '가장 많이 나온' : '저희가 홈페이지를 읽어 본 앱 중 가장 많이 나온'} ${esc(first.name)}도, 추천한 답 ${top1.named}개 중 ${top1.silent}개는 ${esc(first.name)}의 워터마크를 말해 주지 않았어요.${hush && hush.t !== first ? ` 홈페이지에 워터마크가 있다고 적힌 ${esc(hush.t.name)}도 ${hush.r.named}개 중 ${hush.r.silent}개가 그랬어요.` : ''}${saidAll.length ? ` <a href="${ROOT}ai-says/">AI가 한 말 보기</a>` : ''}` : ''}</p>
<div class="apps" role="group" aria-label="앱 고르기">${shown.map(t => `<button type="button" class="chip" data-show="${t.slug}" aria-pressed="${t === first}">${esc(t.name)}</button>`).join('')}</div>
${(shown.length ? shown : [first]).map(t => appCard(t, t === first)).join('')}</section>
<h2 class="big" id="start">저장 리허설, 이렇게 해요</h2>
<ol class="steps">
<li><i>1</i><div><h3>편집 앱을 고르세요</h3><label class="pickapp"><span>확인할 앱</span><select id="tool"><option value="">앱 고르기 (건너뛰어도 돼요)</option>${tools.map(t => `<option value="${esc(t.name)}">${esc(t.name)}</option>`).join('')}${week.tools.filter(t => !t.guide).map(t => `<option value="${esc(t.name)}">${esc(t.name)}</option>`).join('')}<option value="다른 앱">다른 앱</option></select></label>
<details id="ask"><summary>아직 못 정했어요. 추천해 주세요</summary><p>궁금한 것을 누르면 AI가 추천한 앱을 보여 드려요.</p>
${week.questions.length ? `<div class="qs">${week.questions.map(q => `<label><input type="radio" name="q" value="${q.slug}">${esc(q.text)}</label>`).join('')}</div>` : '<p class="verdict look">이번 주 추천 자료가 비어 있어요. 위에서 앱을 직접 골라 주세요.</p>'}
<div id="picks" aria-live="polite"></div></details></div></li>
<li id="save"><i>2</i><div><h3>5초짜리 연습 영상을 받으세요</h3><p>회색 화면에 흰 상자만 있는 영상이에요. 다른 게 끼어들면 바로 티가 나요.</p><a class="btn" href="${ROOT}check-clip.mp4" download="check-clip.mp4">연습 영상 받기</a><p class="note tip" id="tip" hidden></p></div></li>
<li><i>3</i><div><h3><span id="appname">편집 앱</span>에서 그대로 저장하세요</h3><ul class="how"><li>연습 영상을 불러와요. 화면은 가로(16:9)로 두세요.</li><li>아무것도 고치지 말고 바로 저장(내보내기)해요.</li><li>유료 결제는 하지 마세요. 무료로 쓸 때 어떤지 보는 거예요.</li></ul></div></li>
<li><i>4</i><div><h3>저장된 영상을 여기에 넣으세요</h3>
<label class="drop" id="drop"><input type="file" id="file" accept="video/*" aria-label="저장된 영상 파일 고르기"><b>저장된 영상 고르기</b><span>영상은 내 기기에서만 확인해요. 어디에도 올라가지 않아요.</span></label>
</div></li></ol>
${moves.length ? `<section class="week"><h2>지난주와 달라진 AI 추천</h2><p>같은 질문 ${week.questions.length}개를 매주 다시 물은 답이에요. 답 ${week.answers}개 중 몇 개에 나왔는지 비교했어요.</p><ul class="mv">${moves.map(m => `<li><b>${esc(m.name)}</b><span class="${m.now > m.was ? 'up' : 'down'}">${m.was}개 → ${m.now}개</span></li>`).join('')}</ul><p class="note">출처: <a href="https://www.genrank.com/ko-kr" rel="noopener">GenRank.com</a>, ${esc(week.last.week_start)} 주와 ${esc(week.week_start)} 주. 답이 ${week.answers}개뿐이라 조금씩 오르내리는 건 자연스러워요.</p></section>` : ''}
<section class="why"><h2>다 만들고 나서 알면 늦어요</h2><div class="shots"><figure>${scene(false)}<figcaption>편집할 때</figcaption></figure><figure>${scene(true)}<figcaption>저장하고 나서</figcaption></figure></div></section>`,
`<script>window.ROOT=${JSON.stringify(ROOT)};window.DATA=${JSON.stringify(DATA).replace(/</g, '\\u003c')}</script><script type="module" src="${ROOT}app.js" onerror="var s=document.getElementById('stale');s.hidden=false;s.textContent='확인 기능을 불러오지 못했어요. 인터넷 연결을 보고 새로고침해 주세요.'"></script>`, '편집하기 전에, 5초만 먼저 저장해 보세요',
`<section class="hero"><div><div class="say"><h1>편집하기 전에, 5초만 먼저 저장해 보세요</h1><p>무료 편집 앱으로 첫 영상을 만들기 직전에 쓰는 곳이에요. 몇 시간 편집한 뒤에 워터마크를 보면 늦으니까요.</p></div>
<div class="mon" id="mon"><div class="screen"><img id="monImg" src="${ROOT}example.jpg" width="960" height="540" alt="예시 영상. 오른쪽 아래에 원본에 없던 글자가 보여요"><canvas id="monCv" width="960" height="540" hidden></canvas><span id="monBox"><u style="${EX.box}"></u></span></div>
<div class="reel" id="monReel" aria-hidden="true">${'<i class="hit"></i>'.repeat(EX.frames)}</div><p class="secs" aria-hidden="true"><span>0초</span><span id="monEnd">5초</span></p>
<p class="found" id="monSay"><span>예시 영상</span><b>워터마크가 보여요</b></p><p class="note" id="monNote">일부러 글자를 넣은 5초 영상이에요.</p></div>
<div class="act" id="act"><a class="btn" id="get" href="${ROOT}check-clip.mp4" download="check-clip.mp4">5초 영상 받기</a><label class="btn plain put"><input type="file" id="file2" accept="video/*" aria-label="저장한 영상 넣기">저장한 영상 넣기</label>
<p class="note" id="actSay">받은 영상을 쓰려는 앱에서 그대로 저장한 뒤 넣으면 끝이에요. 영상은 내 기기 밖으로 나가지 않아요.</p>
<button class="link" id="example" type="button">예시 결과 자세히 보기</button></div></div></section>`);
const hushLine = ({ t, r }) => `${esc(t.name)} 홈페이지에는 무료판으로 저장하면 워터마크가 들어간다고 적혀 있어요. 그런데 ${esc(t.name)} 얘기가 나온 AI 답 ${r.named}개 중 ${r.silent}개는 ${esc(t.name)}의 워터마크를 말하지 않았어요.${r.paid ? ` 그중 ${r.paid}개는 유료라거나 요금이 있다고는 했어요.` : ''}`;
const saysTable = (t, r) => `<table><thead><tr><th>물어본 것</th><th>AI</th><th>워터마크</th></tr></thead><tbody>${r.rows.map(([, q, ai, v]) => { const x = week.questions.find(x => x.slug === q); return `<tr><td><a href="${x.url}" rel="noopener">${esc(x.text)}</a></td><td>${esc(aiName(ai))}</td><td><em class="t-${v}">${SAID[v]}</em></td></tr>`; }).join('')}</tbody></table>`;
if (saidAll.length) page('ai-says/', `AI는 편집 앱 워터마크를 뭐라고 할까? | ${NAME}`, star ? `${star.t.name} 얘기가 나온 AI 답 ${star.r.named}개 중 ${star.t.name}의 워터마크를 말한 답은 ${star.r.spoke}개. 그마저 서로 달랐어요.` : 'AI 답이 편집 앱의 워터마크를 뭐라고 말했는지 모았어요.', `
<h1>${star ? `${esc(star.t.name)} 워터마크, AI마다 말이 달라요` : 'AI는 워터마크를 뭐라고 할까?'}</h1>
${star ? `<p class="sub">${esc(star.t.name)} 얘기가 나온 AI 답 ${star.r.named}개 중 ${esc(star.t.name)}의 워터마크까지 말해 준 답은 ${star.r.spoke}개였어요. ${KINDS.slice(0, 3).filter(([k]) => star.r[k]).map(([k, w]) => `"${w}" ${star.r[k]}개`).join(', ')}로 갈렸어요.</p>${strip(star.r)}<h2>누가 뭐라고 했나요?</h2>${saysTable(star.t, star.r)}${source(star.t)}<p><a class="btn" href="${ROOT}?tool=${star.t.slug}">${esc(star.t.name)} 직접 확인하기</a></p>` : ''}
${hush ? `<h2>말이 없다고 워터마크가 없는 건 아니에요</h2><p>${hushLine(hush)}</p>${strip(hush.r)}<p class="note"><a href="${hush.t.source}" rel="noopener">${esc(hush.t.name)} 홈페이지에서 읽은 곳</a> (${esc(hush.t.fix?.read || checked)}). ${esc(hush.t.fix?.note || '')}</p>${source(hush.t)}` : ''}
${saidAll.some(x => x !== star && x.t !== hush?.t) ? `<h2>다른 앱은요?</h2><ul class="tl said">${saidAll.filter(x => x !== star && x.t !== hush?.t).map(({ t, r }) => `<li><div><b><a href="${ROOT}tools/${t.slug}/">${esc(t.name)}</a></b><span>${headline(t, r)}. AI 답 ${r.named}개 중 ${r.spoke}개가 말했어요</span>${strip(r)}<span>홈페이지: 워터마크 ${MARK[t.mark]}${t.tried ? `. ${esc(triedLine(t))}` : ''}</span></div></li>`).join('')}</ul>` : ''}
<h2>어떻게 셌나요?</h2><p>${esc(week.week_start)} 주에 모은 AI 답 ${week.answers}개를 ${says.read}에 저희가 읽고 나눴어요. "없애려면 결제해야 한다"는 말은 "있다"로 셌어요. 앱 이름 없이 "워터마크가 있을 수 있다"고만 한 말은 세지 않았어요. AI 답은 틀릴 수 있어서, 정확히 알려면 직접 저장해 보는 게 좋아요.</p>
<p class="note">출처: <a href="https://www.genrank.com/ko-kr" rel="noopener">GenRank.com</a>, ${esc(week.week_start)} 주. 어떻게 나눌지는 저장 리허설이 정했고, GenRank의 의견이 아니에요.</p>`, '', star ? `${star.t.name} 워터마크, AI마다 말이 달라요` : undefined);
page('tools/', `편집 앱별 워터마크 정리 | ${NAME}`, `영상 편집 앱 ${tools.length}개를 무료로 쓸 때 워터마크가 있는지, 홈페이지 설명을 모아 정리했어요.`, `
<h1>무료로 쓰면 워터마크가 있을까?</h1><p class="sub">편집 앱 ${tools.length}개의 홈페이지 설명을 모았어요. 좋은 순서가 아니에요. 요금제는 바뀔 수 있으니 직접 한 번 저장해 보는 게 가장 정확해요.</p>
<ul class="tl">${byMark(tools).map(t => `<li><div><b><a href="${ROOT}tools/${t.slug}/">${esc(t.name)}</a></b><em class="${cls(t.mark)}">${t.paid ? esc(t.paid) : `워터마크: ${MARK[t.mark]}`}</em>${t.tried ? `<em class="no">${esc(triedLine(t))}</em>` : ''}<span>${devices(t)}에서 써요</span></div><a class="btn plain" href="${ROOT}?tool=${t.slug}">확인하기</a></li>`).join('')}</ul><p class="note">${checked}에 읽은 내용이에요.</p>`);
for (const t of tools) page(`tools/${t.slug}/`, `${t.name} ${kind(t)}, 워터마크가 있을까? | ${NAME}`, t.says, `
<h1>${esc(t.name)} ${kind(t)}, 워터마크가 있을까?</h1>${trial(t)}<h2>홈페이지에는 이렇게 적혀 있어요</h2><p class="sub">${esc(t.says)}</p>
<dl class="v"><div><dt>워터마크</dt><dd>${MARK[t.mark]}</dd></div><div><dt>어떻게 알았나</dt><dd>${LEVEL[t.level]}</dd></div><div><dt>읽은 날</dt><dd>${checked}</dd></div><div><dt>읽은 곳</dt><dd><a href="${t.source}" rel="noopener">${esc(t.source)}</a></dd></div>
<div><dt>쓸 수 있는 기기</dt><dd>${devices(t)}. ${t.onNote ? esc(t.onNote) + ' ' : ''}<a href="${t.onSource}" rel="noopener">확인한 곳</a> (${onChecked})</dd></div></dl>
${t.fix ? `<h2>워터마크 없이 저장하려면</h2><div class="fix">${fixHtml(t, esc)}</div>` : ''}
${(r => r?.spoke ? `<h2>AI는 워터마크를 뭐라고 했을까?</h2><p>${headline(t, r)}. ${esc(t.name)} 얘기가 나온 AI 답 ${r.named}개 중 ${r.spoke}개가 말했어요.</p>${strip(r)}${saysTable(t, r)}${source(t)}` : '')(said(t.slug, says, week))}
<h2>내 기기에서도 확인해 보세요</h2><p>같은 앱이라도 기기, 버전, 템플릿에 따라 다를 수 있어요. 5초면 돼요.</p><a class="btn" href="${ROOT}?tool=${t.slug}">${esc(t.name)} 확인하기</a>
${(t2 => t2 ? `<h2>AI는 이 앱을 얼마나 추천할까?</h2><p>AI 답 ${week.answers}개 중 ${t2.answers}개에 나왔어요 (${esc(week.week_start)} 주).${t2.url ? ` <a href="${t2.url}" rel="noopener">GenRank.com에서 ${esc(t.name)} 보기</a>` : ''}</p><ul class="tl">${week.questions.flatMap(q => q.tools.filter(x => x.guide === t.slug).map(x => `<li><div><b><a href="${ROOT}questions/${q.slug}/">${esc(q.text)}</a></b><span>AI 답 ${q.answers}개 중 ${x.answers}개</span></div></li>`)).join('')}</ul>` : `<h2>AI는 이 앱을 얼마나 추천할까?</h2><p>${esc(week.week_start)} 주에 본 AI 답 ${week.answers}개에는 나오지 않았어요. 출처: <a href="https://www.genrank.com/ko-kr">GenRank.com</a></p>`)(week.tools.find(x => x.guide === t.slug))}`);
page('method/', `어떻게 확인하나요? | ${NAME}`, '연습 영상이 원래 어떤 모습인지 알고 있어서, 저장한 뒤 달라진 곳을 찾을 수 있어요.', `
<h1>어떻게 확인하나요?</h1><p class="sub">연습 영상은 가운데 흰 상자만 빼고 전부 같은 회색이에요. 회색 자리에 다른 게 보이면, 저장하면서 붙은 거예요.</p>
<dl class="v"><div><dt>워터마크</dt><dd>0.25초마다 한 장면씩 살펴봐요. 본 장면의 40% 이상에서 다른 게 보이면 워터마크로 봐요. 그보다 적으면 "잠깐 보인 게 있어요"라고 알려 드려요. 전체 밝기가 바뀐 것과 가장자리 여백은 워터마크로 세지 않아요.</dd></div>
<div><dt>화질</dt><dd>저장된 영상의 크기를 원본(1920x1080)과 비교해요. 앱의 저장 설정 때문에 달라질 수도 있어요.</dd></div>
<div><dt>추가된 장면</dt><dd>영상의 앞, 중간, 뒤에 모르는 장면이 들어갔는지 봐요.</dd></div>
<div><dt>길이</dt><dd>원본 5초와 0.5초 넘게 차이 나는지 봐요.</dd></div>
<div><dt>소리</dt><dd>원본에 넣은 "삐" 소리(440Hz)가 끝까지 남아 있는지 들어 봐요.</dd></div></dl>
<h2>이런 건 못 찾아요</h2><ul class="how"><li>거의 안 보일 만큼 옅거나 아주 작은 표시</li><li>0.25초보다 짧게 스친 표시</li><li>가운데 흰 상자 위나 바로 옆에 있는 표시</li><li>저장 횟수 제한, 긴 영상에서만 생기는 제한</li><li>유료 효과를 썼을 때만 생기는 제한</li></ul>
<h2>내 영상은 어디로 가나요?</h2><p>아무 데도 가지 않아요. 내 기기 안에서만 확인해요. 확인한 기록도 이 기기에만 남고, 첫 화면에서 지울 수 있어요.</p><a class="btn" href="${ROOT}#start">내 편집 앱 확인하기</a>`);
page('questions/', `AI가 추천한 편집 앱, 무료로 써도 괜찮을까? | ${NAME}`, `영상 편집에 대한 질문 ${week.questions.length}개에 AI가 추천한 앱과, 무료로 쓸 때 워터마크가 있는지 함께 보여 드려요.`, `
<h1>AI가 추천한 앱, 무료로 써도 괜찮을까?</h1><p class="sub">궁금한 질문을 고르세요. AI가 추천한 앱을 워터마크 설명에 따라 나눠 보여 드려요.</p>
<ul class="tl">${week.questions.map(q => `<li><div><b><a href="${ROOT}questions/${q.slug}/">${esc(q.text)}</a></b><span>추천된 앱 ${q.tools.length}개. <a href="${q.url}" rel="noopener">GenRank.com 원래 질문</a></span></div></li>`).join('')}</ul>
<p class="note">${esc(week.week_start)} 주에 모은 답이에요. 질문 하나에 답이 ${Math.max(...week.questions.map(q => q.answers))}개뿐이라 매주 달라질 수 있어요.</p>`);
for (const q of week.questions) page(`questions/${q.slug}/`, `${q.text} AI가 추천한 앱과 워터마크 | ${NAME}`, fact(q), `
<h1>${esc(q.text)}</h1><p class="sub">${fact(q)}</p>
${q.tools.length ? lists(q.tools, q) : `<p class="verdict look">이번 주 답에는 앱 이름이 없었어요. 다른 질문을 보거나, <a href="${ROOT}#start">쓰는 앱을 바로 확인</a>해 보세요.</p>`}
<p class="note">출처: <a href="${q.url}" rel="noopener">GenRank.com의 이 질문</a>${q.categories[0] ? `, <a href="${q.categories[0]}" rel="noopener">영상 편집 분야</a>` : ''}. ${esc(week.week_start)} 주에 모은 AI 답 ${q.answers}개에서 앱 이름이 나온 답을 셌어요. 좋은 순서가 아니에요.</p>`, '', q.text);
page('404/', `페이지를 찾을 수 없어요 | ${NAME}`, '주소가 바뀌었거나 없는 페이지예요.', `<h1>페이지를 찾을 수 없어요</h1><p>AI 답이 매주 바뀌어서 없어진 페이지일 수 있어요.</p><a class="btn" href="${ROOT}">첫 화면으로 가기</a>`);
cpSync('dist/404/index.html', 'dist/404.html'); rmSync('dist/404', { recursive: true });
urls.pop(); cards.pop();
writeFileSync('dist/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">${urls.map(u => `<url><loc>${SITE}/${u}</loc></url>`).join('')}</urlset>\n`);
writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${SITE}/sitemap.xml\n`);
mkdirSync('data/raw', { recursive: true }); writeFileSync('data/raw/cards.json', JSON.stringify(cards));
const missing = cards.filter(c => !existsSync('static/' + c.file)).length;
console.log('built', urls.length, 'pages, week', week.week_start, missing ? `| ${missing} share pictures missing: npm run cards, then build again` : '');
