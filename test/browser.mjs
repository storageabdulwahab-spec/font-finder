// Browser test in practice mode (no AI): makes screenshots in known fonts and runs the whole page.
import { createRequire } from 'node:module';
import { start } from '../dev-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const out = process.env.SHOTS || '.';
const server = await start({ AI_PROVIDER: 'practice' }, 8910);
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined;
const browser = await chromium.launch({ proxy });

async function screenshot(font, weight, text, { size = 36, dark = false } = {}) {
  const page = await browser.newPage({ viewport: { width: 800, height: 200 } });
  await page.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${font.replaceAll(' ', '+')}:wght@${weight}">
    <body style="margin:40px;background:${dark ? '#15151c' : '#fff'};color:${dark ? '#eee' : '#222'};font:${weight} ${size}px '${font}'">${text}</body>`, { waitUntil: 'networkidle' });
  if (!(await page.evaluate(([f, w]) => document.fonts.load(`${w} 20px "${f}"`).then((x) => x.length), [font, weight]))) throw new Error('font not loaded: ' + font);
  const png = await page.screenshot();
  await page.close();
  return png;
}

const app = await browser.newPage({ viewport: { width: 900, height: 900 } });
const problems = [];
app.on('pageerror', (e) => problems.push(e.message));
app.on('console', (m) => m.type() === 'error' && problems.push(m.text()));
await app.goto('http://localhost:8910');

async function search(png, text) {
  await app.setInputFiles('#file', { name: 's.png', mimeType: 'image/png', buffer: png });
  await app.waitForSelector('#view:not([hidden])');
  await app.locator('#view').scrollIntoViewIfNeeded();
  await app.waitForTimeout(700); // let smooth scrolling finish
  const box = await app.locator('#view').boundingBox();
  await app.mouse.move(box.x + 10, box.y + 10);
  await app.mouse.down();
  await app.mouse.move(box.x + box.width - 10, box.y + box.height - 10, { steps: 5 });
  await app.mouse.up();
  await app.fill('#words', text);
  await app.click('#find');
  await app.waitForSelector('.result', { timeout: 30000 });
  return app.locator('.result h3').allTextContents();
}

const text = 'The quick brown fox jumps over 1234';
const cases = [
  ['Inter', 400], ['Inter', 700], ['Roboto', 400], ['Open Sans', 400], ['Poppins', 600], ['Montserrat', 400],
  ['Lato', 400], ['Work Sans', 500], ['Playfair Display', 700], ['Lora', 400], ['Oswald', 500],
  ['Inter', 400, { size: 16 }], ['Roboto', 400, { dark: true }],
];
let first = 0, top3 = 0;
for (const [font, weight, opts] of cases) {
  const names = (await search(await screenshot(font, weight, text, opts), text)).map((n) => n.replace(/^\d\. /, ''));
  first += names[0] === font; top3 += names.includes(font);
  console.log(`${names[0] === font ? 'OK  ' : names.includes(font) ? 'TOP3' : 'MISS'} ${font} ${weight} ${opts ? JSON.stringify(opts) : ''} -> ${names.join(', ')}`);
}
console.log(`first place ${first}/${cases.length}, in top 3 ${top3}/${cases.length}`);

// Pictures of the page on a phone, light and dark.
for (const scheme of ['light', 'dark']) {
  await app.emulateMedia({ colorScheme: scheme });
  await app.setViewportSize({ width: 390, height: 844 });
  await app.screenshot({ path: `${out}/phone-${scheme}.png`, fullPage: true });
}
console.log('sideways scroll on phone:', await app.evaluate(() => document.documentElement.scrollWidth > innerWidth));
console.log('page errors:', problems.length ? problems : 'none');
await browser.close();
server.close();
