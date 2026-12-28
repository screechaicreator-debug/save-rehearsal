import { analyze, GRID } from './analyze.js';
import { fixHtml, heardHtml } from './fix.js';
const $ = s => document.querySelector(s);
const out = $('#out'), tool = $('#tool'), file = $('#file'), drop = $('#drop');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'rehearsal-log', ANSWERS = window.DATA.answers;
const D = window.DATA, picks = $('#picks');
const chosen = () => D.qs.find(q => q.slug === document.querySelector('input[name=q]:checked')?.value);
const markOf = t => D.tools.find(g => g.slug === t.guide)?.mark || 'unread';
const paidOf = t => D.tools.find(g => g.slug === t.guide)?.paid;
const triedOf = t => D.tools.find(g => g.slug === t.guide)?.tried;
const guideOf = t => D.tools.find(g => g.slug === t.guide);
// The device this page is open on. Unknown devices get no reordering. iPads call themselves Macs, so touch decides.
const HERE = (u => /Android/.test(u) ? 'android' : /iPhone|iPad|iPod/.test(u) || (/Macintosh/.test(u) && navigator.maxTouchPoints > 1) ? 'ios' : /Windows/.test(u) ? 'win' : /Macintosh/.test(u) ? 'mac' : '')(navigator.userAgent);
const here = t => !HERE || !!guideOf(t)?.on?.includes(HERE);
const from = q => `<p class="note">출처: <a href="${q ? q.url : 'https://www.genrank.com/ko-kr'}" rel="noopener">GenRank.com${q ? '의 이 질문' : ''}</a>, ${esc(D.week)} 주</p>`;
const SAYS = { no: ['no', '워터마크가 없다고 해요'], unclear: ['ask', '워터마크 설명이 애매해요'], unstated: ['ask', '워터마크 설명이 없어요'], yes: ['yes', '무료로 쓰면 워터마크가 있대요'], unread: ['ask', '아직 알아보지 않았어요'] };
const log = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const CLEAN = '달라진 것 없음', last = name => log().find(x => x.name === name)?.res, passed = name => last(name) === CLEAN;
const WHY = {
  ratio: ['가로 화면이 아니에요', '편집 앱에서 화면 비율을 가로(16:9)로 바꾸고 다시 저장해 주세요. 비율이 다르면 워터마크를 찾을 수 없어요.'],
  'not-clip': ['연습 영상이 아닌 것 같아요', '2번에서 받은 연습 영상을 자르거나 꾸미지 말고, 그대로 저장한 파일을 넣어 주세요.'],
  unreadable: ['이 파일은 열 수 없어요', '편집 앱에서 MP4(H.264)로 저장해 다시 넣어 주세요. 확인을 못 했을 뿐, 앱에 문제가 있다는 뜻은 아니에요.']
};
const item = (t, q, label) => `<li><div><b>${esc(t.name)}</b>${paidOf(t) ? `<em class="ask">${esc(paidOf(t))}</em>` : `<em class="${SAYS[markOf(t)][0]}">${SAYS[markOf(t)][1]}</em>`}${triedOf(t) ? `<em class="no">${esc(triedOf(t))}</em>` : ''}${passed(t.name) ? '<em class="no">이 기기에서 확인했을 때 괜찮았어요</em>' : ''}${guideOf(t)?.devices ? `<span>${guideOf(t).devices}에서 써요</span>` : ''}<span>AI 답 ${q.answers}개 중 ${t.answers}개에 나왔어요${t.url ? `. <a href="${t.url}" rel="noopener">GenRank.com에서 보기</a>` : ''}</span></div><button class="plain" type="button" data-use="${esc(t.name)}">${label}</button></li>`;
// Tools to try next: named for the same question, free, no problem seen on this device. Ones that run on this device come first, then ones that passed here, then clear guides.
function next(name) {
  const q = chosen(), bad = t => t.name === name || (last(t.name) && !passed(t.name));
  return { q, list: (q ? q.tools : D.all).filter(t => !bad(t) && !paidOf(t) && !['unread', 'yes'].includes(markOf(t))).sort((a, b) => here(b) - here(a) || passed(b.name) - passed(a.name)).slice(0, 3) };
}
function pick() {
  const q = chosen(); if (!q) return;
  if (!q.tools.length) { picks.innerHTML = '<p class="verdict look">이번 주 답에는 앱 이름이 없었어요. 다른 질문을 눌러 보거나 위에서 앱을 직접 골라 주세요.</p>'; return; }
  const known = q.tools.filter(t => markOf(t) !== 'unread'), rest = q.tools.length - known.length;
  picks.innerHTML = `<ul class="tl">${known.map(t => item(t, q, '이 앱 확인하기')).join('')}</ul>${from(q)}<p class="note">${rest ? `아직 알아보지 않은 앱도 ${rest}개 있어요. ` : ''}<a href="${window.ROOT}questions/${q.slug}/">전체 목록 보기</a></p>`;
}
// First screen: one card per tool, all of them already in the page.
function card(slug) {
  document.querySelectorAll('[data-app]').forEach(a => { a.hidden = a.dataset.app !== slug; });
  document.querySelectorAll('[data-show]').forEach(b => { const on = b.dataset.show === slug; b.setAttribute('aria-pressed', on); if (on) b.scrollIntoView({ block: 'nearest', inline: 'center' }); });
}
function use(name) {
  if (![...tool.options].some(o => o.value === name)) tool.add(new Option(name, name));
  tool.value = name; named(); $('#save').scrollIntoView({ block: 'start' }); tool.focus({ preventScroll: true });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-use]'); if (b) use(b.dataset.use); const s = e.target.closest('[data-show]'); if (s) card(s.dataset.show); const l = e.target.closest('[data-look]'), v = $('video.mine'); if (l && v) { v.pause(); v.currentTime = +l.dataset.look; v.scrollIntoView({ block: 'center' }); } });
