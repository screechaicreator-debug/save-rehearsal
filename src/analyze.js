// Judges an exported copy of the check clip. Pure pixel logic is in readFrame() and judge(); the browser part reads frames.
// Because we know what the clip looked like, anything else in the flat grey area was added by the editor.
export const CLIP = { width: 1920, height: 1080, seconds: 5, tone: 440 };
export const GRID = { w: 960, h: 540, cell: 24 };
const BOX = { x0: 0.35, x1: 0.65, y0: 0.44, y1: 0.56 }; // white box, as fractions of the frame
const W = GRID.w, H = GRID.h, COLS = W / GRID.cell, ROWS = Math.ceil(H / GRID.cell);
const PAD = 7; // pixels around the white box that are not judged: its edge blurs when the file is squeezed or resized
const X0 = BOX.x0 * W - PAD, X1 = BOX.x1 * W + PAD, Y0 = BOX.y0 * H - PAD, Y1 = BOX.y1 * H + PAD;
const DIFF = 5, AREA = 12, WEIGHT = 150; // a patch counts when it is at least this different, this big and this strong in total

/** One RGBA frame of GRID.w x GRID.h -> is it the check clip, which cells hold something added, and are there new borders. */
export function readFrame(px) {
  let white = 0, black = 0, n = 0;
  for (let y = Math.ceil(BOX.y0 * H) + 4; y < BOX.y1 * H - 4; y += 2)
    for (let x = Math.ceil(BOX.x0 * W) + 4; x < BOX.x1 * W - 4; x += 2) {
      const i = (y * W + x) * 4, l = (px[i] + px[i + 1] + px[i + 2]) / 3;
      n++; if (l > 185) white++; else if (l < 70) black++;
    }
  const med = [0, 1, 2].map(ch => {
    const h = new Uint32Array(256); let c = 0;
    for (let i = ch; i < px.length; i += 16) { h[px[i]]++; c++; }
    let s = 0, v = 0; while (s + h[v] < c / 2) s += h[v++];
    return v;
  });
  const isClip = white / n > 0.7 && black / n > 0.02 && black / n < 0.2 &&
    Math.max(...med) - Math.min(...med) < 24 && med[1] > 70 && med[1] < 190;
  const cells = new Set(); let bars = false;
  if (!isClip) return { isClip, cells, bars };
  const off = new Uint8Array(W * H);
  for (let y = 0, p = 0; y < H; y++) for (let x = 0; x < W; x++, p++) {
    if (x >= X0 && x < X1 && y >= Y0 && y < Y1) continue;
    const i = p * 4, d = Math.max(Math.abs(px[i] - med[0]), Math.abs(px[i + 1] - med[1]), Math.abs(px[i + 2] - med[2]));
    if (d > DIFF) off[p] = d;
  }
  // New borders: whole rows or columns, counted in from an edge.
  const line = (start, step, len) => { let k = 0; for (let i = 0, p = start; i < len; i++, p += step) if (off[p]) k++; return k > len * 0.95; };
  const clear = (start, step, len) => { for (let i = 0, p = start; i < len; i++, p += step) off[p] = 0; bars = true; };
  const strip = (at, step, len, max) => { let k = 0; while (k < max && line(at(k), step, len)) k++; for (let i = 0; i < k; i++) clear(at(i), step, len); return k; };
  const top = strip(k => k * W, 1, W, H / 3), low = strip(k => (H - 1 - k) * W, 1, W, H / 3), mid = H - top - low;
  strip(k => top * W + k, W, mid, W / 3); strip(k => top * W + W - 1 - k, W, mid, W / 3);
  // Everything else that differs, as connected patches. A patch is measured whole, so where it falls on the grid does not matter.
  const stack = [];
  for (let s = 0; s < off.length; s++) if (off[s]) {
    let area = 0, weight = 0; const mine = new Set();
    stack.push(s); weight += off[s]; off[s] = 0;
    while (stack.length) {
      const p = stack.pop(), x = p % W, y = (p - x) / W;
      area++; mine.add(Math.floor(y / GRID.cell) * COLS + Math.floor(x / GRID.cell));
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const a = x + dx, b = y + dy, q = b * W + a;
        if (a >= 0 && a < W && b >= 0 && b < H && off[q]) { weight += off[q]; off[q] = 0; stack.push(q); }
      }
    }
    if (area >= AREA && weight >= WEIGHT) for (const c of mine) cells.add(c);
  }
  return { isClip, cells, bars };
}

const place = cells => {
  let x = 0, y = 0; for (const c of cells) { x += c % COLS + 0.5; y += Math.floor(c / COLS) + 0.5; }
  x = x / cells.length * GRID.cell / W; y = y / cells.length * GRID.cell / H;
  const v = y < 0.36 ? '위' : y > 0.64 ? '아래' : '가운데', h = x < 0.36 ? '왼쪽' : x > 0.64 ? '오른쪽' : '가운데';
  return v === h ? '한가운데' : h === '가운데' ? v + '쪽 가운데' : v === '가운데' ? h + ' 가운데' : h + ' ' + v;
};
/** Cells that touch (one empty cell between letters is allowed) make one area. */
function areas(cells) {
  const left = new Set(cells), out = [];
  for (const s of cells) if (left.delete(s)) {
    const g = [s];
    for (const c of g) for (const o of [...left]) if (Math.abs(o % COLS - c % COLS) <= 2 && Math.abs(Math.floor(o / COLS) - Math.floor(c / COLS)) <= 2) { left.delete(o); g.push(o); }
    out.push(g);
  }
  return out;
}

