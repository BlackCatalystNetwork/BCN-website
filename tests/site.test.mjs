// Checks the built site (dist/) against BCN's locked rules (CLAUDE.md here, which follows the main BCN repo's CLAUDE.md).
// Run with `npm test`, which builds first.
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync, existsSync, statSync } from 'node:fs';
import { join, relative } from 'node:path';

const dist = new URL('../dist/', import.meta.url).pathname;

function htmlFiles(dir) {
  return readdirSync(dir).flatMap((name) => {
    const path = join(dir, name);
    if (statSync(path).isDirectory()) return name === 'admin' ? [] : htmlFiles(path);
    return name.endsWith('.html') ? [path] : [];
  });
}
const pages = htmlFiles(dist).map((path) => ({
  path: relative(dist, path),
  html: readFileSync(path, 'utf8'),
}));
const text = (html) => html.replace(/<script[\s\S]*?<\/script>|<style[\s\S]*?<\/style>/g, '').replace(/<[^>]+>/g, ' ')
  .replace(/&#39;|&#x27;/g, "'").replace(/&quot;/g, '"').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&amp;/g, '&');

test('the main pages are built', () => {
  for (const p of ['index.html', 'our-story/index.html', 'resources/index.html', 'contact/index.html', 'webinars/index.html', '404.html']) {
    assert.ok(existsSync(join(dist, p)), `${p} is missing`);
  }
});

test('every page has a title and a description', () => {
  for (const { path, html } of pages) {
    assert.match(html, /<title>[^<]+<\/title>/, `${path}: no title`);
    assert.match(html, /<meta name="description" content="[^"]+"/, `${path}: no description`);
  }
});

// Each entry: what must never appear on the public site, and why.
const banned = [
  [/PMB\s*92768/i, 'the mailing address stays off the website (emails only, for CASL)'],
  [/5,000/, 'community size is 3,000+'],
  [/buy social/i, 'Buy Social Canada was removed; only BEBC #B8001'],
  [/calendly/i, 'booking uses Google Calendar Appointment Schedules'],
  [/whatsapp/i, 'say "sector community groups"'],
  [/co-?found/i, 'Banks is the sole founder; NCL co-hosts are not co-founders'],
  [/olamide/i, 'Olamide goes by "Lami" in public'],
  [/western ?f(inancial|g)/i, 'never mention Western Financial Group'],
  [/licen[cs]e (no|number|#)/i, 'no licence number is held yet'],
  // Claims only: guides may explain work permits and why employers ask about sponsorship
  [/sponsorship (help|support|assistance|services)|help (you )?(with )?(your )?(sponsorship|immigration)|immigration (help|support|assistance|services)/i, 'never claim immigration or sponsorship help'],
  [/\$\s?\d[\d,]*\s*(CAD|fee)/i, 'BCN Talent fee amount is not set'],
  [/flat fee/i, 'no fixed BCN Talent fee: pricing depends on the role (Banks, 2026-11-08)'],
  [/accelerator/i, 'the Employment Accelerator is off the site (Banks, 2026-10-24)'],
  [/mentor conversations/i, 'the mentors did not agree to Mentor Conversations (Banks, 2026-10-24)'],
  // Roast Room, 2026-10-24: describe what BCN is, never what hiring through BCN does for an employer
  [/\bDEI\b|diversity targets|employment equity|50\s*[–-]\s*30/i, 'no DEI, equity or 50–30 claims until Banks clears them'],
  [/channels miss|and stay\b|stay longer/i, 'no unproven reach or retention claims'],
  [/pre-arrival (track|preparation)/i, 'Pre-Arrival is parked with the Accelerator (BlackCatalystNetwork/BCN: context/parked_offers.md)'],
];

test('no page breaks a locked rule', () => {
  for (const { path, html } of pages) {
    const body = text(html);
    // The phone goes in the footer only (Banks, 2026-11-11), never in page copy.
    assert.doesNotMatch(text(html.slice(0, html.indexOf('<footer'))), /403[\s.-]*889[\s.-]*4257/, `${path}: the phone number belongs in the footer only`);
    for (const [pattern, why] of banned) {
      assert.doesNotMatch(body, pattern, `${path}: ${why}`);
    }
  }
});

// For employers is off the site until the business plan is final (Banks, 2026-12-05): its code stays in
// src/pages/_employers.astro, /employers/ redirects to Contact for now (302), and no page links to it.
const employersLive = existsSync(join(dist, 'employers/index.html'));
test('For employers stays hidden until Banks brings it back', () => {
  assert.ok(!employersLive, 'employers page is built: it is off the site until the business plan is final');
  assert.ok(existsSync(new URL('../src/pages/_employers.astro', import.meta.url)), 'keep the employers page code so it can come back');
  const redirects = readFileSync(new URL('../public/_redirects', import.meta.url), 'utf8');
  assert.match(redirects, /^\/employers\/ \/contact\/ 302$/m, '/employers/ must redirect (temporary 302) while the page is hidden');
  for (const { path, html } of pages) assert.doesNotMatch(text(html), /90-day/, `${path}: the 90-day guarantee lives on the hidden employers page only`);
  for (const { path, html } of pages) assert.doesNotMatch(html, /href="(https:\/\/blackcatalystnetwork\.ca)?\/employers\/?"/, `${path}: links to the hidden employers page`);
  assert.doesNotMatch(readFileSync(join(dist, 'llms.txt'), 'utf8'), /\/employers\//, 'llms.txt links to the hidden employers page');
  assert.doesNotMatch(readFileSync(join(dist, 'sitemap-0.xml'), 'utf8'), /\/employers\//, 'sitemap lists the hidden employers page');
  // Search engines and AI tools get the same BCN visitors see (critique, 2026-12-12): no BCN Talent terms in the
  // llms.txt summary (the guides listed below it are live pages) or in the Organization schema on any page.
  const summary = readFileSync(join(dist, 'llms.txt'), 'utf8').split('## Guides')[0];
  const talentTerms = /90-day|only pay if you hire|pricing depends|BCN Talent|recruit/i;
  assert.doesNotMatch(summary, talentTerms, 'llms.txt summary presents the hidden BCN Talent offer');
  for (const { path, html } of pages) {
    for (const [, block] of html.matchAll(/<script type="application\/ld\+json">(.*?)<\/script>/gs)) {
      const org = JSON.parse(block);
      if (org['@type'] === 'Organization') assert.doesNotMatch(org.description, talentTerms, `${path}: Organization schema presents BCN Talent`);
    }
  }
});

test('the BCN Talent guarantee and the referral wording never mix', { skip: !employersLive && 'For employers is hidden' }, () => {
  for (const { path, html } of pages) {
    const body = text(html);
    if (/90-day/.test(body)) assert.equal(path, 'employers/index.html', `${path}: 90-day guarantee belongs on the employers page only`);
  }
  const employers = readFileSync(join(dist, 'employers/index.html'), 'utf8');
  const talent = employers.slice(employers.indexOf('BCN Talent</h2>'), employers.indexOf('Community referrals</h2>'));
  const referrals = employers.slice(employers.indexOf('Community referrals</h2>'));
  assert.match(text(talent), /Placed candidates come with a 90-day replacement guarantee\./);
  assert.doesNotMatch(text(talent), /no guarantees/i);
  assert.match(text(referrals), /Community referrals, no vouching, no guarantees\./);
  assert.doesNotMatch(text(referrals), /90-day|pre-screened|screens/i);
});

test('internal links point at pages that exist', () => {
  for (const { path, html } of pages) {
    for (const [, href] of html.matchAll(/href="(\/[^"#?]*)"/g)) {
      const target = href.endsWith('/') ? join(dist, href, 'index.html') : join(dist, href);
      assert.ok(existsSync(target), `${path} links to ${href}, which doesn't exist`);
    }
  }
});

test('every guide is linked from at least two other pages, not just the guide list (internal links for search, 2026-11-15)', () => {
  const guides = pages.map((p) => p.path).filter((p) => /^resources\/[^/]+\/index\.html$/.test(p)).map((p) => `/${p.replace('index.html', '')}`);
  assert.ok(guides.length > 0, 'no guides found');
  // The employer guide is off For job seekers (Banks, 2026-12-06) and linked from For employers, which is hidden
  // for now: check it again once that page is back.
  const employerGuide = '/resources/bcn-talent-vs-recruitment-agency-vs-posting-a-job/';
  for (const guide of guides) {
    if (guide === employerGuide && !existsSync(join(dist, 'employers/index.html'))) continue;
    const from = pages.filter(({ path, html }) => `/${path.replace('index.html', '')}` !== guide && html.includes(`href="${guide}"`));
    assert.ok(from.length >= 2, `${guide} is linked from ${from.length} page(s); the More guides block should add more`);
  }
});

test('the blog editor is published', () => {
  assert.ok(existsSync(join(dist, 'admin/index.html')));
  assert.match(readFileSync(join(dist, 'admin/config.yml'), 'utf8'), /folder: src\/content\/posts/);
});

test('every footer shows the BEBC emblem and #B8001 (Banks, 2026-10-24)', () => {
  for (const { path, html } of pages) {
    const footer = html.slice(html.indexOf('<footer'));
    assert.match(footer, /images\/bebc-emblem\.(png|webp)/, `${path}: no BEBC emblem in the footer`);
    assert.match(footer, /#B8001/, `${path}: no #B8001 in the footer`);
    assert.match(footer, /href="https:\/\/maps\.app\.goo\.gl\/wp2SWk2LcFS8ABYY7"/, `${path}: no Google review link in the footer`);
    assert.match(footer, /href="https:\/\/forms\.gle\/svaFpCjj4Ar6eRz27"/, `${path}: no testimonial form link in the footer`);
    assert.match(footer, /href="https:\/\/buy\.stripe\.com\/cNifZhaFIbgA6Oea7VfIs0d"[^>]*>Support BCN</, `${path}: no Support BCN link in the footer (Banks, 2026-11-29)`);
    assert.match(footer, /href="tel:\+1-403-889-4257"[^>]*>403-889-4257</, `${path}: no tap-to-call phone in the footer (Banks, 2026-11-11)`);
  }
});

test('Our story shows the mission and goal Banks approved (2026-10-25)', () => {
  const body = text(readFileSync(join(dist, 'our-story/index.html'), 'utf8')).replace(/\s+/g, ' ');
  assert.ok(body.includes('Black Catalyst Network helps Black professionals and skilled newcomers land meaningful work in Canada faster, and helps employers hire them.'));
  assert.ok(body.includes('Our goal: 1 million Black professionals and skilled newcomers working in their chosen field by 2050.'));
});

test('Cloudflare hosting: redirects, editor sign-in and weekly rebuild (Banks, 2026-10-26)', () => {
  const redirects = readFileSync(join(dist, '_redirects'), 'utf8');
  for (const from of ['/about-us/', '/contact-us/', '/blog/', '/pricing-table/']) assert.match(redirects, new RegExp(`^${from} /\\S+ 301$`, 'm'), `no redirect for ${from}`);
  const admin = readFileSync(join(dist, 'admin/index.html'), 'utf8');
  assert.match(admin, /base_url: location\.origin/);
  assert.match(admin, /auth_endpoint: 'api\/auth'/);
  for (const f of ['wrangler.jsonc', 'worker/index.js', 'worker/oauth.js', '.github/workflows/weekly-rebuild.yml']) assert.ok(existsSync(new URL(`../${f}`, import.meta.url)), `${f} missing`);
  // The sign-in token only ever goes back to this same site
  assert.match(readFileSync(new URL('../worker/oauth.js', import.meta.url), 'utf8'), /e\.origin !== window\.location\.origin/);
  // Security audit (2026-11-07): GitHub sign-in asks only for 'repo', its page sends its own headers,
  // and the weekly rebuild uses the exact wrangler in package.json
  const oauth = readFileSync(new URL('../worker/oauth.js', import.meta.url), 'utf8');
  assert.match(oauth, /set\('scope', 'public_repo'\)/);
  assert.match(oauth, /'Content-Security-Policy': "default-src 'none'/);
  assert.doesNotMatch(readFileSync(new URL('../.github/workflows/weekly-rebuild.yml', import.meta.url), 'utf8'), /wrangler@/);
  assert.match(readFileSync(new URL('../package.json', import.meta.url), 'utf8'), /"wrangler": "\d+\.\d+\.\d+"/);
  // Only /api/* wakes the Worker; pages come straight from the static files
  assert.match(readFileSync(new URL('../wrangler.jsonc', import.meta.url), 'utf8'), /"run_worker_first": \["\/api\/\*"\]/);
});

test('privacy page, and analytics only ever from Cloudflare (Banks, 2026-10-26)', async () => {
  const { site } = await import('../src/site.config.ts');
  assert.ok(existsSync(join(dist, 'privacy/index.html')));
  for (const { path, html } of pages) {
    assert.match(html.slice(html.indexOf('<footer')), /href="\/privacy\/"/, `${path}: no privacy link in the footer`);
    assert.doesNotMatch(html, /googletagmanager|google-analytics|gtag\(|facebook\.net\/|hotjar|clarity\.ms/, `${path}: only Cloudflare Web Analytics is allowed`);
    if (site.cloudflareAnalyticsToken) assert.match(html, /static\.cloudflareinsights\.com\/beacon\.min\.js/, `${path}: analytics missing`);
    else assert.doesNotMatch(html, /cloudflareinsights/, `${path}: analytics on without a token`);
  }
});

test('every footer carries the land acknowledgement (Banks, 2026-10-26)', () => {
  for (const { path, html } of pages) {
    const footer = html.slice(html.indexOf('<footer'));
    assert.match(footer, /Siksika, Piikani and Kainai First Nations/, `${path}: no land acknowledgement in the footer`);
    assert.match(footer, /Tsuut’ina First Nation/, `${path}: land acknowledgement incomplete`);
    assert.match(footer, /Elbow Métis District/, `${path}: land acknowledgement is missing the Métis Nation`);
  }
});

// Guides sit in the menu on phone and desktop (Banks, 2026-11-13), pointing at the Guides section of For job seekers.
// Since 2026-11-28 they sit under Resources with Webinars, and Webinars is in the footer too (Banks).
test('the menu links to the guides, and the link lands on them', () => {
  for (const { path, html } of pages) {
    const header = html.match(/<header[\s\S]*?<\/header>/)?.[0] ?? '';
    if (!header) continue; // e.g. the blog editor
    for (const label of ['Main', 'Mobile']) {
      const menu = header.match(new RegExp(`<nav[^>]*aria-label="${label}"[^>]*>([\\s\\S]*?)<\/nav>`))?.[1] ?? '';
      assert.match(menu, /href="\/resources\/#guides"[^>]*>Guides</, `${path}: no Guides link in the ${label.toLowerCase()} menu`);
      assert.match(menu, /href="\/webinars\/"[^>]*>Webinars</, `${path}: no Webinars link in the ${label.toLowerCase()} menu`);
    }
    const footer = html.match(/<footer[\s\S]*?<\/footer>/)?.[0] ?? '';
    assert.match(footer, /href="\/webinars\/"[^>]*>Webinars</, `${path}: no Webinars link in the footer`);
  }
  const resources = pages.find((p) => p.path.replace(/index\.html$/, '').replace(/\/$/, '').endsWith('resources'));
  assert.ok(resources, 'For job seekers page not built');
  assert.match(resources.html, /id="guides"/, 'For job seekers has no #guides section for the menu link');
});

// Same capitalisation as the career app (Banks, 2026-10-24): sentence case, names keep their capitals.
const NAMES = /^(BCN|Talent|Canada|Canadian|Readiness|Gap|Black|Catalyst|Network|YouTube|ATS|I|Nigeria|Nigerian|Alberta|AAA|CACB|ExAC|BEFA|CERB|NCL|BEBC|French|English|Ontario|Ottawa|Toronto|Quebec|Manitoba|Winnipeg|AI|Claude|Grok|ChatGPT)$/;
test('headings and menu use sentence case, like the career app', () => {
  for (const { path, html } of pages) {
    // YouTube video titles come from the channel feed as written on YouTube, so video cards are skipped
    const own = html.replace(/<a class="card video"[\s\S]*?<\/a>/g, '');
    const texts = [...own.matchAll(/<(h[1-3])[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => m[2])
      .concat([...html.matchAll(/<nav[^>]*>([\s\S]*?)<\/nav>/g)].flatMap((m) => [...m[1].matchAll(/<a [^>]*>([^<]+)<\/a>/g)].map((a) => a[1])));
    for (const raw of texts) {
      const words = text(raw).trim().replace(/^\d+\.\s*/, '').split(/\s+/).slice(1); // "1. Master the…": the number isn't the first word
      for (const w of words) {
        const clean = w.replace(/[^\w'-]/g, '');
        // "Nigerian-trained": a name with a suffix keeps its capital (2026-12-16)
        if (/^[A-Z][a-z]/.test(clean)) assert.match(clean.split('-')[0], NAMES, `${path}: "${text(raw).trim()}" should be sentence case`);
      }
    }
  }
});

test('the YouTube feed reader picks the newest three videos', async () => {
  const { parseFeed } = await import('../src/lib/youtube.mjs');
  const xml = readFileSync(new URL('./fixtures/youtube-feed.xml', import.meta.url), 'utf8');
  const videos = parseFeed(xml);
  assert.equal(videos.length, 3);
  assert.equal(videos[0].title, 'AML & compliance careers in Canada');
  assert.equal(videos[1].title, 'Writing a resume that "hiring software" can read');
  assert.equal(videos[0].url, 'https://www.youtube.com/watch?v=aaaaaaaaaaa');
  assert.equal(videos[0].thumbnail, 'https://i.ytimg.com/vi/aaaaaaaaaaa/hqdefault.jpg');
});

test('the job seekers page always links to the YouTube channel', () => {
  const page = readFileSync(join(dist, 'resources/index.html'), 'utf8');
  assert.match(page, /href="https:\/\/www\.youtube\.com\/@BlackCatalystNetwork"/);
});

test('the job tracker template is published and linked from For job seekers', () => {
  assert.ok(existsSync(join(dist, 'downloads/BCN-job-tracker-template.xlsx')), 'job tracker missing from public/downloads');
  const page = readFileSync(join(dist, 'resources/index.html'), 'utf8');
  assert.match(page, /href="\/downloads\/BCN-job-tracker-template\.xlsx"/);
});

test('the capability statement is published and follows the locked rules', () => {
  assert.ok(existsSync(join(dist, 'downloads/BCN-capability-statement.pdf')), 'PDF missing from public/downloads');
  if (employersLive) {
    const employers = readFileSync(join(dist, 'employers/index.html'), 'utf8');
    assert.match(employers, /href="\/downloads\/BCN-capability-statement\.pdf"/);
  }
  const source = text(readFileSync(new URL('../capability-statement/index.html', import.meta.url), 'utf8'));
  // Banks chose to leave the capability statement's fee wording as it is for now (2026-11-08)
  for (const [pattern, why] of banned.filter(([p]) => !/flat fee/.test(p.source))) assert.doesNotMatch(source, pattern, `capability statement: ${why}`);
  assert.doesNotMatch(source, /gmail/i, 'capability statement: use info@blackcatalystnetwork.ca');
  assert.match(source, /Placed candidates come with a 90-day replacement guarantee\./);
});

// SEO / answer engines (2026-10-24)
const ldBlocks = (html) =>
  [...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].map((m) => JSON.parse(m[1]));

test('every page carries Organization data with only confirmed profiles', async () => {
  const { site } = await import('../src/site.config.ts').catch(() => ({ site: null }));
  for (const { path, html } of pages) {
    const org = ldBlocks(html).find((b) => b['@type'] === 'Organization');
    assert.ok(org, `${path}: no Organization schema`);
    assert.equal(org.name, 'Black Catalyst Network');
    assert.equal(org.email, 'info@blackcatalystnetwork.ca');
    if (site) assert.deepEqual(org.sameAs, Object.values(site.social).filter(Boolean));
  }
});

test('every FAQ schema (employers, job seekers, guides) matches the visible questions', () => {
  const bilingual = readFileSync(join(dist, 'resources/bilingual-jobs-in-canada-french/index.html'), 'utf8');
  assert.ok(ldBlocks(bilingual).some((b) => b['@type'] === 'BlogPosting'), 'guides carry BlogPosting schema');
  const guides = readdirSync(join(dist, 'resources'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `resources/${d.name}/index.html`);
  for (const page of [...(employersLive ? ['employers/index.html'] : []), 'resources/index.html', ...guides.filter((g) => ldBlocks(readFileSync(join(dist, g), 'utf8')).some((b) => b['@type'] === 'FAQPage'))]) {
    const html = readFileSync(join(dist, page), 'utf8');
    const faq = ldBlocks(html).find((b) => b['@type'] === 'FAQPage');
    assert.ok(faq, `no FAQPage schema on ${page}`);
    const visible = text(html);
    for (const q of faq.mainEntity) {
      assert.ok(visible.includes(q.name), `${page}: question not visible: ${q.name}`);
      assert.ok(visible.includes(q.acceptedAnswer.text), `${page}: answer not visible: ${q.name}`);
    }
  }
});

test('guide titles fit in Google and guides carry breadcrumbs (2026-11-23)', () => {
  const guides = readdirSync(join(dist, 'resources'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `resources/${d.name}/index.html`);
  for (const page of guides) {
    const html = readFileSync(join(dist, page), 'utf8');
    const title = text(html.match(/<title>([^<]+)<\/title>/)[1]);
    assert.ok(title.length <= 60, `${page}: title is ${title.length} characters, Google shows about 60. Add a Search title in /admin.`);
    const crumbs = ldBlocks(html).find((b) => b['@type'] === 'BreadcrumbList');
    assert.ok(crumbs, `${page}: no BreadcrumbList schema`);
    assert.deepEqual(crumbs.itemListElement.map((i) => i.name).slice(0, 2), ['Home', 'For job seekers']);
  }
});

// SEO audit check (Banks, 2026-11-29): a searchable hub title, the right author type, true share image sizes,
// and spreadsheet downloads kept out of search results
test('For job seekers has a searchable title, guides name their author and image size', () => {
  const hub = readFileSync(join(dist, 'resources/index.html'), 'utf8');
  assert.match(hub, /<title>Free career tools and guides for newcomers in Canada<\/title>/);
  // Content plan (Banks, 2026-12-05): the heading matches the search title; "For job seekers" stays above it, like the menu
  assert.match(hub, /<h1[^>]*>Free career tools and guides for newcomers in Canada<\/h1>/);
  assert.match(hub, /<p class="eyebrow"[^>]*>For job seekers<\/p>/);
  const guides = readdirSync(join(dist, 'resources'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => `resources/${d.name}/index.html`);
  for (const page of guides) {
    const html = readFileSync(join(dist, page), 'utf8');
    const { author } = ldBlocks(html).find((b) => b['@type'] === 'BlogPosting');
    if (author.name === 'Black Catalyst Network') assert.equal(author['@type'], 'Organization', page);
    else {
      assert.equal(author['@type'], 'Person', `${page}: ${author.name} is a person, not an organisation`);
      assert.equal(author.worksFor['@id'], 'https://blackcatalystnetwork.ca/#organization');
    }
    assert.match(html, /og:image:height" content="675"/, `${page}: guide cover photos are 1200x675`);
  }
  const headers = readFileSync(join(dist, '_headers'), 'utf8');
  for (const file of readdirSync(join(dist, 'downloads')).filter((f) => f.endsWith('.xlsx'))) {
    assert.match(headers, new RegExp(`/downloads/${file.replace(/\./g, '\\.')}\\n  X-Robots-Tag: noindex`), `${file} should be noindex in public/_headers`);
  }
});

test('robots.txt, llms.txt and the share image are published', () => {
  assert.match(readFileSync(join(dist, 'robots.txt'), 'utf8'), /Sitemap: https:\/\/blackcatalystnetwork\.ca\/sitemap-index\.xml/);
  const llms = readFileSync(join(dist, 'llms.txt'), 'utf8');
  for (const [pattern, why] of banned) assert.doesNotMatch(llms, pattern, `llms.txt: ${why}`);
  assert.ok(existsSync(join(dist, 'images/social-job-seekers.png')));
});

// Search and AI answers check (2026-11-22): llms.txt and the sitemap follow the guides with nothing to maintain by hand
test('llms.txt lists every published guide, and the sitemap dates each one', () => {
  const llms = readFileSync(join(dist, 'llms.txt'), 'utf8');
  const sitemap = readFileSync(join(dist, 'sitemap-0.xml'), 'utf8');
  const guides = pages.filter((p) => /^resources\/[^/]+\/index\.html$/.test(p.path)).map((p) => p.path.split('/')[1]);
  assert.ok(guides.length > 0);
  for (const slug of guides) {
    assert.ok(llms.includes(`/resources/${slug}/`), `llms.txt is missing ${slug}`);
    assert.match(sitemap, new RegExp(`/resources/${slug}/</loc><lastmod>`), `sitemap has no date for ${slug}`);
  }
});

// Banks, 2026-11-28: llms-full.txt carries every published guide in full, public content only
test('llms-full.txt has every guide and breaks no locked rule', () => {
  const full = readFileSync(join(dist, 'llms-full.txt'), 'utf8');
  for (const [pattern, why] of banned) assert.doesNotMatch(full, pattern, `llms-full.txt: ${why}`);
  assert.doesNotMatch(full, /403[\s.-]*889[\s.-]*4257/, 'llms-full.txt: the phone number belongs in the footer only');
  const guides = pages.filter((p) => /^resources\/[^/]+\/index\.html$/.test(p.path)).map((p) => p.path.split('/')[1]);
  for (const slug of guides) assert.ok(full.includes(`/resources/${slug}/`), `llms-full.txt is missing ${slug}`);
  assert.match(readFileSync(join(dist, 'llms.txt'), 'utf8'), /## Quick facts/);
});

test('every guide has a description search results show in full and a Quick answers block', () => {
  for (const { path, html } of pages.filter((p) => /^resources\/[^/]+\/index\.html$/.test(p.path))) {
    const description = text(html.match(/<meta name="description" content="([^"]+)"/)[1]);
    assert.ok(description.length <= 160, `${path}: description is ${description.length} characters; search results cut it off after about 160`);
    assert.ok(ldBlocks(html).some((b) => b['@type'] === 'FAQPage'), `${path}: add Quick answers in the editor`);
  }
});

// Guides are exempt: their percentages are writing examples ("a 95% satisfaction rating"), not BCN figures.
// So are quoted prompts in <pre> blocks (webinar prompt pages, 2026-11-28): a speaker's prompt text, not a BCN claim.
test('every percentage on the site is a survey figure and says so', () => {
  for (const { path, html } of pages.filter((p) => !/^resources\/[^/]+\//.test(p.path))) {
    const body = text(html.replace(/<pre[\s\S]*?<\/pre>/g, ''));
    for (const m of body.matchAll(/[^.]*\d+\s?%[^.]*\./g)) {
      assert.match(m[0], /surveyed/, `${path}: "${m[0].trim()}" needs "of the newer members we surveyed"`);
    }
  }
});

test('member stories carry no names, employers or off-rule content', async () => {
  const { stories } = await import('../src/stories.ts');
  for (const s of stories) {
    assert.doesNotMatch(s.quote, /clio|scotia|\bCRA\b|transcom|western|\$\s?\d|whatsapp|permanent resident/i, `story row ${s.row}`);
    // No names at all (Banks, 2026-10-24): not members, not the helpers and coaches they thank
    assert.doesNotMatch(s.quote, /\b(Banks|Banke|Joel|Timi|Tim|Daby|Judith|Lammy|Lami|Jonas|Rukevwe|Sandra|Nwadike|Isioma|Virginia|Uche|Akinbinu|Government of Canada|JVS|Yoodli)\b/, `story row ${s.row} names someone`);
    assert.ok(!('name' in s), `story row ${s.row} has a name field`);
    assert.ok(s.quote.length < 400, `story row ${s.row} is too long for a card`);
  }
});

test('member stories leave out the No answers and off-rule rows', async () => {
  const { stories } = await import('../src/stories.ts');
  const rows = stories.map((s) => s.row);
  for (const r of [8, 12, 18, 11, 28, 30]) assert.ok(!rows.includes(r), `row ${r} must stay out`);
  assert.equal(new Set(rows).size, rows.length, 'a story appears twice');
});


// Security headers (public/_headers, 2026-10-27): the policy blocks anything inline or from another site
// that it doesn't name, so the built pages must stay inside it or they would silently break.
test('security headers are set for every page', () => {
  const headers = readFileSync(join(dist, '_headers'), 'utf8');
  for (const h of ['Content-Security-Policy:', 'Strict-Transport-Security:', 'X-Content-Type-Options: nosniff',
    'X-Frame-Options: DENY', 'Referrer-Policy:', 'Permissions-Policy:']) {
    assert.ok(headers.includes(h), `public/_headers is missing ${h}`);
  }
  const sitePolicy = headers.split('/admin/*')[0];
  assert.doesNotMatch(sitePolicy, /unsafe-inline|unsafe-eval/, 'the site-wide policy allows inline code');
});

test('pages have no inline scripts, styles or handlers, and load nothing from other sites', () => {
  const allowedScripts = ['https://static.cloudflareinsights.com/'];
  for (const { path, html } of pages) {
    for (const tag of html.match(/<script\b[^>]*>/g) || []) {
      if (/type="application\/ld\+json"/.test(tag)) continue;  // data, not code
      const src = (tag.match(/\bsrc="([^"]+)"/) || [])[1];
      assert.ok(src, `${path}: inline <script> (move it to a file)`);
      assert.ok(src.startsWith('/') || allowedScripts.some((a) => src.startsWith(a)), `${path}: script from ${src}`);
    }
    assert.doesNotMatch(html, /<style\b/, `${path}: inline <style>`);
    assert.doesNotMatch(html, /\sstyle="/, `${path}: inline style=""`);
    assert.doesNotMatch(html, /\son[a-z]+="/, `${path}: inline event handler`);
    assert.doesNotMatch(html, /fonts\.googleapis|fonts\.gstatic/, `${path}: fonts come from this site`);
    for (const m of html.matchAll(/<(?:link[^>]*rel="stylesheet"|img|iframe|source)[^>]*\b(?:href|src|srcset)="(https?:\/\/[^"/]+)/g)) {
      assert.ok(['https://i.ytimg.com'].includes(m[1]), `${path}: loads ${m[1]} (add it to public/_headers first)`);
    }
    assert.doesNotMatch(html, /<form[^>]*action="https?:/, `${path}: forms post to this site only`);
  }
});

test('the blog editor script is pinned to an exact file', () => {
  const admin = readFileSync(join(dist, 'admin', 'index.html'), 'utf8');
  assert.match(admin, /decap-cms@\d+\.\d+\.\d+\/dist\/decap-cms\.js" integrity="sha384-[^"]+" crossorigin="anonymous"/);
});

test('every published guide has a cover photo with a description (Banks, 2026-11-29)', () => {
  const postsDir = new URL('../src/content/posts/', import.meta.url).pathname;
  for (const name of readdirSync(postsDir).filter((n) => n.endsWith('.md'))) {
    const front = readFileSync(join(postsDir, name), 'utf8').split(/^---$/m)[1] ?? '';
    if (/^draft:\s*true/m.test(front)) continue;
    const image = front.match(/^image:\s*['"]?([^'"\n]+)/m)?.[1]?.trim();
    assert.ok(image, `${name}: add a cover image (Banks: every guide needs one)`);
    assert.ok(existsSync(new URL(`../public${image}`, import.meta.url).pathname), `${name}: cover image ${image} is missing`);
    assert.match(front, /^imageAlt:\s*\S/m, `${name}: describe the cover image (imageAlt)`);
  }
});

// SEO audit (Banks, 2026-12-05): an Organization that can't be mixed up with similarly named groups,
// city and country only (never a street address), guides grouped by topic, and a 404 page kept out of search
test('Organization names the legal name, founder, city and country, never a street address', () => {
  for (const { path, html } of pages) {
    const org = ldBlocks(html).find((b) => b['@type'] === 'Organization');
    assert.equal(org.legalName, 'Black Catalyst Network Inc.', path);
    assert.deepEqual(org.alternateName, ['BCN', 'BCN Talent'], path);
    assert.equal(org.founder['@type'], 'Person', path);
    assert.deepEqual(org.areaServed, { '@type': 'Country', name: 'Canada' }, path);
    assert.deepEqual(Object.keys(org.address).sort(), ['@type', 'addressCountry', 'addressLocality', 'addressRegion'], `${path}: city, province and country only`);
    assert.equal(org.telephone, '+1-403-889-4257', path);
  }
});

// Content plan (Banks, 2026-12-05): guides in topic clusters with filters, three "Start here" pillars, three member
// stories with the rest on /stories/, and landing pages for the free tools.
test('For job seekers lists every guide once in its cluster, plus three to start with', () => {
  const hub = readFileSync(join(dist, 'resources/index.html'), 'utf8');
  const guides = readdirSync(join(dist, 'resources'), { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name);
  const guidesSection = hub.slice(hub.indexOf('id="guides"'));
  const list = guidesSection.slice(guidesSection.indexOf('data-guide-list'));
  // The one employer guide lives on For employers, not here (Banks, 2026-12-06)
  const employerGuides = ['bcn-talent-vs-recruitment-agency-vs-posting-a-job'];
  for (const g of guides) {
    const links = list.split(`href="/resources/${g}/"`).length - 1;
    assert.equal(links, employerGuides.includes(g) ? 0 : 1, `${g} should be listed ${employerGuides.includes(g) ? 'nowhere' : 'once'} in the guide list`);
  }
  assert.doesNotMatch(hub, /bcn-talent-vs-recruitment-agency/, 'the employer guide stays off For job seekers');
  const start = guidesSection.slice(0, guidesSection.indexOf('data-guide-filters'));
  assert.equal(start.split('<article').length - 1, 3, 'three Start here guides');
  for (const t of ['Job search foundations', 'Career pivots', 'Regulated professions', 'AI and future skills']) {
    assert.match(guidesSection, new RegExp(`data-topic="${t}"`), `no ${t} filter`);
  }
  assert.match(hub, /<script src="\/js\/guides\.js" defer><\/script>/);
  assert.ok(existsSync(join(dist, 'js/guides.js')));
});

test('member stories have their own page, and For job seekers shows three', async () => {
  const { stories } = await import('../src/stories.ts');
  const page = readFileSync(join(dist, 'stories/index.html'), 'utf8');
  assert.equal(page.split('<blockquote').length - 1, stories.length, 'every story is on /stories/');
  const hub = readFileSync(join(dist, 'resources/index.html'), 'utf8');
  assert.equal(hub.split('<blockquote').length - 1, 3);
  assert.match(hub, /href="\/stories\/"/);
});

test('the free tools have landing pages, and the merged architecture guide redirects', () => {
  for (const p of ['tools/canadian-job-titles-lookup/index.html', 'tools/canadian-resume-checker/index.html']) {
    assert.ok(existsSync(join(dist, p)), `${p} is missing`);
  }
  const hub = readFileSync(join(dist, 'resources/index.html'), 'utf8');
  for (const path of ['/careers/skills/', '/careers/work-while-you-qualify/']) {
    assert.ok(hub.includes(`careers.blackcatalystnetwork.ca${path}`), `For job seekers should link ${path}`);
    assert.ok(readFileSync(join(dist, 'llms.txt'), 'utf8').includes(path), `llms.txt should list ${path}`);
  }
  const titles = readFileSync(join(dist, 'tools/canadian-job-titles-lookup/index.html'), 'utf8');
  assert.ok((titles.match(/<tr[\s>]/g) ?? []).length >= 20, 'the job titles table should be in the page, for search');
  const redirects = readFileSync(join(dist, '_redirects'), 'utf8');
  assert.match(redirects, /^\/resources\/architecture-here-is-not-for-the-faint-hearted\/ \/resources\/nigerian-architect-to-working-in-canada\/ 301$/m);
});

test('guides send their last update as dateModified, and the 404 page is noindex', () => {
  const html = readFileSync(join(dist, 'resources/bilingual-jobs-in-canada-french/index.html'), 'utf8');
  const post = ldBlocks(html).find((b) => b['@type'] === 'BlogPosting');
  assert.ok(post.dateModified >= post.datePublished);
  const notFound = readFileSync(join(dist, '404.html'), 'utf8');
  assert.match(notFound, /<meta name="robots" content="noindex"/);
  assert.doesNotMatch(notFound, /rel="canonical"/);
});

test('events hub has live and on-demand sections with progressive enhancement', async () => {
  const { upcomingWebinars, eventTopics, externalEvents, upcomingExternalEvents, upcoming } = await import('../src/webinars.ts');
  const hub = readFileSync(join(dist, 'webinars/index.html'), 'utf8');
  for (const id of ['upcoming', 'recordings', 'resources', 'past']) assert.match(hub, new RegExp('id="' + id + '"'));
  assert.match(hub, /id="event-topic"/);
  assert.match(hub, /data-event-filters[^>]*hidden|hidden[^>]*data-event-filters/);
  assert.match(hub, /<script\b(?=[^>]*\bsrc="\/js\/upcoming\.js")(?=[^>]*\bdefer\b)[^>]*><\/script>/);
  assert.ok(existsSync(join(dist, 'js/upcoming.js')));
  for (const event of upcomingWebinars) {
    assert.ok(eventTopics.includes(event.topic));
    assert.ok(Date.parse(event.start) < Date.parse(event.end));
    assert.ok(upcoming(new Date(Date.parse(event.end) - 1)).includes(event));
    assert.ok(!upcoming(new Date(event.end)).includes(event));
  }
  for (const event of externalEvents) {
    assert.ok(eventTopics.includes(event.topic));
    assert.ok(event.url.startsWith('https://'));
    assert.ok(Date.parse(event.start) < Date.parse(event.end));
    assert.ok(upcomingExternalEvents(new Date(Date.parse(event.end) - 1)).includes(event));
    assert.ok(!upcomingExternalEvents(new Date(event.end)).includes(event));
  }
  assert.doesNotMatch(hub, /meet\.google\.com|zoom\.us\/j\//i, 'private meeting links must not be published');
});

test('legacy FAQ redirects and guide-to-role links remain crawlable', async () => {
  const redirects = readFileSync(join(dist, '_redirects'), 'utf8');
  for (const from of ['/faqs/', '/faqs']) {
    assert.ok(redirects.split('\n').includes(`${from} /resources/#faq 301`));
  }
  assert.match(readFileSync(join(dist, 'resources/index.html'), 'utf8'), /id="faq"/);
  const { guideRoleLinks } = await import('../src/guideRoleLinks.ts');
  for (const [guide, role] of Object.entries(guideRoleLinks)) {
    const html = readFileSync(join(dist, 'resources', guide, 'index.html'), 'utf8');
    assert.ok(html.includes(`href="https://careers.blackcatalystnetwork.ca/careers/skills/${role.slug}/"`), guide);
    assert.ok(html.includes(`${role.label} skills in Canada`), guide);
  }
  assert.match(readFileSync(join(dist, 'tools/canadian-resume-checker/index.html'), 'utf8'), /Canadian resume checklist/);
  assert.match(readFileSync(join(dist, 'tools/canadian-job-titles-lookup/index.html'), 'utf8'), /Canadian job title equivalents/);
});

// Image audit (2026-12-26): alt text, sizes and cover photos are checked on every build, not by eye.
const imgTags = (html) => html.match(/<img\b[^>]*>/g) ?? [];
const attr = (tag, name) => tag.match(new RegExp(`\\s${name}="([^"]*)"`))?.[1];

test('every image has alt text, a width and a height', () => {
  // Empty alt only where the text next to the image already says the same: YouTube thumbnails and upcoming webinar flyers.
  const decorative = (tag) => /i\.ytimg\.com|class="event-flyer"/.test(tag);
  for (const { path, html } of pages) {
    for (const tag of imgTags(html)) {
      const alt = attr(tag, 'alt');
      assert.ok(alt !== undefined, `${path}: image without an alt attribute: ${tag}`);
      assert.ok(attr(tag, 'width') && attr(tag, 'height'), `${path}: give this image a width and height so the page doesn't jump: ${tag}`);
      if (decorative(tag)) continue;
      assert.ok(alt.trim().length >= 10, `${path}: describe this image (alt is empty or too short): ${tag}`);
      assert.doesNotMatch(alt, /\.(jpe?g|png|webp|gif)\b|^(image|photo|picture|img)\b/i, `${path}: alt text should say what the image shows: ${tag}`);
    }
  }
});

function jpegSize(path) {
  const b = readFileSync(path);
  if (b[0] !== 0xff || b[1] !== 0xd8) return null;
  for (let i = 2; i < b.length - 9;) {
    if (b[i] !== 0xff) { i++; continue; }
    const marker = b[i + 1];
    if (marker >= 0xc0 && marker <= 0xcf && ![0xc4, 0xc8, 0xcc].includes(marker)) {
      return { height: b.readUInt16BE(i + 5), width: b.readUInt16BE(i + 7) };
    }
    i += 2 + b.readUInt16BE(i + 2);
  }
  return null;
}

test('every guide has its own 1200x675 JPEG cover under 160 KB (Banks: never reuse another guide\'s photo)', () => {
  const postsDir = new URL('../src/content/posts/', import.meta.url).pathname;
  const seen = new Map();
  for (const name of readdirSync(postsDir).filter((n) => n.endsWith('.md'))) {
    const front = readFileSync(join(postsDir, name), 'utf8').split(/^---$/m)[1] ?? '';
    if (/^draft:\s*true/m.test(front)) continue;
    const image = front.match(/^image:\s*['"]?([^'"\n]+)/m)?.[1]?.trim();
    if (!image) continue; // the cover-photo test above reports it
    const file = new URL(`../public${image}`, import.meta.url).pathname;
    if (!existsSync(file)) continue;
    const bytes = readFileSync(file);
    const key = `${bytes.length}:${bytes.subarray(0, 4096).toString('base64')}`;
    assert.ok(!seen.has(image) && !seen.has(key), `${name}: uses the same cover photo as ${seen.get(image) ?? seen.get(key)}; pick a spare or ask Banks for more`);
    seen.set(image, name); seen.set(key, name);
    assert.deepEqual(jpegSize(file), { width: 1200, height: 675 }, `${name}: cover must be a 1200x675 JPEG`);
    assert.ok(bytes.length <= 160 * 1024, `${name}: cover is ${Math.round(bytes.length / 1024)} KB, keep it under ~150 KB`);
  }
});

test('member stories carry no photos, so no stock model reads as a member', () => {
  const html = pages.find((p) => p.path === 'stories/index.html').html;
  const main = html.split('<main')[1].split('</main>')[0];
  assert.equal(imgTags(main).length, 0, 'stories/: keep photos off the member stories page');
});