document.querySelectorAll('input[name=q]').forEach(i => i.addEventListener('change', pick));
const named = () => { $('#appname').textContent = tool.value && tool.value !== '다른 앱' ? tool.value : '편집 앱'; };
tool.addEventListener('change', named);
let clipUrl = '', retry = false; // retry: the next file is the same video saved again after following the steps
const others = name => { const more = next(name); return more.list.length ? `<h3>${more.q ? `“${esc(more.q.text)}” 질문에 AI가 추천한 다른 앱` : 'AI가 추천한 다른 앱'}</h3><ul class="tl">${more.list.map(t => item(t, more.q || { answers: ANSWERS }, '이 앱 확인하기')).join('')}</ul>${from(more.q)}` : ''; };
// Shown only when something was added to the video: how to save again without it, for the app that was used.
function fill(name) {
  const t = D.tools.find(t => t.name === name), o = $('#others').children.length;
  $('#fixBody').innerHTML = fixHtml(t, esc) + heardHtml(t, D.week, esc); $('#toOthers').hidden = !(t?.fix && !t.fix.free && o); $('#again')?.classList.toggle('plain', !!(t?.fix && !t.fix.free));
}
const boxes = r => {
  const cols = GRID.w / GRID.cell, rows = GRID.h / GRID.cell;
  return r.mark.groups.map(g => {
    const xs = g.map(c => c % cols), ys = g.map(c => Math.floor(c / cols));
    const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.min(rows, Math.max(...ys) + 1);
    return `<u style="left:${x0 / cols * 100}%;top:${y0 / rows * 100}%;width:${(x1 - x0) / cols * 100}%;height:${(y1 - y0) / rows * 100}%"></u>`;
  }).join('');
};
const quietOf = r => ({ part: '소리가 일부만 남았어요', other: '소리가 달라졌어요', none: '소리가 사라졌어요' }[r.audio]);
const spotOf = r => [r.extra.before && '앞', r.extra.between && '중간', r.extra.after && '뒤'].filter(Boolean).join(', ');
// Everything that changed, most important first, in words.
const badOf = r => [r.mark.found && '워터마크가 보여요', r.bars && '화면 가장자리에 빈 띠가 생겼어요', r.extra.found && `영상 ${spotOf(r)}에 모르는 장면이 들어갔어요`,
  r.length.longer && `영상이 ${(r.length.seconds - 5).toFixed(1)}초 길어졌어요`, r.length.shorter && `영상이 ${(5 - r.length.seconds).toFixed(1)}초 짧아졌어요`, r.size.reduced && '화질이 떨어졌어요', quietOf(r)].filter(Boolean);