/** frames: [{t, isClip, cells, bars}] in time order. audio: 'ok' | 'part' | 'other' | 'none' | null (could not read). */
export function judge({ width, height, duration, frames, audio }) {
  if (Math.abs(width / height - 16 / 9) >= 0.03) return { ok: false, reason: 'ratio' };
  const clip = frames.filter(f => f.isClip);
  if (clip.length < 3) return { ok: false, reason: 'not-clip' };
  const often = Math.max(2, clip.length * 0.4), count = new Map(), marked = clip.filter(f => f.cells.size);
  for (const f of marked) for (const c of f.cells) count.set(c, (count.get(c) || 0) + 1);
  const found = marked.length >= often, steady = [...count].filter(([, n]) => n >= often).map(([c]) => c);
  const best = marked.reduce((a, f) => f.cells.size > (a?.cells.size || 0) ? f : a, null); // clearest frame to show
  const cells = steady.length ? steady : best ? [...best.cells] : [], groups = areas(cells), names = [...new Set(groups.map(place))];
  const first = clip[0].t, last = clip.at(-1).t, other = frames.filter(f => !f.isClip);
  const before = other.some(f => f.t < first), after = other.some(f => f.t > last), between = other.some(f => f.t > first && f.t < last);
  return {
    ok: true,
    mark: { found, maybe: !found && marked.length > 0, moving: found && !steady.length, groups, t: best ? best.t : null,
      where: !cells.length ? '' : names.length > 3 ? '화면 여러 곳' : names.join(', ') },
    bars: clip.filter(f => f.bars).length >= often,
    size: { width, height, reduced: height < CLIP.height - 8 },
    extra: { found: before || after || between, before, after, between, t: other.length ? other[0].t : null },
    length: { seconds: duration, longer: duration > CLIP.seconds + 0.5, shorter: duration < CLIP.seconds - 0.5 },
    audio
  };
}

/** Is our 440 Hz tone still there? channels: Float32Array[], judged per quarter second on the best channel. */
export function judgeTone(channels, rate) {
  const step = Math.floor(rate / 4), need = CLIP.seconds * 4 - 2, k = 2 * Math.cos(2 * Math.PI * CLIP.tone / rate);
  let best = 'none'; const rank = { none: 0, other: 1, part: 2, ok: 3 };
  for (const d of channels) {
    let tone = 0, sound = 0;
    for (let o = 0; o + step <= d.length; o += step) {
      let e = 0, a = 0, b = 0;
      for (let i = o; i < o + step; i++) { e += d[i] * d[i]; const s = d[i] + k * a - b; b = a; a = s; }
      if (Math.sqrt(e / step) < 0.002) continue;
      sound++; if (2 * (a * a + b * b - k * a * b) / (step * e) > 0.5) tone++; // share of the energy that is our tone
    }
    const r = tone >= need ? 'ok' : tone ? 'part' : sound ? 'other' : 'none';
    if (rank[r] > rank[best]) best = r;
  }
  return best;
}

const once = (el, ev, ms) => new Promise((res, rej) => {
  const t = setTimeout(() => done(rej, new Error('timeout ' + ev)), ms);
  const good = () => done(res), bad = () => done(rej, new Error('unreadable'));
  function done(f, v) { clearTimeout(t); el.removeEventListener(ev, good); el.removeEventListener('error', bad); f(v); }
  el.addEventListener(ev, good); el.addEventListener('error', bad);
});

async function sound(blob) {
  if (blob.size > 80e6) return null;
  try {
    const d = await new OfflineAudioContext(1, 44100, 44100).decodeAudioData(await blob.arrayBuffer());
    return judgeTone([...Array(d.numberOfChannels).keys()].map(c => d.getChannelData(c)), d.sampleRate);
  } catch { return null; }
}

/** Reads a video file in the browser. Nothing leaves the device. */
// onProgress(share done, canvas with the frame just read, true when something was added to it, number of frames)
export async function analyze(blob, onProgress = () => {}) {
  const v = document.createElement('video');
  v.muted = true; v.playsInline = true; v.preload = 'auto';
  const url = URL.createObjectURL(blob);
  try {
    const ready = once(v, 'loadeddata', 20000); v.src = url; v.load(); await ready;
    const { videoWidth: width, videoHeight: height, duration } = v;
    if (!width || !isFinite(duration)) return { ok: false, reason: 'unreadable' };
    const times = [];
    for (let t = 0.05; t < Math.min(duration - 0.1, 12); t += 0.25) times.push(t);
    if (duration > 12) for (let k = 4; k >= 1; k--) times.push(duration - k * 0.5);
    else times.push(Math.max(0, duration - 0.08));
    const cv = document.createElement('canvas'); cv.width = GRID.w; cv.height = GRID.h;
    const g = cv.getContext('2d', { willReadFrequently: true }); g.imageSmoothingQuality = 'high';
    const frames = []; let shot = null, most = -1;
    for (const [i, t] of times.entries()) {
      const s = once(v, 'seeked', 8000); v.currentTime = t; await s;
      g.drawImage(v, 0, 0, GRID.w, GRID.h);
      const f = readFrame(g.getImageData(0, 0, GRID.w, GRID.h).data);
      frames.push({ t, ...f });
      if (f.isClip && f.cells.size > most) { most = f.cells.size; shot = cv.toDataURL('image/png'); } // the frame that shows the mark best
      onProgress((i + 1) / times.length, cv, !f.isClip || f.cells.size > 0, times.length);
    }
    return { ...judge({ width, height, duration, frames, audio: await sound(blob) }), duration, shot };
  } catch { return { ok: false, reason: 'unreadable' }; }
  finally { v.removeAttribute('src'); URL.revokeObjectURL(url); }
}
