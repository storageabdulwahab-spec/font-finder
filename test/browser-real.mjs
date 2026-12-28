// Browser test with the REAL AI. Run with: GEMINI_API_KEY=... node test/browser-real.mjs
import { createRequire } from 'node:module';
import { start } from '../dev-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

const server = await start({ GEMINI_API_KEY: process.env.GEMINI_API_KEY, GEMINI_MODEL: process.env.GEMINI_MODEL, VISITOR_DAILY: '100' }, 8930);
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined;
const browser = await chromium.launch({ proxy });

async function screenshot(font, weight, text, { size = 36, dark = false } = {}) {
  const page = await browser.newPage({ viewport: { width: 800, height: 140 } });
  await page.setContent(`<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=${font.replaceAll(' ', '+')}:wght@${weight}">
    <body style="margin:40px;background:${dark ? '#15151c' : '#fff'};color:${dark ? '#eee' : '#222'};font:${weight} ${size}px '${font}'">${text}</body>`, { waitUntil: 'networkidle' });
  await page.evaluate(([f, w]) => document.fonts.load(`${w} 20px "${f}"`), [font, weight]);
  const png = await page.screenshot({ type: 'jpeg', quality: 80 });
  await page.close();
  return png;
}

const cases = JSON.parse(process.env.CASES);
const text = 'The quick brown fox jumps over 1234';
const app = await browser.newPage();
for (const [font, weight, opts] of cases) {
  const png = await screenshot(font, weight, text, opts);
  await app.goto('http://localhost:8930');
  const replies = [];
  app.removeAllListeners('response');
  app.on('response', async (r) => { if (r.url().includes('/api/read') || r.url().includes('/api/compare')) replies.push(await r.json().catch(() => null)); });
  await app.setInputFiles('#file', { name: 's.jpg', mimeType: 'image/jpeg', buffer: png });
  const t0 = Date.now();
  await app.click('#whole');
  await app.waitForFunction(() => !document.querySelector('#words').disabled || !document.querySelector('#retry').hidden, null, { timeout: 50000 });
  if (await app.locator('#words').isDisabled()) { console.log(`FAIL ${font}: ${await app.textContent('#message')}`); continue; }
  const words = await app.inputValue('#words');
  await app.click('#find');
  await app.waitForSelector('.result', { timeout: 60000 });
  await app.waitForTimeout(300);
  const names = (await app.locator('.result h3').allTextContents()).map((n) => n.replace(/^\d\. /, ''));
  const heading = await app.textContent('#results p');
  const secs = ((Date.now() - t0) / 1000).toFixed(1);
  console.log(`${names[0] === font ? 'OK  ' : names.includes(font) ? 'TOP3' : 'MISS'} ${font} ${weight} ${opts ? JSON.stringify(opts) : ''} -> ${names.join(', ')} | ${heading} | words ${words === text ? 'right' : JSON.stringify(words)} | read weight ${replies[0]?.weight}, ${replies[0]?.candidates?.length} candidates | ${secs}s`);
  if (heading !== 'Best matches') console.log('     message:', await app.textContent('#message'));
  else console.log('     why:', (await app.locator('.result div:not(.preview)').first().textContent()));
  await app.waitForTimeout(8000); // stay under the free plan's per-minute limit
}
await browser.close(); server.close();
