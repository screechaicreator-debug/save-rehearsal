// How to save without a watermark. Used by the result screen and by each app's own page.
// Only what the maker's page says goes under the app's name. The general list is ours and says so.
const GENERAL = ['영상 맨 끝에 앱 로고가 나오는 장면이 붙었는지 보고, 있으면 지우세요.', '템플릿이나 유료 표시가 붙은 효과, 글꼴을 썼다면 빼세요.', '저장 창에 워터마크나 로고를 끄는 항목이 있는지 보세요.'];
const list = (steps, esc) => `<ol class="fixsteps">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
// What the AI answers left out about the app the visitor used. Counted from GenRank.com answers at build time; empty when most of them did say it.
export const heardHtml = (t, week, esc) => !t?.heard ? '' : `<p class="heard"><b>AI 답은 말해 줬을까요?</b> ${esc(t.name)} 얘기가 나온 AI 답 ${t.heard.named}개 ${t.heard.silent === t.heard.named ? '모두' : `중 ${t.heard.silent}개는`} ${esc(t.name)}의 워터마크를 말하지 않았어요. <span>출처: <a href="${t.heard.url}" rel="noopener">GenRank.com의 ${esc(t.name)}</a>, ${esc(week)} 주</span></p>`;
export function fixHtml(t, esc) {
  const f = t?.fix;
  if (f) return `<p class="fixsay ${f.free ? 'can' : 'cannot'}">${esc(f.title)}</p>${list(f.steps, esc)}<p class="note">${esc(f.note)} <a href="${f.source}" rel="noopener">${esc(t.name)} 공식 안내</a> (${f.read}에 읽음)</p>`;
  return `<p class="fixsay">${t?.mark === 'no' ? '홈페이지에는 워터마크가 없다고 해요. 붙었다면 이것부터 보세요.' : '이 순서로 확인해 보세요.'}</p>${list(GENERAL, esc)}<p class="note">${t ? `${esc(t.name)} 홈페이지에서 없애는 방법을 찾지 못해서, ` : ''}저희가 먼저 확인해 보길 권하는 순서예요. 앱의 공식 안내가 아니에요.</p>`;
}
