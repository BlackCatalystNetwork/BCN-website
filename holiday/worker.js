// BCN Holiday Exchange (holiday.blackcatalystnetwork.ca). A separate Cloudflare Worker from the main website:
// static pages in public/, the wish wall's data in D1 (binding DB, schema.sql), and a private review page
// for Banks at /review (password in the REVIEW_PASSWORD secret). README.md has the setup steps.

import SCHEMA from './schema.sql';

const CITIES = ["Toronto","Calgary","Edmonton","Montréal","Vancouver","Ottawa","Winnipeg","Mississauga","Brampton","Halifax","Regina","Saskatoon","Québec City","Hamilton","London","Kitchener-Waterloo","Victoria","St. John's","Moncton","Charlottetown","Whitehorse","Yellowknife","Iqaluit","Elsewhere in Canada"];
const KINDS = ["career", "winter", "joy"];
const VIAS = ["email", "whatsapp", "text"];
const DELETE_ALL_AFTER = Date.UTC(2027, 0, 31, 7); // Jan 31 2027, midnight in Alberta (privacy notice promise)
const DAY = 86400e3;

const json = (data, status = 200) => new Response(JSON.stringify(data), {
  status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store' },
});
const bad = (error, status = 400) => json({ error }, status);
const clean = (v, max) => String(v ?? '').replace(/[\u0000-\u0008\u000b-\u001f\u007f]/g, '').replace(/\s+/g, ' ').trim().slice(0, max);
const id = () => crypto.randomUUID();
const token = () => [...crypto.getRandomValues(new Uint8Array(18))].map((b) => b.toString(16).padStart(2, '0')).join('');

