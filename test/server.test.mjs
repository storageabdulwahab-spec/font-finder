// Server tests. A pretend AI is used, so no key is needed.
import test from 'node:test';
import assert from 'node:assert';
import http from 'node:http';
import { start } from '../dev-server.mjs';

let mode = 'ok';
const fake = http.createServer((req, res) => {
  let body = '';
  req.on('data', (c) => (body += c));
  req.on('end', () => {
    if (mode !== 'ok') { res.writeHead(Number(mode)).end('{}'); return; }
    const isCompare = body.includes('ORIGINAL');
    const answer = isCompare
      ? { ranking: [{ row: 'B', closeness: 'exact!', why: 'x' }, { row: 'Z' }, { row: 'B' }, { row: 'A', closeness: 'similar' }] }
      : { text: 'Hello', weight: 730, style: 'sans', candidates: ['Lato', 'Fake Font'] };
    res.end(JSON.stringify({ candidates: [{ content: { parts: [{ text: JSON.stringify(answer) }] } }], usageMetadata: { promptTokenCount: 1000, candidatesTokenCount: 100 } }));
  });
});
await new Promise((ok) => fake.listen(8899, ok));
const base = { GEMINI_API_KEY: 'test', GEMINI_URL: 'http://127.0.0.1:8899' };
const image = 'data:image/png;base64,aGVsbG8=';
const call = (port, path, body, headers = {}) =>
  fetch(`http://127.0.0.1:${port}${path}`, { method: 'POST', headers, body: JSON.stringify(body) })
    .then(async (r) => ({ status: r.status, ...(await r.json()) }));

const main = await start({ ...base, VISITOR_DAILY: '50' }, 8901);

test('read: cleans the answer and adds the five sans fonts', async () => {
  const r = await call(8901, '/api/read', { image });
  assert.equal(r.text, 'Hello');
  assert.equal(r.weight, 700);
  assert.deepEqual(r.candidates, ['Lato', 'Inter', 'Roboto', 'Open Sans', 'Poppins', 'Montserrat']);
});
test('compare: ignores bad rows and never says exact', async () => {
  const r = await call(8901, '/api/compare', { image, sheet: image, fonts: ['Inter', 'Roboto'], scores: [1, 2] });
  assert.deepEqual(r.ranking.map((x) => [x.name, x.closeness]), [['Roboto', 'lookalike'], ['Inter', 'similar']]);
});
test('rejects bad input and other websites', async () => {
  assert.equal((await call(8901, '/api/read', { image: 'http://x' })).status, 400);
  assert.equal((await call(8901, '/api/compare', { image, sheet: image, fonts: ['Evil'] })).status, 400);
  assert.equal((await call(8901, '/api/read', { image }, { origin: 'https://other.example' })).status, 403);
  assert.equal((await call(8901, '/api/read', { image: image + 'A'.repeat(2_100_000) })).status, 400);
});
test('AI failures give a clear message', async () => {
  mode = '429';
  assert.match((await call(8901, '/api/read', { image })).error, /limit/);
  mode = '500';
  assert.match((await call(8901, '/api/read', { image })).error, /error/);
  mode = 'ok';
});
test('daily limit per visitor and money limit', async () => {
  const a = await start({ ...base, VISITOR_DAILY: '2' }, 8902);
  // Counters are shared with the server above, so use a new visitor.
  const who = { 'cf-connecting-ip': '10.0.0.1' };
  const codes = [];
  for (let i = 0; i < 3; i++) codes.push((await call(8902, '/api/read', { image }, who)).status);
  a.close();
  assert.deepEqual(codes, [200, 200, 429]);
  const b = await start({ ...base, PRICE_IN: '1', PRICE_OUT: '1', MONTHLY_BUDGET_USD: '0.0115' }, 8903);
  const money = [];
  for (let i = 0; i < 3; i++) money.push((await call(8903, '/api/read', { image }, { 'cf-connecting-ip': `10.0.1.${i}` })).status);
  b.close();
  assert.deepEqual(money, [200, 200, 429]); // 1100 spent per call, 10000 set aside, cap 11500
});
test.after(() => { main.close(); fake.close(); });
