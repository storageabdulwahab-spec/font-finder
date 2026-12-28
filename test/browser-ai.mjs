// Browser test of the AI path with a pretend AI: success, a failed comparison, and "Try again".
import http from 'node:http';
import { createRequire } from 'node:module';
import { start } from '../dev-server.mjs';
const { chromium } = createRequire(import.meta.url)('playwright');

let failCompare = true;
const fake = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    const compare = body.includes('ORIGINAL');
    if (compare && failCompare) return res.writeHead(500).end('{}');
    const answer = compare ? { ranking: [{ row: 'A', closeness: 'very close', why: 'pretend reason' }] }
      : { text: 'Hello World', weight: 400, style: 'sans', looks: 'paid', candidates: ['Lato'] };
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }] }));
  });
});
await new Promise((ok) => fake.listen(8920, ok));
const server = await start({ GEMINI_API_KEY: 'x', GEMINI_URL: 'http://127.0.0.1:8920' }, 8921);
const proxy = process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined;
const browser = await chromium.launch({ proxy });
const page = await browser.newPage();
await page.setContent('<body style="font:40px sans-serif">Hello World</body>');
const png = await page.screenshot({ clip: { x: 0, y: 0, width: 300, height: 80 } });
await page.goto('http://localhost:8921');
await page.setInputFiles('#file', { name: 's.png', mimeType: 'image/png', buffer: png });
await page.click('#whole');
await page.waitForFunction(() => document.querySelector('#words').value === 'Hello World');
console.log('read ok');
await page.click('#find');
await page.waitForSelector('#retry:not([hidden])');
console.log('failure message:', await page.textContent('#message'));
console.log('first guesses:', await page.locator('.result h3').allTextContents(), await page.textContent('#results .note'));
failCompare = false;
await page.click('#retry');
await page.waitForFunction(() => document.querySelector('#message').textContent.startsWith('Done'));
console.log('after retry:', await page.locator('.result').allTextContents());
await browser.close(); server.close(); fake.close();
