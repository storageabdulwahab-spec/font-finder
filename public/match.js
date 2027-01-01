// Free, in-browser helpers: draw words in a font, and measure how alike two lines of text look.
import { FONTS, FONT_BY_NAME, ALWAYS_FOR_SANS, nearestWeight } from './fonts.js';

const canvas = (w, h) => Object.assign(document.createElement('canvas'), { width: w, height: h });

// Download one font from Google Fonts. Returns false if it cannot be loaded.
const loaded = new Map();
export function loadFont(font, weight) {
  const w = nearestWeight(font, weight);
  const key = `${font.name}:${w}`;
  if (!loaded.has(key)) {
    const job = new Promise((resolve) => {
      const link = document.createElement('link');
      link.rel = 'stylesheet';
      link.href = `https://fonts.googleapis.com/css2?family=${font.name.replaceAll(' ', '+')}:wght@${w}&display=swap`;
      const timer = setTimeout(() => resolve(false), 8000);
      const done = (ok) => { clearTimeout(timer); resolve(ok); };
      link.onerror = () => done(false);
      link.onload = () => document.fonts.load(`${w} 40px "${font.name}"`).then((f) => done(f.length > 0), () => done(false));
      document.head.append(link);
    });
    job.then((ok) => { if (!ok) loaded.delete(key); }); // so "Try again" really tries again
    loaded.set(key, job);
  }
  return loaded.get(key);
}

// Write black words on white, using a font that has been loaded.
export function drawWords(text, font, weight, spacing = 0, size = 100) {
  const spec = `${nearestWeight(font, weight)} ${size}px "${font.name}"`;
  const probe = canvas(1, 1).getContext('2d');
  probe.font = spec;
  const width = Math.ceil(probe.measureText(text).width + size + Math.max(0, spacing) * text.length);
  const c = canvas(Math.min(width, 6000), Math.ceil(size * 2));
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#000';
  g.font = spec;
  g.textBaseline = 'alphabetic';
  if (spacing && 'letterSpacing' in g) g.letterSpacing = `${spacing}px`; // not in very old browsers
  g.fillText(text, size / 2, size * 1.4);
  return c;
}

// Remove specks (dust, paper texture, decorations) from the ink map. Dots of "i" and full stops stay.
function removeSpecks(ink, w, h) {
  const seen = new Uint8Array(w * h), blobs = [];
  for (let i = 0; i < ink.length; i++) {
    if (!ink[i] || seen[i]) continue;
    const stack = [i], px = [];
    seen[i] = 1;
    let x0 = w, x1 = 0, y0 = h, y1 = 0;
    while (stack.length) {
      const p = stack.pop(), x = p % w, y = (p / w) | 0;
      px.push(p);
      x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
      for (let dy = -1; dy <= 1; dy++) for (let dx = -1; dx <= 1; dx++) {
        const nx = x + dx, ny = y + dy, n = ny * w + nx;
        if (nx >= 0 && ny >= 0 && nx < w && ny < h && ink[n] && !seen[n]) { seen[n] = 1; stack.push(n); }
      }
    }
    blobs.push({ px, x0, x1, y0, y1, w: x1 - x0 + 1, h: y1 - y0 + 1 });
  }
  if (!blobs.length) return;
  // The letters are the tall blobs. They show where the line of text is.
  const tallest = Math.max(...blobs.map((b) => b.h));
  const letters = blobs.filter((b) => b.h > tallest * 0.45);
  const middle = (list) => list.sort((a, b) => a - b)[list.length >> 1];
  const top = middle(letters.map((b) => b.y0)), bottom = middle(letters.map((b) => b.y1));
  const H = bottom - top + 1;
  // How thick are the letter strokes? The middle length of the ink runs across the letters.
  const runs = [];
  for (const l of letters) {
    let run = 0, last = -2;
    for (const p of l.px.slice().sort((a, b) => a - b)) {
      if (p === last + 1 && p % w) run++;
      else { if (run) runs.push(run); run = 1; }
      last = p;
    }
    if (run) runs.push(run);
  }
  const stroke = runs.length ? middle(runs) : 1;
  for (const b of blobs) {
    const big = Math.max(b.w, b.h);
    if (big >= tallest * 0.17) continue;
    // Small marks stay only where punctuation belongs: above a letter (dot of "i") or on the baseline (full stop).
    const dot = letters.some((l) => b.x1 >= l.x0 - 2 && b.x0 <= l.x1 + 2 && b.y1 <= l.y0 + H * 0.15 && l.y0 - b.y1 < H * 0.6);
    const stop = Math.abs(b.y1 - bottom) <= H * 0.08 && big >= tallest * 0.07
      && letters.some((l) => b.x0 - l.x1 < H * 0.6 && l.x0 - b.x1 < H * 0.6); // and close to a letter
    if ((!dot && !stop) || b.px.length < stroke * stroke * 0.45) for (const p of b.px) ink[p] = 0;
  }
}

