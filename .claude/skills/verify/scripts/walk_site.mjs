// Walks the website the way a visitor does: every page in the sitemap on desktop and phone,
// every link on those pages, the phone menu and the guide filters. Read-only, so it is safe on live.
//   node walk_site.mjs                      built site in ./dist, served here with public/_headers
//   node walk_site.mjs --base https://blackcatalystnetwork.ca
// Prints PASS / FAIL lines and saves screenshots to --out (default /tmp/verify-site).
import { createRequire } from 'node:module';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';

const { chromium, devices } = createRequire(import.meta.url)('playwright');
const arg = (name, dflt) => {
  const i = process.argv.indexOf(`--${name}`);
  return i > -1 ? process.argv[i + 1] : dflt;
};
const OUT = arg('out', '/tmp/verify-site');
const DIST = path.resolve(arg('dist', 'dist'));
let BASE = arg('base', '');
fs.rmSync(OUT, { recursive: true, force: true });
fs.mkdirSync(OUT, { recursive: true });

let failures = 0;
const pass = (m) => console.log(`PASS  ${m}`);
const fail = (m) => { failures++; console.log(`FAIL  ${m}`); };

// Local: serve dist with the same security headers Cloudflare sends, so a CSP break shows up here.
let server;
if (!BASE) {
  if (!fs.existsSync(path.join(DIST, 'index.html'))) {
    console.error(`No built site in ${DIST}. Run npm test (or npx astro build) first.`);
    process.exit(2);
  }
  const headers = {};
  const block = fs.readFileSync(path.join(DIST, '_headers'), 'utf8').split(/\n(?=\S)/).find((b) => b.startsWith('/*'));
  for (const line of block.split('\n').slice(1)) {
    const m = line.trim().match(/^([\w-]+):\s*(.+)$/);
    if (m && m[1] !== 'Strict-Transport-Security') headers[m[1]] = m[2].replace(/;\s*upgrade-insecure-requests/, '');
  }
  const types = { '.html': 'text/html', '.css': 'text/css', '.js': 'text/javascript', '.png': 'image/png', '.jpg': 'image/jpeg',
    '.webp': 'image/webp', '.svg': 'image/svg+xml', '.woff2': 'font/woff2', '.xml': 'application/xml', '.txt': 'text/plain',
    '.pdf': 'application/pdf', '.ics': 'text/calendar', '.json': 'application/json', '.docx': 'application/octet-stream' };
  server = http.createServer((req, res) => {
    let file = path.join(DIST, decodeURIComponent(new URL(req.url, 'http://x').pathname));
    if (!file.startsWith(DIST)) { res.writeHead(403); return res.end(); }
    if (fs.existsSync(file) && fs.statSync(file).isDirectory()) file = path.join(file, 'index.html');
    const found = fs.existsSync(file);
    if (!found) file = path.join(DIST, '404.html');
    res.writeHead(found ? 200 : 404, { ...headers, 'Content-Type': types[path.extname(file)] || 'application/octet-stream' });
    fs.createReadStream(file).pipe(res);
  });
  await new Promise((r) => server.listen(0, '127.0.0.1', r));
  BASE = `http://127.0.0.1:${server.address().port}`;
}
BASE = BASE.replace(/\/$/, '');
const LIVE = !/127\.0\.0\.1|localhost/.test(BASE);

const browser = await chromium.launch();
const request = (await browser.newContext()).request;

// Pages come from the sitemap, so a new guide is checked without editing this file.
const sitemap = await (await request.get(`${BASE}/sitemap-0.xml`)).text();
const pages = [...sitemap.matchAll(/<loc>([^<]+)<\/loc>/g)].map((m) => new URL(m[1]).pathname);
pages.length ? pass(`sitemap lists ${pages.length} pages`) : fail('sitemap lists no pages');

