// How to save without a watermark. Used by the result screen and by each app's own page.
// Only what the maker's page says goes under the app's name. The general list is ours and says so.
const GENERAL = ['영상 맨 끝에 앱 로고가 나오는 장면이 붙었는지 보고, 있으면 지우세요.', '템플릿이나 유료 표시가 붙은 효과, 글꼴을 썼다면 빼세요.', '저장 창에 워터마크나 로고를 끄는 항목이 있는지 보세요.'];
const list = (steps, esc) => `<ol class="fixsteps">${steps.map(s => `<li>${esc(s)}</li>`).join('')}</ol>`;
export function fixHtml(t, esc) {
  const f = t?.fix;
  if (f) return `<p class="fixsay ${f.free ? 'can' : 'cannot'}">${esc(f.title)}</p>${list(f.steps, esc)}<p class="note">${esc(f.note)} <a href="${f.source}" rel="noopener">${esc(t.name)} 공식 안내</a> (${f.read}에 읽음)</p>`;
  return `<p class="fixsay">${t?.mark === 'no' ? '홈페이지에는 워터마크가 없다고 해요. 붙었다면 이것부터 보세요.' : '이 순서로 확인해 보세요.'}</p>${list(GENERAL, esc)}<p class="note">${t ? `${esc(t.name)} 홈페이지에서 없애는 방법을 찾지 못해서, ` : ''}저희가 먼저 확인해 보길 권하는 순서예요. 앱의 공식 안내가 아니에요.</p>`;
}
