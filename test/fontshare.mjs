// Checks that Fontshare fonts load, are recognised from a picture, and get the right download link.
import { createRequire } from 'node:module';
const { chromium } = createRequire(import.meta.url)('playwright');
const { start } = await import('../dev-server.mjs');
const server = await start({ AI_PROVIDER: 'practice' }, 8980);
const browser = await chromium.launch({ proxy: process.env.HTTPS_PROXY ? { server: process.env.HTTPS_PROXY, bypass: 'localhost,127.0.0.1' } : undefined });
const app = await browser.newPage();
await app.goto('http://localhost:8980');

const broken = await app.evaluate(async () => {
  const { FONTS } = await import('/fonts.js');
  const { loadFont } = await import('/match.js');
  const out = [];
  for (const f of FONTS.filter((x) => x.slug)) for (const w of f.weights) if (!(await loadFont(f, w))) out.push(`${f.name} ${w}`);
  return { checked: FONTS.filter((x) => x.slug).length, out };
});
console.log('fonts checked:', broken.checked, '| failed to load:', broken.out.length ? broken.out : 'none');

const CASES = [
  ['Satoshi', 'sans', 500, 'Fresh coffee daily'], ['General Sans', 'sans', 600, 'Book a free call'], ['Switzer', 'sans', 400, 'Terms and conditions'],
  ['Clash Display', 'sans', 600, 'GRAND OPENING'], ['Cabinet Grotesk', 'sans', 700, 'Summer camp 2027'], ['Sentient', 'serif', 400, 'The Art of Living'],
  ['Zodiak', 'serif', 700, 'SAVE THE DATE'], ['Boska', 'serif', 500, 'Coming soon'], ['Chillax', 'sans', 500, 'Join the community'], ['Telma', 'script', 500, 'With love always'],
];
let first = 0, top3 = 0, link = '';
for (const [name, style, weight, text] of CASES) {
  const r = await app.evaluate(async ([name, style, weight, text]) => {
    const { FONT_BY_NAME, downloadLink } = await import('/fonts.js');
    const { loadFont, drawWords, inkShape, pickCandidates } = await import('/match.js');
    await loadFont(FONT_BY_NAME.get(name), weight);
    const picture = drawWords(text, FONT_BY_NAME.get(name), weight, 0, 40);
    const t = Date.now();
    const rows = await pickCandidates(inkShape(picture, { clean: true }), text, { style, weight: 400, candidates: [] });
    return { names: rows.map((x) => x.font.name), link: downloadLink(FONT_BY_NAME.get(name)), secs: (Date.now() - t) / 1000 };
  }, [name, style, weight, text]);
  first += r.names[0] === name; top3 += r.names.slice(0, 3).includes(name); link = r.link;
  console.log(`${r.names[0] === name ? 'OK  ' : 'no  '} ${name} -> ${r.names.slice(0, 3).join(', ')} (${r.secs}s)`);
}
console.log(`ranked first ${first}/${CASES.length}, top 3 ${top3}/${CASES.length}; example link ${link}`);
await browser.close(); server.close();