// Cut the line into pieces (usually single letters) wherever there is an empty column.
function letterPieces(ink, w, h) {
  const pieces = [];
  let start = -1;
  for (let x = 0; x <= w; x++) {
    let used = false;
    for (let y = 0; y < h && x < w; y++) if (ink[y * w + x]) { used = true; break; }
    if (used && start < 0) start = x;
    if (!used && start >= 0) {
      let y0 = h, y1 = 0;
      for (let y = 0; y < h; y++) for (let i = start; i < x; i++) if (ink[y * w + i]) { y0 = Math.min(y0, y); y1 = Math.max(y1, y); }
      pieces.push({ x: start, y: y0, w: x - start, h: y1 - y0 + 1 });
      start = -1;
    }
  }
  return pieces;
}

// Reduce a picture to "ink or not ink", cut off the empty edges, and scale to one height.
export function inkShape(source, { clean: tidy = false, height = 64 } = {}) {
  const { width: w, height: h } = source;
  const data = source.getContext('2d', { willReadFrequently: true }).getImageData(0, 0, w, h).data;
  const grey = new Uint8Array(w * h);
  const count = new Array(256).fill(0);
  for (let i = 0; i < grey.length; i++) {
    grey[i] = (data[i * 4] * 299 + data[i * 4 + 1] * 587 + data[i * 4 + 2] * 114) / 1000;
    count[grey[i]]++;
  }
  // Find the best dividing line between dark and light (Otsu's method).
  let total = 0;
  count.forEach((n, v) => (total += n * v));
  let cut = 127, best = -1, n0 = 0, s0 = 0;
  for (let v = 0; v < 256; v++) {
    n0 += count[v]; s0 += count[v] * v;
    const n1 = grey.length - n0;
    if (!n0 || !n1) continue;
    const score = n0 * n1 * (s0 / n0 - (total - s0) / n1) ** 2;
    if (score > best) { best = score; cut = v; }
  }
  // The colour around the edge is the background.
  let dark = 0, edge = 0;
  for (let x = 0; x < w; x++) for (const y of [0, h - 1]) { edge++; if (grey[y * w + x] <= cut) dark++; }
  for (let y = 0; y < h; y++) for (const x of [0, w - 1]) { edge++; if (grey[y * w + x] <= cut) dark++; }
  const inkIsLight = dark > edge / 2;
  const isInk = (v) => (inkIsLight ? v > cut : v <= cut);

  const map = new Uint8Array(w * h);
  for (let i = 0; i < map.length; i++) map[i] = isInk(grey[i]) ? 1 : 0;
  if (tidy) removeSpecks(map, w, h);
  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (map[y * w + x]) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (x1 < 0) return null;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  // Black ink on white, so the pictures the AI sees are all alike.
  const clean = canvas(bw, bh);
  const g = clean.getContext('2d');
  const img = g.createImageData(bw, bh);
  const cut2 = new Uint8Array(bw * bh);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    cut2[y * bw + x] = map[(y + y0) * w + (x + x0)];
    const v = cut2[y * bw + x] ? 0 : 255;
    img.data.set([v, v, v, 255], (y * bw + x) * 4);
  }
  g.putImageData(img, 0, 0);
  const outW = Math.max(1, Math.min(2000, Math.round((bw * height) / bh)));
  return { clean, width: outW, height, ratio: bw / bh, pieces: letterPieces(cut2, bw, bh) };
}

function pixels(shape, width) {
  const c = canvas(width, shape.height);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.fillRect(0, 0, width, shape.height);
  g.drawImage(shape.clean, 0, 0, width, shape.height);
  return g.getImageData(0, 0, width, shape.height).data;
}

// 0 = nothing alike, 100 = the same shape.
export function similarity(a, b) {
  if (!a || !b) return 0;
  const A = pixels(a, a.width), B = pixels(b, a.width);
  let overlap = 0, any = 0;
  for (let i = 0; i < A.length; i += 4) {
    const p = 1 - A[i] / 255, q = 1 - B[i] / 255;
    overlap += Math.min(p, q);
    any += Math.max(p, q);
  }
  const widthMatch = Math.min(a.width, b.width) / Math.max(a.width, b.width);
  return any ? Math.round(100 * (overlap / any) * widthMatch ** 2) : 0;
}

// One piece of a line, stretched to a standard box.
function tile(shape, p) {
  const c = canvas(24, 32);
  const g = c.getContext('2d', { willReadFrequently: true });
  g.fillStyle = '#fff';
  g.fillRect(0, 0, 24, 32);
  g.drawImage(shape.clean, p.x, p.y, p.w, p.h, 0, 0, 24, 32);
  return g.getImageData(0, 0, 24, 32).data;
}

const closer = (a, b) => Math.min(a, b) / Math.max(a, b);