const titleOf = (r, bad) => bad.length ? bad[0] : r.mark.maybe ? '잠깐 보인 게 있어요' : r.audio === null ? '화면은 달라진 점을 찾지 못했어요' : '달라진 점을 찾지 못했어요';
// The viewer on the first screen: shows each frame as it is read and lights one frame of the reel for it.
const mon = {
  say(tag, text, tone = '') { $('#monSay').className = 'found ' + tone; $('#monSay').innerHTML = `<span>${tag}</span><b>${text}</b>`; },
  start(tag) { this.tag = tag; $('#monReel').innerHTML = ''; $('#monBox').innerHTML = ''; this.say(tag, '한 장면씩 확인하고 있어요', 'wait'); },
  note(text) { $('#monNote').textContent = text; },
  frame(cv, hit, n) {
    const c = $('#monCv'), reel = $('#monReel'); c.hidden = false; c.getContext('2d').drawImage(cv, 0, 0);
    if (!reel.children.length) reel.innerHTML = '<i></i>'.repeat(n);
    const i = reel.querySelector('i:not([class])'); if (i) i.className = hit ? 'hit' : 'ok';
  },
  end(r) {
    this.note(this.tag === '예시 영상' ? '글자를 넣은 예시를 방금 이 기기에서 확인했어요.' : r.ok ? '방금 이 기기에서 확인했어요. 자세한 결과는 아래에 있어요.' : '아래 안내를 보고 다시 넣어 주세요.');
    $('#monEnd').textContent = r.duration ? `${Math.round(r.duration)}초` : '';
    if (!r.ok) { document.querySelectorAll('#monReel i').forEach(i => { i.className = ''; }); this.say(this.tag, WHY[r.reason][0], 'ask'); return; }
    if (r.shot) { $('#monImg').src = r.shot; $('#monImg').alt = '확인한 영상의 한 장면'; $('#monCv').hidden = true; }
    $('#monBox').innerHTML = boxes(r); const bad = badOf(r); this.say(this.tag, titleOf(r, bad), bad.length ? '' : r.mark.maybe || r.audio === null ? 'ask' : 'good');
  }
};
function show(r, name, example, blob) {
  if (!r.ok) { const [h, p] = WHY[r.reason]; out.innerHTML = `<div class="verdict look"><h2>${h}</h2><p>${p}</p></div>`; return; }
  const box = boxes(r), spot = spotOf(r), sec = r.length.seconds.toFixed(1), bad = badOf(r), added = r.mark.found || r.extra.found, again = retry && !example; retry = false; let who = name;
  const b = (on, s) => on ? `<span class="bad">${s}</span>` : s;
  const rowsOut = [
    ['워터마크', r.mark.found ? b(1, r.mark.moving ? '원본에 없던 것이 움직이면서 보여요.' : `화면 ${r.mark.where.replace(/^화면 /, '')}에 원본에 없던 것이 보여요.`) : r.mark.maybe ? `${r.mark.t.toFixed(1)}초쯤 ${r.mark.where}에 잠깐 보인 게 있어요. 아래 영상에서 확인해 보세요.` : '찾지 못했어요.'],
    ...(r.bars ? [['빈 띠', b(1, '화면 가장자리에 원본에 없던 띠가 있어요.') + ' 편집 앱의 화면 비율을 확인해 보세요.']] : []),
    ['화질', b(r.size.reduced, `${r.size.width}x${r.size.height}`) + (r.size.reduced ? '. 원본(1920x1080)보다 작아요. 저장 설정에서 더 높게 고를 수 있는지 보세요.' : ' 그대로예요.')],
    ['추가된 장면', r.extra.found ? b(1, `영상 ${spot}에 모르는 장면이 있어요.`) : '찾지 못했어요.'],
    ['길이', r.length.longer || r.length.shorter ? b(1, `${sec}초`) + '예요(원본 5초). 자르거나 속도를 바꾸지 않았는지도 확인해 보세요.' : `${sec}초, 그대로예요.`],
    ['소리', r.audio === null ? '확인하지 못했어요. 아래 영상을 틀어 "삐" 소리가 나는지 들어 보세요.' : { ok: '그대로 남아 있어요.', part: b(1, '일부 구간에서만 들려요.'), other: b(1, '원본과 다른 소리가 나요.'), none: b(1, '아무 소리도 없어요.') }[r.audio]]
  ];
  const src = name && D.tools.find(t => t.name === name);
  const look = r.mark.t ?? r.extra.t; if (clipUrl) URL.revokeObjectURL(clipUrl); clipUrl = URL.createObjectURL(blob);
  out.innerHTML = `${example ? '<p class="note">예시 결과예요. 저희가 일부러 가짜 워터마크를 넣은 영상이고, 실제 앱에서 나온 게 아니에요.</p>' : ''}
<div class="verdict ${bad.length ? 'alert' : r.mark.maybe || r.audio === null ? 'look' : 'good'}"><h2>${bad.length ? bad.map(esc).join('<br>') : titleOf(r, bad)}</h2><p>${again ? (added ? '다시 저장한 영상에도 아직 보여요. 다른 앱으로 바꾸는 게 빨라요.' : '아까 보이던 것이 이번에는 안 보여요.') + ' ' : ''}${bad.length ? again && added ? '' : '이대로 만들면 완성한 영상도 이렇게 될 수 있어요.' : r.mark.maybe ? '아래 영상에서 직접 확인해 주세요.' : r.audio === null ? '소리는 확인하지 못했으니 아래 영상을 틀어 직접 들어 보세요.' : '워터마크도 안 보이고, 화질과 소리도 그대로예요.'}</p></div>
<div class="screen"><img alt="저장된 영상의 한 장면" src="${r.shot}">${box}</div>
${added ? `<section class="fix"><h2>${r.mark.found ? '워터마크' : '붙은 장면'} 없이 저장하려면</h2><label class="fixtool"><span>${example ? '쓰려는 앱' : '저장한 앱'}</span><select id="fixTool">${tool.innerHTML}</select></label>
<div id="fixBody" aria-live="polite"></div><div class="row">${example ? '' : '<button type="button" id="again">다시 저장한 영상 넣기</button>'}<a class="btn" id="toOthers" href="#others" hidden>다른 앱 보기</a></div></section>` : ''}
<dl class="v">${rowsOut.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
<h3>저장된 영상 직접 보기</h3><video class="mine" src="${clipUrl}" controls playsinline preload="metadata"></video>
${look == null ? '' : `<p><button class="plain" type="button" data-look="${look}">${look.toFixed(1)}초로 가기</button></p>`}
<h2>이제 어떻게 할까요?</h2>
<p>${added ? '위 방법으로도 똑같다면 편집을 시작하기 전에 다른 앱으로 바꾸는 게 빨라요.' : bad.length ? '저장 설정을 바꿔서 한 번 더 해 보세요. 그래도 똑같다면 편집을 시작하기 전에 다른 앱으로 바꾸는 게 빨라요.' : '위 영상을 눈으로도 한 번 확인한 뒤 편집을 시작하세요. 유료 표시가 붙은 효과나 템플릿을 쓰면 결과가 달라질 수 있어요. 쓸 계획이라면 연습 영상에 넣고 한 번 더 저장해 보세요.'}</p>
<div id="others">${bad.length ? others(example ? tool.value : name) : ''}</div>
<div class="row">${src ? `<a class="btn" href="${src.source}" rel="noopener">${esc(name)} 홈페이지 설명</a>` : ''}${example ? '' : '<button class="plain" type="button" id="share">결과 알려 주기</button>'}<a class="btn plain" href="${window.ROOT}tools/">앱별 워터마크 보기</a></div>`;
  if (added) {
    $('#fixTool').value = example ? tool.value : name; fill($('#fixTool').value);
    $('#fixTool').addEventListener('change', e => {
      const n = tool.value = e.target.value;
      // When the app was not chosen before the check, write it into the record now.
      if (!example && !name) { who = n; try { const l = log(); if (l[0]) { l[0].name = n || '앱 안 고름'; localStorage.setItem(KEY, JSON.stringify(l)); past(); } } catch {} }
      $('#others').innerHTML = others(n); fill(n);
    });
    $('#again')?.addEventListener('click', () => { retry = true; file.click(); });
  }
  if (!example) $('#share').addEventListener('click', e => share(e.target, `${who && who !== '다른 앱' ? who + '에서' : '편집 앱에서'} 5초 영상을 저장해 봤어요: ${bad.join(', ') || (r.mark.maybe || r.audio === null ? '직접 확인이 필요해요' : '달라진 점을 찾지 못했어요')}`));
  if (!example) {
    try { localStorage.setItem(KEY, JSON.stringify([{ d: new Date().toLocaleDateString('sv'), name: name || '앱 안 고름', res: bad.join(', ') || (r.mark.maybe || r.audio === null ? '직접 확인 필요' : CLEAN) }, ...log()].slice(0, 20))); } catch {}
    past();
  }
}
// Only words are shared, never the video.
async function share(b, text) {
  const url = location.origin + window.ROOT;
  try { if (navigator.share) await navigator.share({ text, url }); else { await navigator.clipboard.writeText(`${text} ${url}`); b.textContent = '복사했어요'; } }
  catch (e) { if (e.name !== 'AbortError') b.textContent = '복사하지 못했어요'; }
}
const daysSince = d => Math.floor((Date.now() - new Date(d + 'T00:00:00')) / 864e5);
// The latest check of each tool. Apps update, so after 30 days it suggests checking again.
function past() {
  const l = log().filter((x, i, a) => a.findIndex(y => y.name === x.name) === i); $('#past').hidden = !l.length;
  $('#pastRows').innerHTML = l.map(x => { const n = daysSince(x.d), ok = x.res === CLEAN; return `<li><div><b>${esc(x.name)}</b><em class="${ok ? 'no' : x.res === '직접 확인 필요' ? 'ask' : 'yes'}">${esc(x.res)}</em><span>${n > 0 ? `${n}일 전` : '오늘'} 확인${n >= 30 ? '. 앱이 업데이트됐을 수 있으니 다시 해 보세요' : ''}</span></div>${x.name === '앱 안 고름' ? '' : `<button class="plain" type="button" data-use="${esc(x.name)}">다시 확인</button>`}</li>`; }).join('');
}
let run = 0;
async function check(blob, example) {
  const id = ++run, name = example ? '' : tool.value; // the tool chosen when the check starts
  mon.start(example ? '예시 영상' : '내 영상');
  out.hidden = false; out.innerHTML = '<div class="verdict"><h2>확인하고 있어요 <span id="pc">0</span>%</h2></div>';
  out.scrollIntoView({ block: 'start' });
  const slow = setTimeout(() => { if (id === run && $('#pc')) out.firstElementChild.insertAdjacentHTML('beforeend', '<p>조금 오래 걸리고 있어요. 영상이 길거나 크면 그럴 수 있어요. 이 화면을 켜 둔 채로 기다려 주세요.</p>'); }, 8000);
  let r; try { r = await analyze(blob, (p, cv, hit, n) => { if (id !== run) return; mon.frame(cv, hit, n); if ($('#pc')) $('#pc').textContent = Math.round(p * 100); }); } catch { r = { ok: false, reason: 'unreadable' }; }
  clearTimeout(slow);
  if (id === run) { window.LAST = r; mon.end(r); show(r, name, example, blob); }
}
window.check = check;
for (const f of [file, $('#file2')]) {
  f.addEventListener('click', () => { f.value = ''; }); // so the same file can be checked again
  f.addEventListener('change', () => f.files[0] && check(f.files[0]));
}
// Once the clip has been taken, coming back with the saved file is the next thing to do.
const GOT = 'rehearsal-got', got = () => { $('#act').classList.add('got'); $('#actSay').textContent = '연습 영상을 받았어요. 쓰려는 앱에서 그대로 저장한 뒤, 그 영상을 넣어 주세요.'; };
document.querySelectorAll('a[download]').forEach(a => a.addEventListener('click', () => { try { localStorage.setItem(GOT, '1'); } catch {} got(); }));
try { if (localStorage.getItem(GOT)) got(); } catch {}
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('on'); });
drop.addEventListener('dragleave', () => drop.classList.remove('on'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('on'); const f = e.dataTransfer.files[0]; if (f) check(f); });
const say = (h, p) => { out.hidden = false; out.innerHTML = `<div class="verdict look"><h2>${h}</h2><p>${p}</p></div>`; out.scrollIntoView({ block: 'start' }); };
let loading = false;
$('#example').addEventListener('click', async () => {
  if (loading) return; loading = true;
  const id = ++run, stop = new AbortController(), late = setTimeout(() => { if (id === run) say('예시 영상을 받고 있어요', '인터넷이 느린 것 같아요. 조금만 기다려 주세요.'); }, 2000), end = setTimeout(() => stop.abort(), 20000);
  try { const q = await fetch(window.ROOT + 'example.mp4', { signal: stop.signal }); if (!q.ok) throw 0; const b = await q.blob(); if (id === run) check(b, true); }
  catch { if (id === run) say('예시 영상을 불러오지 못했어요', '인터넷 연결을 확인하고 다시 눌러 주세요.'); }
  finally { clearTimeout(late); clearTimeout(end); loading = false; }
});
// The weekly data is fetched before each build. When a new week could not be fetched, say how old the numbers are.
if (daysSince(D.week) > 9) { $('#stale').hidden = false; $('#stale').textContent = `새로운 주의 AI 추천 자료를 아직 받지 못했어요. 지금 보이는 숫자는 ${D.week} 주 자료예요. 영상 확인은 그대로 쓸 수 있어요.`; }
const TIP = { ios: '아이폰에서는 영상이 "파일" 앱에 저장돼요. 파일을 열고 공유 버튼에서 "비디오 저장"을 누르면 사진첩에 들어가요.', android: '안드로이드에서는 영상이 "다운로드" 폴더에 저장돼요. 편집 앱에서 다운로드 폴더를 열어 고르세요.' };
if (TIP[HERE]) { $('#tip').hidden = false; $('#tip').textContent = TIP[HERE]; }
$('#wipe').addEventListener('click', () => { try { localStorage.removeItem(KEY); } catch {} past(); });
// The first screen already shows the example's result. Run that check for real, on this device, unless data or motion should be saved.
async function preview() {
  if (navigator.connection?.saveData || matchMedia('(prefers-reduced-motion: reduce)').matches) return;
  const id = ++run, was = $('#mon').innerHTML;
  try {
    const q = await fetch(window.ROOT + 'example.mp4'); if (!q.ok) throw 0; const b = await q.blob(); if (id !== run) return;
    mon.start('예시 영상'); const r = await analyze(b, (p, cv, hit, n) => { if (id === run) mon.frame(cv, hit, n); });
    if (id !== run) return; if (!r.ok) throw 0; mon.end(r); window.PREVIEW = r;
  } catch { if (id === run) $('#mon').innerHTML = was; }
}
const P = new URLSearchParams(location.search), wantQ = P.get('q'), want = P.get('tool');
const radio = [...document.querySelectorAll('input[name=q]')].find(i => i.value === wantQ); if (radio) { $('#ask').open = true; radio.checked = true; pick(); }
if (want) { card($(`[data-app="${CSS.escape(want)}"]`) ? want : $('[data-app]').dataset.app); const n = D.tools.find(t => t.slug === want)?.name || D.all.find(t => t.name === want)?.name; if (n) use(n); }
past();
// A file chosen before this script was ready is checked now. Otherwise the example runs.
const early = [file, $('#file2')].find(f => f.files[0]); if (early) check(early.files[0]); else preview();
