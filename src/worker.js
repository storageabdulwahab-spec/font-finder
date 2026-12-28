// The small server. It keeps the AI key secret, checks what the page sends, and applies limits.
import { readImage, compareFonts, AiError } from './ai.js';
import { reserve } from './limits.js';
import { FONT_BY_NAME } from '../public/fonts.js';

const MAX_BODY = 2_000_000; // bytes
const json = (data, status = 200) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json', 'cache-control': 'no-store' } });
const isPicture = (s) => typeof s === 'string' && /^data:image\/(png|jpeg);base64,[A-Za-z0-9+/]+=*$/.test(s);

async function readBody(request) {
  if (Number(request.headers.get('content-length')) > MAX_BODY) return null;
  const text = await request.text();
  if (text.length > MAX_BODY) return null;
  try { return JSON.parse(text); } catch { return null; }
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url);
    if (!url.pathname.startsWith('/api/')) return env.ASSETS.fetch(request);

    const practice = env.AI_PROVIDER === 'practice';
    if (url.pathname === '/api/config' && request.method === 'GET') return json({ practice });

    if (request.method !== 'POST' || !['/api/read', '/api/compare'].includes(url.pathname))
      return json({ error: 'Not found.' }, 404);
    // Only our own page may use the AI.
    const origin = request.headers.get('origin');
    if (origin && new URL(origin).host !== url.host) return json({ error: 'Not allowed.' }, 403);
    if (practice) return json({ error: 'Practice mode: the AI is switched off.' }, 400);

    const body = await readBody(request);
    const kind = url.pathname.slice(5);
    let job;
    if (kind === 'read' && isPicture(body?.image)) {
      job = () => readImage(env, body.image);
    } else if (kind === 'compare' && isPicture(body?.image) && isPicture(body?.sheet)
        && Array.isArray(body.fonts) && body.fonts.length >= 1 && body.fonts.length <= 14
        && body.fonts.every((n) => FONT_BY_NAME.has(n))) {
      const scores = body.fonts.map((_, i) => Math.min(100, Math.max(0, Math.round(Number(body.scores?.[i]) || 0))));
      job = () => compareFonts(env, body.image, body.sheet, body.fonts, scores);
    } else {
      return json({ error: 'That picture could not be used. Try a smaller box or another image.' }, 400);
    }

    let ticket;
    try {
      ticket = await reserve(env, request.headers.get('cf-connecting-ip') || 'local', kind);
    } catch (err) {
      console.error('limit database error', err.message);
      return json({ error: 'The server is not ready. Please try again later.' }, 500);
    }
    if (ticket.error) return json({ error: ticket.error, limit: true }, 429);

    try {
      const { result, usage } = await job();
      await ticket.settle(usage);
      return json(result && kind === 'compare' ? { ranking: result } : result);
    } catch (err) {
      if (err instanceof AiError) {
        await ticket.settle(err.spent);
        return json({ error: err.message }, 502);
      }
      console.error(err);
      return json({ error: 'Something went wrong on the server.' }, 500);
    }
  },
};