// Compare letter by letter, so the space between letters does not matter. null if the pieces do not line up.
function letterScore(a, b) {
  if (a.pieces.length < 3 || a.pieces.length !== b.pieces.length) return null;
  a.tiles ??= a.pieces.map((p) => tile(a, p));
  let total = 0;
  for (let n = 0; n < a.pieces.length; n++) {
    const p = a.pieces[n], q = b.pieces[n];
    const A = a.tiles[n], B = tile(b, q);
    let overlap = 0, any = 0;
    for (let i = 0; i < A.length; i += 4) {
      const u = 1 - A[i] / 255, v = 1 - B[i] / 255;
      overlap += Math.min(u, v);
      any += Math.max(u, v);
    }
    const width = closer(p.w / a.clean.height, q.w / b.clean.height); // letter width
    const tall = closer(p.h / a.clean.height, q.h / b.clean.height);  // letter height
    total += any ? (overlap / any) * width * tall : 0;
  }
  return (100 * total) / a.pieces.length;
}

// Draw the words in one font, with the letter spacing adjusted to fit the original, and score it.
function tryFont(font, weight, text, original) {
  let shape = inkShape(drawWords(text, font, weight));
  if (!shape) return null;
  const gaps = [...text].length - 1;
  let spacing = 0;
  if (gaps > 0) {
    const inkHeight = shape.clean.height; // in pixels, at the drawing size
    spacing = Math.min(60, Math.max(-6, ((original.ratio - shape.ratio) * inkHeight) / gaps));
    if (Math.abs(spacing) > 1) shape = inkShape(drawWords(text, font, weight, spacing)) || shape;
    else spacing = 0;
  }
  const line = similarity(original, shape);
  const letters = letterScore(original, shape);
  const mixed = letters === null ? line * 0.9 : 0.65 * letters + 0.35 * line;
  // A font that needs a lot of squeezing or stretching is a little less likely.
  return { font, weight, shape, score: Math.round(mixed * (1 - Math.abs(spacing) / 250)) };
}

// One picture with each candidate on its own lettered row (the AI is not told the font names).
export function makeSheet(shapes) {
  const rowH = 64, gap = 24, label = 60;
  const widest = Math.max(...shapes.map((s) => s.width));
  const scale = Math.min(1, 1200 / widest);
  const c = canvas(Math.ceil(label + widest * scale + gap), shapes.length * (rowH * scale + gap) + gap);
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  shapes.forEach((s, i) => {
    const y = gap + i * (rowH * scale + gap);
    g.fillStyle = '#c00';
    g.font = 'bold 26px sans-serif';
    g.textBaseline = 'middle';
    g.fillText(String.fromCharCode(65 + i), 16, y + (rowH * scale) / 2);
    g.drawImage(s.clean, label, y, s.width * scale, rowH * scale);
  });
  return c;
}

// A copy of a picture with white space around it, small enough to send.
export function padded(source, maxWidth = 1200) {
  const scale = Math.min(1, maxWidth / source.width);
  const w = Math.max(1, Math.round(source.width * scale)), h = Math.max(1, Math.round(source.height * scale));
  const c = canvas(w + 32, h + 32);
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.drawImage(source, 16, 16, w, h);
  return c;
}

// Try a font at the given thicknesses and keep the closest one.
async function bestOf(font, weights, text, original) {
  let best = null;
  for (const weight of [...new Set(weights.map((w) => nearestWeight(font, w)))]) {
    if (!(await loadFont(font, weight))) continue;
    const tried = tryFont(font, weight, text, original);
    if (tried && (!best || tried.score > best.score)) best = tried;
  }
  return best;
}

// Choose which fonts the AI will compare. The AI's suggestions are not enough on their own, so the
// browser also checks every font of the same style and adds the closest shapes.
export const MAX_ROWS = 14;
export async function pickCandidates(original, text, reading) {
  const styles = reading.style === 'sans' ? ['sans', 'display'] : [reading.style];
  const same = FONTS.filter((f) => styles.includes(f.style));
  const screened = (await Promise.all(same.map((f) => bestOf(f, [reading.weight], text, original)))).filter(Boolean);
  screened.sort((a, b) => b.score - a.score);
  // Second look at the closest ones, with other thicknesses, before choosing.
  const w = reading.weight;
  const around = [w, w - 100, w + 100, w - 200, w + 200];
  const closest = (await Promise.all(screened.slice(0, 26).map((r) => bestOf(r.font, around, text, original)))).filter(Boolean);
  closest.sort((a, b) => b.score - a.score);

  const always = reading.style === 'sans' ? ALWAYS_FOR_SANS : [];
  const fromAi = reading.candidates.filter((n) => !always.includes(n)).slice(0, 8);
  const fromShape = closest.slice(0, 7).map((r) => r.font.name);
  // Order matters if there are more than MAX_ROWS: the must-haves, then the closest shapes, then the AI's others.
  const names = [...new Set([...always, ...fromAi.slice(0, 3), ...fromShape, ...fromAi])].slice(0, MAX_ROWS);

  const rows = await Promise.all(names.map((n) => bestOf(FONT_BY_NAME.get(n), around, text, original)));
  return rows.filter(Boolean).sort((a, b) => b.score - a.score);
}
