import { FONTS, FONT_BY_NAME, downloadLink, source } from './fonts.js';
import { inkShape, makeSheet, padded, pickCandidates } from './match.js';

const $ = (id) => document.getElementById(id);
const view = $('view');
let image = null;   // the uploaded picture (stays in this browser)
let crop = null;    // the boxed part
let reading = null; // what the AI said about it
let practice = false;
let run = 0;        // goes up whenever the user starts something new, so old answers are ignored

fetch('/api/config').then((r) => r.json()).then((c) => { practice = c.practice; $('practice').hidden = !practice; }).catch(() => {});

// ---------- messages ----------
function status(text, { busy = false, retry = null } = {}) {
  $('status').hidden = !text;
  $('message').textContent = text || '';
  $('spinner').hidden = !busy;
  $('retry').hidden = !retry;
  $('retry').onclick = retry;
}
const ready = (id, on) => $(id).classList.toggle('waiting', !on);
function clearResults() { $('results').replaceChildren(); ready('step5', false); }

async function post(path, body) {
  let res;
  try {
    res = await fetch(path, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(body), signal: AbortSignal.timeout(45000) });
  } catch (err) {
    throw new Error(err.name === 'TimeoutError' ? 'This is taking too long.' : 'No connection. Check your internet.');
  }
  const data = await res.json().catch(() => null);
  if (!res.ok || !data) throw new Error(data?.error || 'Something went wrong.');
  return data;
}

// ---------- step 1: upload ----------
async function open(file) {
  if (!file) return;
  if (!['image/png', 'image/jpeg', 'image/webp'].includes(file.type)) return status('Please choose a PNG, JPG or WebP image.');
  if (file.size > 15e6) return status('That image is too big. Please use one under 15 MB.');
  try { image = await createImageBitmap(file); } catch { return status('That image could not be opened. Try another one.'); }
  run++;
  const scale = Math.min(1, 1600 / Math.max(image.width, image.height));
  view.width = Math.round(image.width * scale);
  view.height = Math.round(image.height * scale);
  drawView();
  view.hidden = $('whole').hidden = false;
  ready('step2', true);
  crop = reading = null;
  $('words').value = '';
  $('words').disabled = $('find').disabled = true;
  ready('step3', false); ready('step4', false); clearResults();
  status('Now drag a box around one line of text.');
  $('step2').scrollIntoView({ behavior: 'smooth' });
}
$('file').onchange = (e) => { open(e.target.files[0]); e.target.value = ''; };
const drop = $('drop');
for (const name of ['dragenter', 'dragover']) drop.addEventListener(name, (e) => { e.preventDefault(); drop.classList.add('over'); });
for (const name of ['dragleave', 'drop']) drop.addEventListener(name, () => drop.classList.remove('over'));
drop.addEventListener('drop', (e) => { e.preventDefault(); open(e.dataTransfer.files[0]); });
// Stop the browser from opening a file dropped beside the box.
addEventListener('dragover', (e) => e.preventDefault());
addEventListener('drop', (e) => e.preventDefault());

// ---------- step 2: the box ----------
function drawView(box) {
  const g = view.getContext('2d');
  g.drawImage(image, 0, 0, view.width, view.height);
  if (!box) return;
  g.lineWidth = Math.max(2, view.width / 250);
  g.strokeStyle = '#ffd400';
  g.strokeRect(box.x, box.y, box.w, box.h);
  g.lineWidth /= 2;
  g.strokeStyle = '#000';
  g.strokeRect(box.x, box.y, box.w, box.h);
}
let start = null;
const point = (e) => {
  const r = view.getBoundingClientRect();
  const clamp = (v, max) => Math.min(max, Math.max(0, v));
  return { x: clamp((e.clientX - r.left) * (view.width / r.width), view.width), y: clamp((e.clientY - r.top) * (view.height / r.height), view.height) };
};
const boxTo = (p) => ({ x: Math.min(p.x, start.x), y: Math.min(p.y, start.y), w: Math.abs(p.x - start.x), h: Math.abs(p.y - start.y) });
view.onpointerdown = (e) => { start = point(e); view.setPointerCapture(e.pointerId); };
view.onpointermove = (e) => { if (start) drawView(boxTo(point(e))); };
view.onpointercancel = () => { start = null; drawView(); };
view.onpointerup = (e) => {
  if (!start) return;
  const box = boxTo(point(e));
  start = null;
  if (box.w < 20 || box.h < 8) { drawView(); return status('That box is too small. Drag across one line of text.'); }
  take(box);
};
$('whole').onclick = () => take({ x: 0, y: 0, w: view.width, h: view.height });

function take(box) {
  drawView(box);
  // Cut from the original picture, so no detail is lost.
  const k = image.width / view.width;
  const w = Math.round(box.w * k), h = Math.round(box.h * k);
  const zoom = Math.min(Math.max(1, 120 / h), 1400 / w, 600 / h); // enlarge small text, shrink huge text
  crop = Object.assign(document.createElement('canvas'), { width: Math.max(1, Math.round(w * zoom)), height: Math.max(1, Math.round(h * zoom)) });
  const g = crop.getContext('2d');
  g.fillStyle = '#fff';
  g.fillRect(0, 0, crop.width, crop.height);
  g.drawImage(image, box.x * k, box.y * k, w, h, 0, 0, crop.width, crop.height);
  read();
}

