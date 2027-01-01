// Free accuracy check of the browser's shape matching (no AI). The AI is assumed to get the style right,
// but to suggest no fonts and not know the thickness, which is the hardest case.  APP=folder to test.
import { createRequire } from 'node:module';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';
const { chromium } = createRequire(import.meta.url)('playwright');
const { start } = await import(pathToFileURL(resolve(process.env.APP || '.', 'dev-server.mjs')));

const paper = 'radial-gradient(circle at 20% 30%,#f4efe9,#e4ded7 60%,#eeeae4)';
const CASES = [
  // font, style, weight, words, options
  ['Cormorant Garamond', 'serif', 500, 'STAY TUNED!', { color: '#4a1c22', bg: paper }],
  ['Playfair Display', 'serif', 400, 'COMING SOON', { spacing: 6, bg: paper }],
  ['EB Garamond', 'serif', 400, 'The Art of Living', { color: '#4a1c22', bg: paper }],
  ['Libre Baskerville', 'serif', 700, 'SAVE THE DATE', { spacing: 3 }],
  ['Lora', 'serif', 500, 'Handmade with care', { noise: true }],
  ['Merriweather', 'serif', 400, 'New arrivals weekly', { size: 18, up: 2 }],
  ['PT Serif', 'serif', 400, 'Opening hours', { spacing: 2 }],
  ['Crimson Text', 'serif', 600, 'A Winter Collection', { noise: true }],
  ['Montserrat', 'sans', 700, 'BIG NEWS TODAY', { spacing: 8, bg: '#111', color: '#ffd400' }],
  ['Poppins', 'sans', 500, 'Follow our page', { spacing: 2 }],
  ['Inter', 'sans', 600, 'Download the app', { noise: true }],
  ['Roboto', 'sans', 400, 'Terms and conditions', { size: 16, up: 2 }],
  ['Open Sans', 'sans', 400, 'Quality you can trust', {}],
  ['Lato', 'sans', 300, 'FREE DELIVERY', { spacing: 5 }],
  ['DM Sans', 'sans', 500, 'Fresh coffee daily', { noise: true }],
  ['Raleway', 'sans', 600, 'GRAND OPENING', { spacing: 4, bg: paper }],
  ['Nunito', 'sans', 700, 'Summer camp 2027', { size: 22, up: 1.5 }],
  ['Work Sans', 'sans', 400, 'Weekly newsletter', { spacing: -1 }],
  ['Figtree', 'sans', 500, 'Book a free call', {}],
  ['Josefin Sans', 'sans', 400, 'HELLO WORLD', { spacing: 10 }],
  ['Oswald', 'display', 600, 'FINAL SALE', { spacing: 3 }],
  ['Bebas Neue', 'display', 400, 'NEW MENU', { spacing: 4, noise: true }],
  ['Dancing Script', 'script', 600, 'With love always', { bg: paper }],
  ['Great Vibes', 'script', 400, 'Happy Birthday', { bg: paper, color: '#4a1c22' }],
];

// A second set that was NOT used while improving the matching.
const FRESH = [
  ['Cormorant Garamond', 'serif', 600, 'OUR WEDDING DAY', { spacing: 4, color: '#4a1c22', bg: paper }],
  ['Playfair Display', 'serif', 600, 'Autumn Collection', { noise: true }],
  ['Libre Baskerville', 'serif', 400, 'A story worth telling', { size: 18, up: 2 }],
  ['Marcellus', 'serif', 400, 'THANK YOU', { spacing: 5, bg: paper }],
  ['Lora', 'serif', 400, 'Baked fresh today', { bg: '#0b0b0b', color: '#fff' }],
  ['Bitter', 'serif', 700, 'Breaking Stories', {}],
  ['Montserrat', 'sans', 300, 'LUXURY LIVING', { spacing: 9 }],
  ['Poppins', 'sans', 700, 'Shop the look', { bg: '#ffd400', color: '#111' }],
  ['Inter', 'sans', 400, 'Manage your account', { size: 17, up: 2 }],
  ['Roboto', 'sans', 500, 'Save your changes', { noise: true }],
  ['Manrope', 'sans', 600, 'Built for small teams', {}],
  ['Rubik', 'sans', 400, 'Join the community', { spacing: 1 }],
  ['Karla', 'sans', 700, 'WORKSHOP SERIES', { spacing: 3 }],
  ['Quicksand', 'sans', 500, 'Little Bakery', { bg: paper }],
  ['Anton', 'display', 400, 'GAME NIGHT', {}],
  ['Pacifico', 'script', 400, 'Good vibes only', {}],
];
const set = process.env.SET === 'fresh' ? FRESH : CASES;

const server = await start({ AI_PROVIDER: 'practice' }, 8970);
const browser = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined });
async function screenshot(font, weight, text, { size = 40, bg = '#fff', color = '#222', spacing = 0, noise, up = 1 }) {
  const page = await browser.newPage({ viewport: { width: 760, height: Math.round(size * 2.4) }, deviceScaleFactor: up });
  const specks = noise ? Array.from({ length: 60 }, (_, i) => `<i style="position:fixed;left:${(i * 137) % 760}px;top:${(i * 53) % (size * 2)}px;width:2px;height:2px;background:${color}"></i>`).join('') : '';
  await page.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${font.replaceAll(' ', '+')}:wght@${weight}">
    <body style="margin:0;padding:${size * 0.6}px 24px;background:${bg};color:${color};font:${weight} ${size}px '${font}';line-height:1.2;white-space:nowrap;letter-spacing:${spacing}px">${text}${specks}</body>`, { waitUntil: 'networkidle' });
  if (!(await page.evaluate(([f, w]) => document.fonts.load(`${w} 20px "${f}"`).then((x) => x.length), [font, weight]))) throw new Error('not loaded ' + font);
  const png = await page.screenshot({ type: 'jpeg', quality: 70 });
  await page.close();
  return png.toString('base64');
}
const app = await browser.newPage();
await app.goto('http://localhost:8970');
let first = 0, top3 = 0, listed = 0, ms = 0;
for (const [font, style, weight, text, opts] of set) {
  const data = await screenshot(font, weight, text, opts);
  const t0 = Date.now();
  const names = await app.evaluate(async ([data, text, style]) => {
    const { inkShape, pickCandidates } = await import('/match.js');
    const img = await createImageBitmap(await (await fetch('data:image/jpeg;base64,' + data)).blob());
    const c = Object.assign(document.createElement('canvas'), { width: img.width, height: img.height });
    c.getContext('2d').drawImage(img, 0, 0);
    const rows = await pickCandidates(inkShape(c, { clean: true }), text, { style, weight: 400, candidates: [] });
    return rows.map((r) => r.font.name);
  }, [data, text, style]);
  ms += Date.now() - t0;
  const i = names.indexOf(font);
  first += i === 0; top3 += i >= 0 && i < 3; listed += i >= 0;
  console.log(`${i === 0 ? 'OK  ' : i < 0 ? 'MISS' : '#' + (i + 1) + '  '} ${font} ${weight} "${text}" -> ${names.slice(0, 3).join(', ')}`);
}
console.log(`ranked first ${first}/${set.length}, top 3 ${top3}/${set.length}, offered to the AI ${listed}/${set.length}, ${(ms / set.length / 1000).toFixed(1)}s each`);
await browser.close(); server.close();