// If the HASH_SALT secret is ever missing, use a random salt that lives only in this Worker's memory, never a fixed
// word in this public code: daily limits get a little looser, but nobody can rebuild an address from its hash.
// (Made on first use: Workers can't make random numbers at start-up.)
let fallbackSalt = '';
async function ipHash(request, env) {
  if (!env.HASH_SALT && !fallbackSalt) fallbackSalt = token() + token();
  const ip = request.headers.get('cf-connecting-ip') || 'unknown';
  const day = new Date().toISOString().slice(0, 10); // salted per day, so it can't be used to follow anyone
  const data = new TextEncoder().encode(`${env.HASH_SALT || fallbackSalt}|${day}|${ip}`);
  const digest = await crypto.subtle.digest('SHA-256', data);
  return [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
}

// The house rules, checked the same way in the browser (public/app.js) and here.
function checkWish(text) {
  if (text.length < 12) return 'Tell us a little more about your wish (at least a few words).';
  if (text.length > 160) return 'Keep your wish to 160 characters so it fits on a tag.';
  if (/[$€£]\s?\d|\d+\s?(\$|dollars|bucks|cad)\b|e-?transfer|\bcash\b|paypal|interac/i.test(text)) return "Wishes can't ask for money or transfers. Try asking for the thing the money would buy, like a gift card for groceries.";
  if (/https?:\/\/|www\.|\.com\b|\.ca\b/i.test(text)) return 'Please take the link out of your wish.';
  if (/@\S+\.\S+/.test(text)) return 'Please take the email address out of your wish. Put it in the private field instead.';
  if (/(\d[\s-.]?){9,}/.test(text)) return 'Please take the phone number out of your wish. Put it in the private field instead.';
  return '';
}
const isEmail = (s) => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(s);
const isPhone = (s) => (s.match(/\d/g) || []).length >= 10;

async function body(request) {
  try { return await request.json(); } catch { return null; }
}
async function tooMany(env, table, hash, limit) {
  const row = await env.DB.prepare(`SELECT COUNT(*) AS n FROM ${table} WHERE ip_hash = ? AND created_at > ?`).bind(hash, Date.now() - DAY).first();
  return (row?.n || 0) >= limit;
}

// Tables are created on the first request after a deploy (CREATE TABLE IF NOT EXISTS), so there's no setup step.
let schemaReady = null;
function ensureSchema(env) {
  if (!schemaReady) {
    const statements = SCHEMA.replace(/--.*$/gm, '').split(';').map((s) => s.trim()).filter(Boolean);
    schemaReady = env.DB.batch(statements.map((s) => env.DB.prepare(s))).catch((e) => { schemaReady = null; throw e; });
  }
  return schemaReady;
}

// ---------- public routes ----------
async function listWishes(env) {
  const { results } = await env.DB.prepare(
    "SELECT id, text, city, kind, status, COALESCE(approved_at, created_at) AS t FROM wishes WHERE status IN ('open','granted') ORDER BY t DESC LIMIT 1000"
  ).all();
  const wishes = results.map((w) => ({ id: w.id, text: w.text, city: w.city, kind: w.kind, t: w.t, granted: w.status === 'granted' }));
  return json({ wishes });
}

async function postWish(request, env) {
  const b = await body(request); if (!b) return bad('Something went wrong sending your wish. Please try again.');
  if (b.website) return json({ ok: true, removeToken: token() }); // honeypot: bots fill the hidden field
  const text = clean(b.text, 200), city = clean(b.city, 40), kind = clean(b.kind, 10), via = clean(b.via, 10), contact = clean(b.contact, 120);
  const err = checkWish(text)
    || (!CITIES.includes(city) && "Choose the city you're in, or Elsewhere in Canada.")
    || (!KINDS.includes(kind) && 'Choose what kind of wish it is.')
    || (!VIAS.includes(via) && 'Choose how BCN should reach you.')
    || (via === 'email' ? !isEmail(contact) && 'Check your email address.' : !isPhone(contact) && 'Check your phone number, with the area code.')
    || (b.agree !== true && "Please confirm you're 18 or older and have read the privacy notice.");
  if (err) return bad(err);
  const hash = await ipHash(request, env);
  if (await tooMany(env, 'wishes', hash, 3)) return bad("You've already sent a few wishes today. Please try again tomorrow.", 429);
  const removeToken = token();
  await env.DB.prepare('INSERT INTO wishes (id, text, city, kind, via, contact, remove_token, ip_hash, created_at) VALUES (?,?,?,?,?,?,?,?,?)')
    .bind(id(), text, city, kind, via, contact, removeToken, hash, Date.now()).run();
  return json({ ok: true, removeToken });
}

async function removeWish(request, env) {
  const b = await body(request); const t = clean(b?.token, 64);
  if (!/^[0-9a-f]{36}$/.test(t)) return bad('That link is not valid.');
  const r = await env.DB.prepare("UPDATE wishes SET status = 'removed', contact = '' WHERE remove_token = ? AND status != 'removed'").bind(t).run();
  if (!r.meta.changes) return bad('That wish was already taken down, or the link is not valid.', 404);
  return json({ ok: true });
}

async function postGrant(request, env) {
  const b = await body(request); if (!b) return bad('Something went wrong. Please try again.');
  if (b.website) return json({ ok: true });
  const wishId = clean(b.wishId, 40), name = clean(b.name, 60), how = clean(b.how, 400), email = clean(b.email, 120);
  if (!name) return bad('Add your first name.');
  if (how.length < 8) return bad("Tell us a little about what you'd like to do.");
  if (!isEmail(email)) return bad('Add an email address so BCN can reach you.');
  const wish = await env.DB.prepare("SELECT status FROM wishes WHERE id = ?").bind(wishId).first();
  if (!wish || wish.status !== 'open') return bad('That wish is no longer open. Try another one on the list.', 404);
  const hash = await ipHash(request, env);
  if (await tooMany(env, 'grants', hash, 15)) return bad("You've sent a lot of offers today. Please try again tomorrow.", 429);
  await env.DB.prepare('INSERT INTO grants (id, wish_id, name, how, email, ip_hash, created_at) VALUES (?,?,?,?,?,?,?)')
    .bind(id(), wishId, name, how, email, hash, Date.now()).run();
  return json({ ok: true });
}

async function listOffers(env) {
  const { results } = await env.DB.prepare(
    "SELECT id, title, who, text, total, left_count FROM offers WHERE status = 'live' ORDER BY created_at DESC LIMIT 200"
  ).all();
  return json({ offers: results.map((o) => ({ id: o.id, title: o.title, who: o.who, text: o.text, total: o.total, left: o.left_count })) });
}

async function postOffer(request, env) {
  const b = await body(request); if (!b) return bad('Something went wrong. Please try again.');
  if (b.website) return json({ ok: true });
  const name = clean(b.name, 60), text = clean(b.how, 400), email = clean(b.email, 120);
  if (!name) return bad('Add your first name.');
  if (text.length < 8) return bad("Tell us what you'd like to offer.");
  if (!isEmail(email)) return bad('Add an email address so BCN can reach you.');
  const hash = await ipHash(request, env);
  if (await tooMany(env, 'offers', hash, 5)) return bad("You've sent a few offers today. Please try again tomorrow.", 429);
  await env.DB.prepare('INSERT INTO offers (id, text, name, email, ip_hash, created_at) VALUES (?,?,?,?,?,?)')
    .bind(id(), text, name, email, hash, Date.now()).run();
  return json({ ok: true });
}

async function postClaim(request, env) {
  const b = await body(request); if (!b) return bad('Something went wrong. Please try again.');
  if (b.website) return json({ ok: true });
  const offerId = clean(b.offerId, 40), name = clean(b.name, 60), how = clean(b.how, 400), email = clean(b.email, 120);
  if (!name) return bad('Add your first name.');
  if (how.length < 8) return bad("Tell us a little about what you're hoping for.");
  if (!isEmail(email)) return bad('Add an email address so BCN can reach you.');
  const hash = await ipHash(request, env);
  if (await tooMany(env, 'claims', hash, 5)) return bad("You've claimed a few gifts today. Please try again tomorrow.", 429);
  // Record the claim and take one spot in one transaction (a D1 batch), and only while a spot is left: two people
  // can't take the last one, and a spot is never used up without its claim being saved.
  const spotLeft = "FROM offers WHERE id = ? AND status = 'live' AND left_count > 0";
  const [claim] = await env.DB.batch([
    env.DB.prepare(`INSERT INTO claims (id, offer_id, name, how, email, ip_hash, created_at) SELECT ?,?,?,?,?,?,? ${spotLeft}`)
      .bind(id(), offerId, name, how, email, hash, Date.now(), offerId),
    env.DB.prepare(`UPDATE offers SET left_count = left_count - 1 WHERE id = ? AND status = 'live' AND left_count > 0`).bind(offerId),
  ]);
  if (!claim.meta.changes) return bad('Sorry, that gift has all been claimed.', 409);
  return json({ ok: true });
}

// ---------- review routes (Banks, and Claude's intro-drafting task) ----------
// Returns '' when the password matches, or the reason it doesn't (shown as the 401 message).
// Lenient about the header's shape: "Bearer <pw>", "Bearer Bearer <pw>" (a secret saved with the prefix
// twice) and stray spaces all work, so a network secret set up either way still signs in.
function authProblem(request, env) {
  const pw = (env.REVIEW_PASSWORD || '').trim();
  if (pw.length < 12) return 'The review password isn\'t set up on the Worker (REVIEW_PASSWORD, 12+ characters).';
  const header = (request.headers.get('authorization') || '').trim();
  if (!header) return 'No password was sent.';
  const got = header.replace(/^(bearer\s+)+/i, '').trim();
  if (got.length !== pw.length) return 'Wrong password.';
  let diff = 0; for (let i = 0; i < pw.length; i++) diff |= pw.charCodeAt(i) ^ got.charCodeAt(i);
  return diff === 0 ? '' : 'Wrong password.';
}

async function reviewData(env) {
  const q = (sql) => env.DB.prepare(sql).all().then((r) => r.results);
  const [wishes, grants, offers, claims, counts] = await Promise.all([
    q("SELECT id, text, city, kind, via, contact, status, created_at, approved_at, granted_at FROM wishes WHERE status IN ('pending','open','granted') ORDER BY created_at DESC"),
    q("SELECT g.id, g.wish_id, g.name, g.how, g.email, g.status, g.created_at, w.text AS wish_text, w.city AS wish_city, w.via AS wish_via, w.contact AS wish_contact, w.status AS wish_status FROM grants g LEFT JOIN wishes w ON w.id = g.wish_id WHERE g.status != 'declined' ORDER BY g.created_at DESC"),
    q("SELECT id, title, who, text, total, left_count, name, email, status, created_at FROM offers WHERE status IN ('pending','live') ORDER BY created_at DESC"),
    q("SELECT c.id, c.offer_id, c.name, c.how, c.email, c.status, c.created_at, o.title AS offer_title, o.name AS offer_name, o.email AS offer_email FROM claims c LEFT JOIN offers o ON o.id = c.offer_id WHERE c.status != 'declined' ORDER BY c.created_at DESC"),
    q("SELECT status, COUNT(*) AS n FROM wishes GROUP BY status"),
  ]);
  return json({ wishes, grants, offers, claims, counts });
}

const ACTIONS = {
  'wish:approve': ["UPDATE wishes SET status = 'open', approved_at = ? WHERE id = ? AND status = 'pending'", true],
  'wish:reject': ["UPDATE wishes SET status = 'rejected', contact = '' WHERE id = ? AND status IN ('pending','open')"],
  'wish:granted': ["UPDATE wishes SET status = 'granted', granted_at = ? WHERE id = ? AND status = 'open'", true],
  'wish:reopen': ["UPDATE wishes SET status = 'open', granted_at = NULL WHERE id = ? AND status = 'granted'"],
  'grant:drafted': ["UPDATE grants SET status = 'drafted' WHERE id = ? AND status = 'new'"],
  'grant:introduced': ["UPDATE grants SET status = 'introduced' WHERE id = ?"],
  'grant:decline': ["UPDATE grants SET status = 'declined' WHERE id = ?"],
  'claim:drafted': ["UPDATE claims SET status = 'drafted' WHERE id = ? AND status = 'new'"],
  'claim:introduced': ["UPDATE claims SET status = 'introduced' WHERE id = ?"],
  'claim:decline': ["UPDATE claims SET status = 'declined' WHERE id = ?"],
  'offer:reject': ["UPDATE offers SET status = 'rejected' WHERE id = ? AND status = 'pending'"],
  'offer:close': ["UPDATE offers SET status = 'closed' WHERE id = ? AND status = 'live'"],
};

async function reviewAction(request, env) {
  const b = await body(request); if (!b) return bad('Bad request.');
  const action = clean(b.action, 30), target = clean(b.id, 40);
  if (action === 'offer:approve') {
    const title = clean(b.title, 80), who = clean(b.who, 100), total = Math.max(1, Math.min(500, parseInt(b.total, 10) || 1));
    if (!title || !who) return bad('Give the offer a title and a short public description of who is offering it.');
    const r = await env.DB.prepare("UPDATE offers SET status = 'live', title = ?, who = ?, total = ?, left_count = ? WHERE id = ? AND status = 'pending'").bind(title, who, total, total, target).run();
    return json({ ok: !!r.meta.changes });
  }
  const a = ACTIONS[action]; if (!a) return bad('Unknown action.');
  const stmt = env.DB.prepare(a[0]);
  const r = await (a[1] ? stmt.bind(Date.now(), target) : stmt.bind(target)).run();
  return json({ ok: !!r.meta.changes });
}

// ---------- privacy clean-up ----------
async function purge(env, now = Date.now()) {
  if (now >= DELETE_ALL_AFTER) {
    await env.DB.batch(['wishes', 'grants', 'offers', 'claims'].map((t) => env.DB.prepare(`DELETE FROM ${t}`)));
    return 'all';
  }
  // Wishes taken down or rejected keep no contact details; drop them after a week.
  await env.DB.prepare("DELETE FROM wishes WHERE status IN ('removed','rejected') AND created_at < ?").bind(now - 7 * DAY).run();
  return 'old';
}

export default {
  async fetch(request, env) {
    const url = new URL(request.url); const p = url.pathname; const m = request.method;
    try { // each route is awaited, so a database error lands in the catch below and gets a plain message
      if (p.startsWith('/api/')) {
        await ensureSchema(env);
        // Every public form closes on the deletion date (taking a wish down still works).
        if (m === 'POST' && ['/api/wishes', '/api/grants', '/api/offers', '/api/claims'].includes(p) && Date.now() >= DELETE_ALL_AFTER) {
          return bad('The Holiday Exchange has closed for this year.');
        }
        if (p === '/api/config' && m === 'GET') return json({ open: Date.now() < DELETE_ALL_AFTER });
        if (p === '/api/wishes' && m === 'GET') return await listWishes(env);
        if (p === '/api/wishes' && m === 'POST') return await postWish(request, env);
        if (p === '/api/remove' && m === 'POST') return await removeWish(request, env);
        if (p === '/api/grants' && m === 'POST') return await postGrant(request, env);
        if (p === '/api/offers' && m === 'GET') return await listOffers(env);
        if (p === '/api/offers' && m === 'POST') return await postOffer(request, env);
        if (p === '/api/claims' && m === 'POST') return await postClaim(request, env);
        if (p.startsWith('/api/review')) {
          const problem = authProblem(request, env);
          if (problem) return bad(problem, 401);
          if (p === '/api/review' && m === 'GET') return await reviewData(env);
          if (p === '/api/review' && m === 'POST') return await reviewAction(request, env);
        }
        return bad('Not found.', 404);
      }
      return env.ASSETS.fetch(request);
    } catch (e) {
      console.error(e);
      return bad('Something went wrong on our side. Please try again in a minute.', 500);
    }
  },
  async scheduled(_event, env) { await ensureSchema(env); await purge(env); },
};
