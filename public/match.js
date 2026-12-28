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
export function drawWords(text, font, weight, size = 100) {
  const spec = `${nearestWeight(font, weight)} ${size}px "${font.name}"`;
  const probe = canvas(1, 1).getContext('2d');
  probe.font = spec;
  const width = Math.ceil(probe.measureText(text).width + size);
  const c = canvas(Math.min(width, 6000), Math.ceil(size * 2));
  const g = c.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, c.width, c.height);
  g.fillStyle = '#000';
  g.font = spec;
  g.textBaseline = 'alphabetic';
  g.fillText(text, size / 2, size * 1.4);
  return c;
}

// Reduce a picture to "ink or not ink", cut off the empty edges, and scale to one height.
export function inkShape(source, height = 64) {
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

  let x0 = w, x1 = -1, y0 = h, y1 = -1;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) if (isInk(grey[y * w + x])) {
    x0 = Math.min(x0, x); x1 = Math.max(x1, x); y0 = Math.min(y0, y); y1 = Math.max(y1, y);
  }
  if (x1 < 0) return null;
  const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
  // Black ink on white, so the pictures the AI sees are all alike.
  const clean = canvas(bw, bh);
  const g = clean.getContext('2d');
  const img = g.createImageData(bw, bh);
  for (let y = 0; y < bh; y++) for (let x = 0; x < bw; x++) {
    const v = isInk(grey[(y + y0) * w + (x + x0)]) ? 0 : 255;
    img.data.set([v, v, v, 255], (y * bw + x) * 4);
  }
  g.putImageData(img, 0, 0);
  const outW = Math.max(1, Math.min(2000, Math.round((bw * height) / bh)));
  return { clean, width: outW, height };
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
    const shape = inkShape(drawWords(text, font, weight));
    if (!shape) continue;
    const score = similarity(original, shape);
    if (!best || score > best.score) best = { font, weight, shape, score };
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

  const always = reading.style === 'sans' ? ALWAYS_FOR_SANS : [];
  const fromAi = reading.candidates.filter((n) => !always.includes(n)).slice(0, 8);
  const fromShape = screened.slice(0, 6).map((r) => r.font.name);
  // Order matters if there are more than MAX_ROWS: the must-haves, then the closest shapes, then the AI's others.
  const names = [...new Set([...always, ...fromAi.slice(0, 3), ...fromShape, ...fromAi])].slice(0, MAX_ROWS);

  // The thickness may have been misread, so also try a step lighter and heavier.
  const w = reading.weight;
  const rows = await Promise.all(names.map((n) => bestOf(FONT_BY_NAME.get(n), [w, w - 100, w + 100, w - 200, w + 200], text, original)));
  return rows.filter(Boolean).sort((a, b) => b.score - a.score);
}