// ---------- step 3: read the words ----------
async function read() {
  const mine = ++run;
  reading = null;
  $('words').value = '';
  $('words').disabled = $('find').disabled = true;
  ready('step3', false); ready('step4', false); clearResults();
  if (practice) {
    reading = { text: '', weight: 500, style: 'sans', looks: 'normal', candidates: ['Playfair Display', 'Lora', 'Merriweather'] };
    return showReading('Type the words in your box, then press "Find fonts".');
  }
  status('Reading your text…', { busy: true });
  try {
    const data = await post('/api/read', { image: padded(crop).toDataURL('image/png') });
    if (mine !== run) return;
    reading = data;
    showReading(data.text ? 'Check the words, then press "Find fonts".' : 'No words were read. Type them yourself, or draw the box again.');
  } catch (err) {
    if (mine === run) status(err.message, { retry: read });
  }
}
function showReading(message) {
  $('words').value = reading.text;
  $('words').disabled = false;
  $('find').disabled = !reading.text;
  ready('step3', true); ready('step4', true);
  status(message);
}
$('words').oninput = () => { run++; $('find').disabled = !$('words').value.trim(); clearResults(); status(''); };
$('words').onkeydown = (e) => { if (e.key === 'Enter' && !$('find').disabled) find(); };

// ---------- step 4: compare ----------
async function find() {
  const mine = ++run;
  const text = $('words').value.trim();
  if (!text || !reading) return;
  $('find').disabled = true;
  clearResults();
  try {
    status('Writing your words in each font…', { busy: true });
    const original = inkShape(crop, { clean: true });
    if (!original) throw new Error('No text was found in your box. Draw the box again.');
    // Practice mode does not know the style or thickness, so it assumes plain text.
    const rows = await pickCandidates(original, text, reading);
    if (mine !== run) return;
    if (!rows.length) throw new Error('The fonts could not be downloaded. Check your internet.');

    if (practice) {
      show(rows.slice(0, 3).map((r) => ({ ...r, why: `Shape overlap: ${r.score} out of 100.` })), text, 'Rough matches');
      return status('Done. These are rough matches (practice mode).');
    }
    status('Comparing letter by letter…', { busy: true });
    try {
      const data = await post('/api/compare', {
        image: padded(crop).toDataURL('image/png'),
        sheet: makeSheet(rows.map((r) => r.shape)).toDataURL('image/png'),
        fonts: rows.map((r) => r.font.name),
        scores: rows.map((r) => r.score),
      });
      if (mine !== run) return;
      show(data.ranking.map((m) => ({ ...rows.find((r) => r.font.name === m.name), ...m })), text, 'Best matches');
      status('Done! See your results below.');
    } catch (err) {
      if (mine !== run) return;
      // The comparison failed: still show the first guesses.
      show(rows.slice(0, 3).map((r) => ({ ...r, why: 'First guess from a quick shape check. The AI has not compared it.' })), text, 'First guesses (not compared by AI)');
      status(`${err.message} Showing the first guesses below.`, { retry: find });
    }
  } catch (err) {
    if (mine === run) status(err.message, { retry: find });
  } finally {
    if (mine === run) $('find').disabled = false;
  }
}
$('find').onclick = find;

// ---------- step 5: results ----------
const el = (tag, text, className) => Object.assign(document.createElement(tag), { textContent: text, className: className || '' });
const WARNINGS = {
  paid: 'This looks like it may be a paid font. The fonts below are free lookalikes.',
  custom: 'This looks like custom lettering (for example a logo). The fonts below are only lookalikes.',
  handwritten: 'This looks handwritten. The fonts below are only lookalikes.',
};
const CLOSENESS = { 'very close': 'Looks very close', similar: 'Looks similar', lookalike: 'A lookalike' };

function show(list, text, heading) {
  const box = $('results');
  box.replaceChildren(el('p', heading, 'small'));
  if (WARNINGS[reading.looks]) box.append(el('p', WARNINGS[reading.looks], 'note'));
  list.forEach((r, i) => {
    const card = el('article', '', 'result');
    card.append(el('h3', `${i + 1}. ${r.font.name}`));
    if (r.closeness) card.append(el('strong', CLOSENESS[r.closeness]));
    card.append(el('div', r.why || 'Similar letter shapes.'));
    const preview = el('div', text, 'preview');
    preview.style.fontFamily = `"${r.font.name}"`;
    preview.style.fontWeight = r.weight;
    const font = FONT_BY_NAME.get(r.font.name);
    const link = Object.assign(el('a', `Download from ${source(font)}`, 'download'), { href: downloadLink(font), target: '_blank', rel: 'noopener' });
    card.append(preview, link);
    box.append(card);
  });
  box.append(el('p', `Font Finder cannot promise an exact match. It knows ${FONTS.length} free fonts from Google Fonts and Fontshare.`, 'small'));
  ready('step5', true);
  $('step5').scrollIntoView({ behavior: 'smooth' });
}
