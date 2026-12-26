import { analyze, GRID } from './analyze.js';
const $ = s => document.querySelector(s);
const out = $('#out'), tool = $('#tool'), file = $('#file'), drop = $('#drop');
const esc = s => String(s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
const KEY = 'rehearsal-log', ANSWERS = window.DATA.answers;
const D = window.DATA, picks = $('#picks');
const chosen = () => D.qs.find(q => q.slug === document.querySelector('input[name=q]:checked')?.value);
const markOf = t => D.tools.find(g => g.slug === t.guide)?.mark || 'unread';
const paidOf = t => D.tools.find(g => g.slug === t.guide)?.paid;
const SAYS = { no: '워터마크가 없다고 안내', unclear: '안내가 분명하지 않음', unstated: '안내를 못 찾음', yes: '워터마크가 있다고 안내', unread: '공식 안내를 아직 안 읽음' };
const log = () => { try { return JSON.parse(localStorage.getItem(KEY)) || []; } catch { return []; } };
const CLEAN = '달라진 것 없음', last = name => log().find(x => x.name === name)?.res, passed = name => last(name) === CLEAN;
const WHY = {
  ratio: ['화면 비율이 16:9가 아닙니다', '편집 도구의 프로젝트 비율을 16:9(가로)로 바꾸고 다시 저장해 주세요. 비율이 바뀌면 워터마크를 가려낼 수 없습니다.'],
  'not-clip': ['검사 영상을 찾지 못했습니다', '받은 검사 영상을 효과나 자르기 없이 그대로 저장한 파일인지 확인해 주세요.'],
  unreadable: ['이 브라우저가 열지 못하는 파일입니다', 'MP4(H.264)로 저장해서 다시 넣어 주세요. 판정하지 못했다는 뜻이지 도구에 문제가 있다는 뜻은 아닙니다.']
};
const item = (t, q, label) => `<li><div><b>${esc(t.name)}</b><span>AI 답 ${q.answers}개 중 ${t.answers}개, ${paidOf(t) ? `${paidOf(t)}, ` : ''}${SAYS[markOf(t)]}${passed(t.name) ? ', 이 기기에서 달라진 것 없었음' : ''}</span></div><button class="plain" type="button" data-use="${esc(t.name)}">${label}</button></li>`;
// Tools to try next: named for the same question, free, no problem seen on this device. Ones that passed here come first, then clear guides.
function next(name) {
  const q = chosen(), bad = t => t.name === name || (last(t.name) && !passed(t.name));
  return { q, list: (q ? q.tools : D.all).filter(t => !bad(t) && !paidOf(t) && !['unread', 'yes'].includes(markOf(t))).sort((a, b) => passed(b.name) - passed(a.name)).slice(0, 3) };
}
function pick() {
  const q = chosen(); if (!q) return;
  const known = q.tools.filter(t => markOf(t) !== 'unread'), rest = q.tools.length - known.length;
  picks.innerHTML = `<ul class="tl">${known.map(t => item(t, q, '이 도구로 하기')).join('')}</ul><p class="note">${rest ? `공식 안내를 아직 읽지 않은 것이 ${rest}개 더 있습니다. ` : ''}<a href="${window.ROOT}questions/${q.slug}/">모두 보기와 출처</a></p>`;
}
function use(name) {
  if (![...tool.options].some(o => o.value === name)) tool.add(new Option(name, name));
  tool.value = name; $('#save').scrollIntoView({ block: 'start' }); tool.focus({ preventScroll: true });
}
document.addEventListener('click', e => { const b = e.target.closest('[data-use]'); if (b) use(b.dataset.use); const l = e.target.closest('[data-look]'), v = $('video.mine'); if (l && v) { v.pause(); v.currentTime = +l.dataset.look; v.scrollIntoView({ block: 'center' }); } });
document.querySelectorAll('input[name=q]').forEach(i => i.addEventListener('change', pick));
let clipUrl = '';
function show(r, name, example, blob) {
  if (!r.ok) { const [h, p] = WHY[r.reason]; out.innerHTML = `<h2>${h}</h2><p>${p}</p>`; return; }
  const cols = GRID.w / GRID.cell, rows = GRID.h / GRID.cell;
  const box = r.mark.groups.map(g => {
    const xs = g.map(c => c % cols), ys = g.map(c => Math.floor(c / cols));
    const x0 = Math.min(...xs), x1 = Math.max(...xs) + 1, y0 = Math.min(...ys), y1 = Math.min(rows, Math.max(...ys) + 1);
    return `<u style="left:${x0 / cols * 100}%;top:${y0 / rows * 100}%;width:${(x1 - x0) / cols * 100}%;height:${(y1 - y0) / rows * 100}%"></u>`;
  }).join('');
  const { before, after, between } = r.extra, spot = [before && '앞', between && '중간', after && '뒤'].filter(Boolean).join(', ');
  const sec = r.length.seconds.toFixed(1), quiet = { part: '소리가 일부만 남았습니다', other: '소리가 달라졌습니다', none: '소리가 사라졌습니다' }[r.audio];
  const bad = [];
  if (r.mark.found) bad.push('워터마크로 보이는 것이 있습니다');
  if (r.bars) bad.push('화면 가장자리에 여백이 생겼습니다');
  if (r.extra.found) bad.push(`${spot}에 다른 장면이 있습니다`);
  if (r.length.longer) bad.push(`영상이 ${(r.length.seconds - 5).toFixed(1)}초 길어졌습니다`);
  if (r.length.shorter) bad.push(`영상이 ${(5 - r.length.seconds).toFixed(1)}초 짧아졌습니다`);
  if (r.size.reduced) bad.push('해상도가 줄었습니다');
  if (quiet) bad.push(quiet);
  const b = (on, s) => on ? `<span class="bad">${s}</span>` : s;
  const rowsOut = [
    ['워터마크', r.mark.found ? b(1, r.mark.moving ? '원본에 없던 것이 자리를 옮기며 보입니다.' : `${r.mark.where}에 원본에 없던 것이 계속 보입니다.`) : r.mark.maybe ? `${r.mark.t.toFixed(1)}초쯤 ${r.mark.where}에 잠깐 나타난 것이 있습니다. 아래 영상에서 확인하세요.` : '원본에 없던 것을 찾지 못했습니다.'],
    ...(r.bars ? [['여백', b(1, '화면 가장자리에 원본에 없던 띠가 있습니다.') + ' 프로젝트 비율과 크기를 확인하세요.']] : []),
    ['해상도', b(r.size.reduced, `${r.size.width}x${r.size.height}`) + (r.size.reduced ? ' (원본 1920x1080). 저장 설정에서 높일 수 있는지 확인하세요.' : '')],
    ['다른 장면', r.extra.found ? b(1, `${spot}에 검사 영상이 아닌 장면이 있습니다.`) : '찾지 못했습니다.'],
    ['길이', r.length.longer || r.length.shorter ? b(1, `${sec}초`) + ' (원본 5초). 자르거나 속도를 바꾸지 않았는지도 확인하세요.' : `${sec}초`],
    ['소리', r.audio === null ? '소리가 없거나, 이 브라우저가 읽지 못했습니다. 아래 영상에서 직접 들어 보세요.' : { ok: '검사음이 끝까지 남아 있습니다.', part: b(1, '검사음이 일부 구간에만 있습니다.'), other: b(1, '소리는 있지만 검사음이 아닙니다.'), none: b(1, '아무 소리도 없습니다.') }[r.audio]]
  ];
  const src = name && D.tools.find(t => t.name === name), more = bad.length ? next(example ? tool.value : name) : { list: [] };
  const look = r.mark.t ?? r.extra.t; if (clipUrl) URL.revokeObjectURL(clipUrl); clipUrl = URL.createObjectURL(blob);
  out.innerHTML = `${example ? '<p class="note">예시 파일의 결과입니다. 저희가 만든 가짜 워터마크이고 특정 도구에서 나온 것이 아닙니다.</p>' : ''}
<h2>${bad.length ? bad.map(esc).join(', ') + '.' : r.mark.maybe ? '잠깐 나타난 것이 있습니다. 아래 영상에서 확인해 주세요.' : r.audio === null ? '화면에서 달라진 것을 찾지 못했습니다. 소리는 확인하지 못했으니 직접 들어 보세요.' : '달라진 것을 찾지 못했습니다.'}</h2>
<div class="screen"><img alt="저장된 파일의 한 장면" src="${r.shot}">${box}</div>
<dl class="v">${rowsOut.map(([k, v]) => `<div><dt>${k}</dt><dd>${v}</dd></div>`).join('')}</dl>
<h3>저장된 영상 직접 보기</h3><video class="mine" src="${clipUrl}" controls playsinline preload="metadata"></video>
${look == null ? '' : `<p><button class="plain" type="button" data-look="${look}">${look.toFixed(1)}초로 가기</button></p>`}
<h2>다음에 할 일</h2>
<p>${bad.length ? '저장 설정을 바꿔 한 번 더 검사하세요. 그래도 같으면 본작업 전에 도구를 바꾸는 편이 빠릅니다.' : '위 영상을 한 번 돌려 눈으로도 확인한 뒤 본작업을 시작하세요. 긴 영상이나 유료 표시가 붙은 효과를 쓰면 결과가 달라질 수 있습니다. 그 효과를 쓸 계획이면 검사 영상에 넣어 한 번 더 저장해 보세요.'}</p>
${more.list.length ? `<h3>${more.q ? `“${esc(more.q.text)}”에 대한 AI 답에 나온 다른 도구` : 'AI 답에 나온 다른 도구'}</h3><ul class="tl">${more.list.map(t => item(t, more.q || { answers: ANSWERS }, '이 도구로 하기')).join('')}</ul>` : ''}
<div class="row">${src ? `<a class="btn" href="${src.source}" rel="noopener">${esc(name)} 공식 안내</a>` : ''}<a class="btn" href="${window.ROOT}tools/">도구별 안내 보기</a></div>`;
  if (!example) {
    try { localStorage.setItem(KEY, JSON.stringify([{ d: new Date().toLocaleDateString('sv'), name: name || '도구 미선택', res: bad.join(', ') || (r.mark.maybe || r.audio === null ? '직접 확인 필요' : CLEAN) }, ...log()].slice(0, 20))); } catch {}
    past();
  }
}
function past() {
  const l = log(); $('#past').hidden = !l.length;
  $('#pastRows').innerHTML = l.map(x => `<tr><td>${esc(x.d)}</td><td>${esc(x.name)}</td><td>${esc(x.res)}</td></tr>`).join('');
}
let run = 0;
async function check(blob, example) {
  const id = ++run, name = example ? '' : tool.value; // the tool chosen when the check starts
  out.hidden = false; out.innerHTML = '<h2>검사 중 <span id="pc">0</span>%</h2>';
  out.scrollIntoView({ block: 'start' });
  const r = await analyze(blob, p => { if (id === run && $('#pc')) $('#pc').textContent = Math.round(p * 100); });
  if (id === run) { window.LAST = r; show(r, name, example, blob); }
}
window.check = check;
file.addEventListener('click', () => { file.value = ''; }); // so the same file can be checked again
file.addEventListener('change', () => file.files[0] && check(file.files[0]));
drop.addEventListener('dragover', e => { e.preventDefault(); drop.classList.add('on'); });
drop.addEventListener('dragleave', () => drop.classList.remove('on'));
drop.addEventListener('drop', e => { e.preventDefault(); drop.classList.remove('on'); const f = e.dataTransfer.files[0]; if (f) check(f); });
$('#example').addEventListener('click', async () => {
  try { const q = await fetch(window.ROOT + 'example.mp4'); if (!q.ok) throw 0; check(await q.blob(), true); }
  catch { out.hidden = false; out.innerHTML = '<h2>예시 파일을 받지 못했습니다</h2><p>인터넷 연결을 확인하고 다시 눌러 주세요.</p>'; }
});
$('#wipe').addEventListener('click', () => { try { localStorage.removeItem(KEY); } catch {} past(); });
const P = new URLSearchParams(location.search), wantQ = P.get('q'), want = P.get('tool');
const radio = [...document.querySelectorAll('input[name=q]')].find(i => i.value === wantQ); if (radio) { radio.checked = true; pick(); }
if (want) { const n = D.tools.find(t => t.slug === want)?.name || D.all.find(t => t.name === want)?.name; if (n) use(n); }
past();
