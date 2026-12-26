// Runs the pixel and sound logic on real encoded clips, decoded with ffmpeg.
import test from 'node:test';
import assert from 'node:assert/strict';
import { execFile } from 'node:child_process';
import { promisify } from 'node:util';
import { existsSync } from 'node:fs';
import { readFrame, judge, judgeTone, GRID } from '../src/analyze.js';
const ex = promisify(execFile), opt = { maxBuffer: 1e9, encoding: 'buffer' };
async function run(file) {
  const p = 'test/clips/' + file;
  const [a, b, v, s] = await Promise.all([
    ex('ffprobe', ['-v', 'error', '-select_streams', 'v', '-show_entries', 'stream=width,height', '-of', 'csv=p=0', p]),
    ex('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]),
    ex('ffmpeg', ['-v', 'error', '-i', p, '-vf', `fps=4,scale=${GRID.w}:${GRID.h}`, '-f', 'rawvideo', '-pix_fmt', 'rgba', '-'], opt),
    ex('ffmpeg', ['-v', 'error', '-i', p, '-vn', '-ac', '1', '-ar', '44100', '-f', 'f32le', '-'], opt).catch(() => null)]);
  const [width, height] = a.stdout.toString().trim().split(',').map(Number), duration = +b.stdout.toString();
  const raw = v.stdout, size = GRID.w * GRID.h * 4, frames = [];
  for (let i = 0; (i + 1) * size <= raw.length; i++) frames.push({ t: i / 4, ...readFrame(raw.subarray(i * size, (i + 1) * size)) });
  const audio = s ? judgeTone([new Float32Array(new Uint8Array(s.stdout).buffer)], 44100) : null;
  return judge({ width, height, duration, frames, audio });
}
const said = r => ({ mark: r.mark.found ? 'yes' : r.mark.maybe ? 'maybe' : 'no', bars: r.bars, extra: r.extra.found, longer: r.length.longer, shorter: r.length.shorter });
const CLEAN = { mark: 'no', bars: false, extra: false, longer: false, shorter: false };
const cases = {
  'clean.mp4': {}, 'clean-720.mp4': {}, 'clean-lowrate.mp4': {}, 'bright-shift.mp4': {}, 'fps24.mp4': {}, 'fps60.mp4': {}, 'full-range.mp4': {},
  'mark-corner.mp4': { mark: 'yes', where: '오른쪽 아래' }, 'mark-faint.mp4': { mark: 'yes', where: '왼쪽 위' }, 'mark-dark-720.mp4': { mark: 'yes', where: '오른쪽 위' },
  'mark-pale.mp4': { mark: 'yes', where: '오른쪽 아래' }, 'mark-near-box.mp4': { mark: 'yes', where: '한가운데' }, 'mark-moving.mp4': { mark: 'yes' },
  'logo-small.mp4': { mark: 'yes', where: '오른쪽 아래' }, 'logo-small-4k.mp4': { mark: 'yes', where: '오른쪽 아래' }, 'logo-late.mp4': { mark: 'yes', where: '오른쪽 아래' },
  'logo-first.mp4': { mark: 'maybe', where: '오른쪽 아래' }, 'logo-last.mp4': { mark: 'maybe', where: '오른쪽 아래' }, 'two-marks.mp4': { mark: 'yes', where: '왼쪽 위, 오른쪽 아래' },
  'bars.mp4': { bars: true }, 'end-card-inside.mp4': { extra: true }, 'outro.mp4': { extra: true, longer: true }, 'short.mp4': { shorter: true },
};
for (const f of ['real-capcut.mp4', 'real-clipchamp.mp4']) if (existsSync('test/clips/' + f)) cases[f] = {}; // real exports, kept off the repository
for (const [f, { where, ...want }] of Object.entries(cases)) test(f, { concurrency: 4 }, async () => {
  const r = await run(f); assert.deepEqual(said(r), { ...CLEAN, ...want }); if (where) assert.equal(r.mark.where, where);
});
test('720 is reported as reduced', async () => { assert.equal((await run('clean-720.mp4')).size.reduced, true); assert.equal((await run('clean.mp4')).size.reduced, false); });
test('a late logo is shown on a frame that has it', async () => assert.ok((await run('logo-late.mp4')).mark.t >= 2));
test('portrait and unrelated files are refused', async () => { assert.equal((await run('portrait.mp4')).reason, 'ratio'); assert.equal((await run('other-video.mp4')).reason, 'not-clip'); });
for (const [f, want] of [['clean.mp4', 'ok'], ['clean-lowrate.mp4', 'ok'], ['other-sound.mp4', 'other'], ['half-sound.mp4', 'part'], ['silent.mp4', null]])
  test('sound of ' + f, async () => assert.equal((await run(f)).audio, want));
