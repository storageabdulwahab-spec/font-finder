// Accuracy check on harder screenshots. APP=folder of the version to test.
//   node test/eval.mjs                 -> real AI (needs GEMINI_API_KEY)
//   FILTER=0,3,5 limits which cases run.
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
import { resolve } from 'node:path';
const { chromium } = createRequire(import.meta.url)('playwright');
const { start } = await import(pathToFileURL(resolve(process.env.APP || '.', 'dev-server.mjs')));

export const CASES = [
  // font, weight, words, options
  ['DM Sans', 500, 'Fresh coffee every morning'], ['Manrope', 700, 'Grow your small business', { size: 30 }],
  ['Work Sans', 300, 'Quarterly report and budget'], ['Nunito', 800, 'Kids Art Club 2027', { bg: '#ffe27a' }],
  ['Raleway', 400, 'Get tickets today', { quality: 40 }], ['Rubik', 500, 'Weekend market opens at 9', { size: 20 }],
  ['Figtree', 600, 'Start your free trial', { dark: true }], ['Source Sans 3', 400, 'Reading list for the spring', { blur: 0.7 }],
  ['Libre Baskerville', 400, 'The garden by the river'], ['EB Garamond', 500, 'A quiet history of maps', { quality: 40 }],
  ['Roboto Slab', 700, 'Daily Gazette Extra', { size: 26 }], ['Karla', 400, 'Questions and answers', { spacing: 1 }],
  ['Inter', 500, 'Settings and privacy', { size: 15 }], ['Oswald', 700, 'BIG SUMMER SALE', { bg: '#c92a2a', color: '#fff' }],
  ['Caveat', 600, 'See you on Friday'], ['Space Grotesk', 500, 'Design tools for teams'],
];

const server = await start({ GEMINI_API_KEY: process.env.GEMINI_API_KEY, VISITOR_DAILY: '100' }, 8940);
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined;
const browser = await chromium.launch({ proxy });

async function screenshot(font, weight, text, { size = 36, dark, bg, color, quality = 85, blur = 0, spacing = 0 } = {}) {
  const page = await browser.newPage({ viewport: { width: 640, height: Math.round(size * 2.4) } });
  await page.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${font.replaceAll(' ', '+')}:wght@${weight}">
    <body style="margin:0;padding:${size * 0.6}px 24px;background:${bg || (dark ? '#15151c' : '#fff')};color:${color || (dark ? '#eee' : '#222')};font:${weight} ${size}px '${font}';line-height:1.2;white-space:nowrap;filter:blur(${blur}px);letter-spacing:${spacing}px">${text}</body>`, { waitUntil: 'networkidle' });
  if (!(await page.evaluate(([f, w]) => document.fonts.load(`${w} 20px "${f}"`).then((x) => x.length), [font, weight]))) throw new Error('not loaded ' + font);
  const png = await page.screenshot({ type: 'jpeg', quality });
  await page.close();
  return png;
}

const only = process.env.FILTER?.split(',').map(Number);
const tally = { first: 0, top3: 0, ran: 0, failed: 0 };
for (const [i, [font, weight, text, opts]] of CASES.entries()) {
  if (only && !only.includes(i)) continue;
  const app = await browser.newPage();
  let note = '';
  try {
    const png = await screenshot(font, weight, text, opts);
    await app.goto('http://localhost:8940');
    await app.setInputFiles('#file', { name: 's.jpg', mimeType: 'image/jpeg', buffer: png });
    const t0 = Date.now();
    await app.click('#whole');
    await app.waitForFunction(() => !document.querySelector('#words').disabled || !document.querySelector('#retry').hidden, null, { timeout: 50000 });
    if (await app.locator('#words').isDisabled()) throw new Error(await app.textContent('#message'));
    await app.fill('#words', text); // the user corrects the words, as in step 3
    await app.click('#find');
    await app.waitForSelector('.result', { timeout: 90000 });
    if ((await app.textContent('#results p')) !== 'Best matches') throw new Error(await app.textContent('#message'));
    const names = (await app.locator('.result h3').allTextContents()).map((n) => n.replace(/^\d\. /, ''));
    tally.ran++; tally.first += names[0] === font; tally.top3 += names.includes(font);
    note = `${names[0] === font ? 'OK  ' : names.includes(font) ? 'TOP3' : 'MISS'} -> ${names.join(', ')} (${((Date.now() - t0) / 1000).toFixed(1)}s)`;
  } catch (err) { tally.failed++; note = 'FAIL ' + err.message.slice(0, 90); }
  console.log(`${i} ${font} ${weight} ${opts ? JSON.stringify(opts) : ''} ${note}`);
  await app.close();
  await new Promise((ok) => setTimeout(ok, 6000));
}
console.log(JSON.stringify(tally));
await browser.close(); server.close();
