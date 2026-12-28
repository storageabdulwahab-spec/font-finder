// Runs the website on your own computer for testing. Online, Cloudflare does this job.
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import { DatabaseSync } from 'node:sqlite';
import { extname, join, normalize } from 'node:path';
import worker from './src/worker.js';

const root = new URL('./public/', import.meta.url).pathname;
const types = { '.html': 'text/html; charset=utf-8', '.js': 'text/javascript', '.css': 'text/css' };

// A stand-in for the Cloudflare database.
const sqlite = new DatabaseSync(':memory:');

const DB = { prepare: (sql) => ({ bind: (...args) => ({
  first: async () => sqlite.prepare(sql).get(...args) ?? null,
  run: async () => sqlite.prepare(sql).run(...args),
}) }) };

const ASSETS = { async fetch(request) {
  const path = new URL(request.url).pathname;
  const file = join(root, normalize(path === '/' ? '/index.html' : path));
  try { return new Response(await readFile(file), { headers: { 'content-type': types[extname(file)] || 'application/octet-stream' } }); }
  catch { return new Response('Not found', { status: 404 }); }
} };

export function start(env, port) {
  const server = http.createServer(async (req, res) => {
    const chunks = [];
    let size = 0;
    for await (const chunk of req) {
      size += chunk.length;
      if (size > 3_000_000) { res.writeHead(413).end(); return; }
      chunks.push(chunk);
    }
    const request = new Request(`http://${req.headers.host}${req.url}`, {
      method: req.method, headers: req.headers, body: chunks.length ? Buffer.concat(chunks) : undefined,
    });
    const out = await worker.fetch(request, { DB, ASSETS, ...env });
    res.writeHead(out.status, Object.fromEntries(out.headers));
    res.end(Buffer.from(await out.arrayBuffer()));
  });
  return new Promise((ok) => server.listen(port, '127.0.0.1', () => ok(server)));
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const env = { AI_PROVIDER: process.env.GEMINI_API_KEY ? 'gemini' : 'practice', ...process.env };
  await start(env, 8787);
  console.log(`Font Finder is running at http://localhost:8787 (${env.AI_PROVIDER} mode)`);
}
