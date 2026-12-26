// Draws the share pictures (1200x630) listed by build.mjs into static/og/. Needs Chrome and ffmpeg. Run after a build, then build again.
import { readFileSync, writeFileSync, mkdirSync, mkdtempSync, rmSync } from 'node:fs';
import { execFileSync } from 'node:child_process';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { pathToFileURL } from 'node:url';
const CHROME = process.env.CHROME || 'C:/Program Files/Google/Chrome/Application/chrome.exe';
const cards = JSON.parse(readFileSync('data/raw/cards.json', 'utf8')), dir = mkdtempSync(join(tmpdir(), 'cards-')), PER = 12;
const esc = s => s.replace(/[&<>]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;' }[c]));
mkdirSync('static/og', { recursive: true });
for (let i = 0; i < cards.length; i += PER) {
  const part = cards.slice(i, i + PER), html = join(dir, `${i}.html`), png = join(dir, `${i}.png`);
  writeFileSync(html, `<!doctype html><meta charset="utf-8"><style>*{box-sizing:border-box;margin:0}body{width:1200px;word-break:keep-all;font-family:Pretendard,"Malgun Gothic",sans-serif}
div{height:630px;background:#808080;position:relative;padding:70px}p{background:#fff;color:#111;font-size:68px;font-weight:700;line-height:1.3;letter-spacing:-.03em;padding:44px 50px;max-width:1060px;text-wrap:balance}b{position:absolute;left:70px;bottom:60px;color:#fff;font-size:34px}i{position:absolute;right:70px;bottom:60px;width:170px;height:70px;border:5px solid #d4121b}</style>${part.map(c => `<div><p>${esc(c.text)}</p><b>저장 리허설</b><i></i></div>`).join('')}`);
  execFileSync(CHROME, ['--headless=new', '--disable-gpu', '--hide-scrollbars', `--user-data-dir=${join(dir, 'p')}`, `--window-size=1200,${630 * part.length}`, `--screenshot=${png}`, pathToFileURL(html).href], { stdio: 'ignore' });
  part.forEach((c, k) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', '-i', png, '-vf', `crop=1200:630:0:${630 * k}`, '-frames:v', '1', 'static/' + c.file]));
}
rmSync(dir, { recursive: true, force: true, maxRetries: 5, retryDelay: 300 });
console.log('drew', cards.length, 'share pictures');