const links = new Set();
for (const [label, opts] of [['desktop', {}], ['phone', devices['iPhone 13']]]) {
  const ctx = await browser.newContext(opts);
  // Outside requests (Cloudflare's visit counter, YouTube thumbnails) are blocked: a walk never
  // counts as a visit in Banks's stats, and cloud machines can't reach those hosts anyway.
  // Blocking runs after the CSP check, so a CSP break still shows as a console error.
  // Aborted, not answered empty: an empty visit counter fails the integrity hash Cloudflare puts on it.
  const blocked = new Set();
  await ctx.route((u) => u.origin !== new URL(BASE).origin, (r) => { blocked.add(r.request().url()); r.abort(); });
  const page = await ctx.newPage();
  page.on('console', (m) => {
    if (m.type() !== 'error') return;
    if (m.text().startsWith('Failed to load resource') && blocked.has(m.location().url)) return;
    fail(`${label}: console error on ${page.url()}: ${m.text()}`);
  });
  page.on('pageerror', (e) => fail(`${label}: script error on ${page.url()}: ${e.message}`));
  for (const p of pages) {
    const res = await page.goto(BASE + p, { waitUntil: 'load' });
    if (!res || res.status() !== 200) { fail(`${label}: ${p} returned ${res && res.status()}`); continue; }
    const problems = [];
    if ((await page.locator('h1').count()) !== 1) problems.push('not exactly one h1');
    if (label === 'phone' && await page.evaluate(() => document.documentElement.scrollWidth > window.innerWidth + 1)) problems.push('scrolls sideways');
    const broken = await page.evaluate(() => [...document.images].filter((i) => i.complete && i.naturalWidth === 0 && i.loading !== 'lazy' && i.src.startsWith(location.origin)).map((i) => i.getAttribute('src')));
    if (broken.length) problems.push(`broken images: ${broken.join(', ')}`);
    const footer = await page.locator('footer').innerText().catch(() => '');
    if (!footer.includes('#B8001')) problems.push('footer has no BEBC #B8001');
    if (!(await page.locator('footer a[href^="tel:"]').count())) problems.push('footer has no tap-to-call phone');
    problems.length ? fail(`${label}: ${p}: ${problems.join('; ')}`) : pass(`${label}: ${p}`);
    if (label === 'desktop') {
      for (const href of await page.evaluate(() => [...document.querySelectorAll('a[href]')].map((a) => a.href))) {
        const u = new URL(href);
        if (u.origin === new URL(BASE).origin || (!LIVE && u.hostname === 'blackcatalystnetwork.ca')) links.add(u.pathname);
      }
    }
  }
  if (label === 'phone') {
    await page.goto(BASE + '/');
    await page.locator('details.mobile summary').click();
    (await page.locator('details.mobile nav a, details.mobile a').first().isVisible())
      ? pass('phone menu opens') : fail('phone menu does not open');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, 'phone-menu-open.png') });
    await page.keyboard.press('Escape');
    (await page.locator('details.mobile[open]').count()) ? fail('phone menu stays open after Escape') : pass('Escape closes the phone menu');
  } else {
    await page.goto(BASE + '/resources/#guides');
    const shown = () => page.locator('[data-guide-list] [data-search]:not([hidden])').count();
    const all = await shown();
    const pills = page.locator('[data-guide-filters] [data-topic]');
    if (!(await pills.count())) {
      fail('guide topic filters are missing on For job seekers');
    } else {
      await pills.nth(1).click();
      const one = await shown();
      one > 0 && one < all ? pass(`a topic filter narrows the guides (${all} to ${one})`) : fail(`topic filter showed ${one} of ${all} guides`);
      await pills.first().click();
      await page.fill('[data-guide-search]', 'zzqxnotaword');
      (await shown()) === 0 && await page.locator('[data-guide-none]').isVisible()
        ? pass('a search with no hits says so') : fail('a search with no hits did not show the "none" message');
    }
    await page.goto(BASE + '/');
    await page.waitForTimeout(1500);
    await page.screenshot({ path: path.join(OUT, 'desktop-home.png'), fullPage: true });
  }
  await ctx.close();
}

// Every link on this site goes somewhere. A redirect counts (e.g. /employers/ to Contact).
for (const p of [...links].sort()) {
  if (p.startsWith('/admin') || p.startsWith('/cdn-cgi')) continue;
  const res = await request.get(BASE + p, { maxRedirects: LIVE ? 5 : 0 });
  const ok = res.status() < 400 || (!LIVE && fs.existsSync(path.join(DIST, '_redirects')) && fs.readFileSync(path.join(DIST, '_redirects'), 'utf8').includes(p));
  ok ? pass(`link ${p}`) : fail(`link ${p} returned ${res.status()}`);
}

const missing = await request.get(`${BASE}/no-such-page/`);
missing.status() === 404 ? pass('unknown page gives 404') : fail(`unknown page gave ${missing.status()}`);
if (LIVE) {
  const h = (await request.get(`${BASE}/`)).headers();
  for (const k of ['content-security-policy', 'strict-transport-security', 'x-content-type-options', 'x-frame-options']) {
    h[k] ? pass(`header ${k}`) : fail(`missing header ${k}`);
  }
}

await browser.close();
server?.close();
console.log(`\n${failures ? `${failures} FAILED` : 'All checks passed'}. Screenshots: ${OUT}`);
process.exit(failures ? 1 : 0);
