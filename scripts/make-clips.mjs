// Makes the 5 second check clip (static/) and the known-answer clips used in tests (test/clips/).
import { execFileSync } from 'node:child_process';
import { mkdirSync } from 'node:fs';
mkdirSync('static', { recursive: true }); mkdirSync('test/clips', { recursive: true });
const ff = (...a) => execFileSync('ffmpeg', ['-hide_banner', '-loglevel', 'error', '-y', ...a], { stdio: 'inherit' });
const enc = ['-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'aac', '-movflags', '+faststart'];
const src = 'static/check-clip.mp4';
// Flat grey everywhere except a white box in the middle with a black bar moving through it.
ff('-f', 'lavfi', '-i', 'color=0x808080:s=1920x1080:r=30:d=5', '-f', 'lavfi', '-i', 'color=black:s=48x130:r=30:d=5',
  '-f', 'lavfi', '-i', 'sine=frequency=440:duration=5:sample_rate=48000',
  '-filter_complex', "[0]drawbox=x=672:y=475:w=576:h=130:color=white:t=fill[b];[b][1]overlay=x='672+528*t/5':y=475[v];[2]volume=0.4[a]",
  '-map', '[v]', '-map', '[a]', '-t', '5', ...enc, src);
const vf = (out, f, ...rest) => ff('-i', src, '-vf', f, ...rest, ...enc, out);
const text = (s, size, alpha, x, y, color = 'white') =>
  `drawtext=fontfile='C\\:/Windows/Fonts/malgunbd.ttf':text='${s}':fontsize=${size}:fontcolor=${color}@${alpha}:x=${x}:y=${y}`;
const T = 'test/clips/';
vf(T + 'clean.mp4', 'null');
vf(T + 'clean-720.mp4', 'scale=1280:720');
vf(T + 'clean-lowrate.mp4', 'scale=854:480', '-b:v', '300k');
vf(T + 'mark-corner.mp4', text('SAMPLE', 60, 0.6, 'w-tw-50', 'h-th-40'));
vf(T + 'mark-faint.mp4', text('SAMPLE', 44, 0.25, 40, 40));
vf(T + 'mark-dark-720.mp4', text('SAMPLE', 60, 0.5, 'w-tw-50', 40, 'black') + ',scale=1280:720');
vf(T + 'bright-shift.mp4', 'eq=brightness=0.06:contrast=0.92');
vf(T + 'silent.mp4', 'null', '-an');
vf(T + 'portrait.mp4', 'scale=1080:-2,pad=1080:1920:0:(oh-ih)/2');
ff('-i', src, '-f', 'lavfi', '-i', 'color=0x202040:s=1920x1080:r=30:d=2', '-f', 'lavfi', '-i', 'anullsrc=r=48000:cl=mono:d=2',
  '-filter_complex', '[0:v][0:a][1:v][2:a]concat=n=2:v=1:a=1[v][a]', '-map', '[v]', '-map', '[a]', ...enc, T + 'outro.mp4');
ff('-f', 'lavfi', '-i', 'testsrc=s=1280x720:r=30:d=4', '-an', ...enc, T + 'other-video.mp4');
// Cases an outside review found the first version missed or misread.
const box = (x, y, w, h, c = 'white', when = '') => `drawbox=x=${x}:y=${y}:w=${w}:h=${h}:color=${c}:t=fill${when ? `:enable='${when}'` : ''}`;
vf(T + 'end-card-inside.mp4', box(0, 0, 1920, 1080, '0x202040', 'gte(t,4)'));
vf(T + 'logo-first.mp4', box(1700, 1000, 30, 30, 'white', 'lt(t,1.5)'));
vf(T + 'logo-last.mp4', box(1700, 1000, 30, 30, 'white', 'gte(t,3.5)'));
vf(T + 'logo-small.mp4', box(1815, 951, 18, 18));
vf(T + 'logo-small-4k.mp4', 'scale=3840:2160,' + box(3630, 1902, 36, 36));
vf(T + 'mark-near-box.mp4', box(720, 400, 480, 36));
vf(T + 'mark-pale.mp4', box(1500, 940, 300, 96, '0x888888'));
vf(T + 'logo-late.mp4', text('SAMPLE', 60, 0.6, 'w-tw-50', 'h-th-40') + ":enable='gte(t,2)'");
ff('-i', src, '-f', 'lavfi', '-i', 'color=white:s=160x60:r=30:d=5', '-filter_complex', "[0:v][1:v]overlay=x='100+300*floor(t)':y=100[v]", '-map', '[v]', '-map', '0:a', ...enc, T + 'mark-moving.mp4');
vf(T + 'two-marks.mp4', box(60, 60, 120, 40) + ',' + box(1740, 980, 120, 40));
vf(T + 'bars.mp4', 'scale=1920:1072,pad=1920:1080:0:4:black');
vf(T + 'short.mp4', 'null', '-t', '2');
vf(T + 'fps24.mp4', 'fps=24'); vf(T + 'fps60.mp4', 'fps=60');
vf(T + 'full-range.mp4', 'scale=out_range=full', '-color_range', 'pc');
vf(T + 'other-sound.mp4', 'null', '-af', 'aeval=0.05*sin(5655*t):c=same');
vf(T + 'half-sound.mp4', 'null', '-af', "volume=0:enable='gte(t,2)'");
// Example shown on the site. Clearly our own fake mark, not any vendor's.
vf('static/example.mp4', text('예시 워터마크', 58, 0.6, 'w-tw-60', 'h-th-50') + ',scale=1280:720');
// The same example as a still, for the first screen before the check has run.
ff('-ss', '2', '-i', 'static/example.mp4', '-frames:v', '1', '-vf', 'scale=960:540', '-q:v', '3', 'static/example.jpg');
