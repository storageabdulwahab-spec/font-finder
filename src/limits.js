// Daily limits and the money limit. Numbers are kept in a small database (Cloudflare D1).
// Only counters are stored: never images, never words, never a visitor's real address.

async function hash(text) {
  const bytes = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(text));
  return [...new Uint8Array(bytes)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// Add `amount` to a counter only if it stays within `max`. One database step, so it cannot be cheated.
async function add(db, key, amount, max) {
  if (amount > max) return false;
  const row = await db.prepare(
    `INSERT INTO counters (k, v) VALUES (?1, ?2)
     ON CONFLICT(k) DO UPDATE SET v = v + ?2 WHERE v + ?2 <= ?3
     RETURNING v`,
  ).bind(key, amount, max).first();
  return row !== null;
}

const num = (v, fallback) => (v === undefined || v === '' || Number.isNaN(Number(v)) ? fallback : Number(v));
// Money is counted in millionths of a dollar. Prices are dollars per 1 million AI "tokens".
const cost = (env, u) => Math.ceil(u.input * num(env.PRICE_IN, 0) + u.output * num(env.PRICE_OUT, 0));

const prepared = new WeakSet(); // databases whose table already exists

export async function reserve(env, ip, kind) {
  if (!prepared.has(env.DB)) {
    await env.DB.prepare('CREATE TABLE IF NOT EXISTS counters (k TEXT PRIMARY KEY, v INTEGER NOT NULL)').bind().run();
    prepared.add(env.DB);
  }
  const now = new Date().toISOString();
  const day = now.slice(0, 10);
  const month = now.slice(0, 7);
  const visitor = await hash(`${env.SALT || 'change-me'}|${day}|${ip}`);
  const perVisitor = num(env.VISITOR_DAILY, 10) * (kind === 'compare' ? 2 : 1); // compare again after fixing a word

  if (!(await add(env.DB, `v:${day}:${kind}:${visitor}`, 1, perVisitor)))
    return { error: 'You have used all your free searches for today. Please come back tomorrow.' };
  if (!(await add(env.DB, `all:${day}`, 1, num(env.TOTAL_DAILY_CALLS, 400))))
    return { error: 'Font Finder has reached its limit for today. Please come back tomorrow.' };

  // Set money aside before the call (generous guess), then correct it afterwards.
  const guess = cost(env, { input: 6000, output: 4000 });
  if (!(await add(env.DB, `usd:${month}`, guess, num(env.MONTHLY_BUDGET_USD, 5) * 1e6)))
    return { error: 'Font Finder has reached its spending limit for this month.' };

  return {
    // If the AI gave no token count we keep the guess, so we never under-count.
    settle: async (usage) => {
      if (!usage) return;
      await env.DB.prepare('UPDATE counters SET v = v + ?1 WHERE k = ?2')
        .bind(cost(env, usage) - guess, `usd:${month}`).run();
    },
  };
}
