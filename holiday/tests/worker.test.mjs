// Holiday Exchange Worker tests (2026-12-12): run with `node --test holiday/tests/*.test.mjs` (also in the Tests
// workflow). A small stand-in for Cloudflare D1 runs on Node's built-in SQLite, so the real schema.sql and the real
// SQL in worker.js are what get tested.
import { test, beforeEach } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, writeFileSync, mkdtempSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { DatabaseSync } from 'node:sqlite';

const here = new URL('..', import.meta.url);
const schema = readFileSync(new URL('schema.sql', here), 'utf8');
// worker.js imports schema.sql through Wrangler; give Node the same text as a plain string.
const source = readFileSync(new URL('worker.js', here), 'utf8')
  .replace("import SCHEMA from './schema.sql';", `const SCHEMA = ${JSON.stringify(schema)};`);
const file = join(mkdtempSync(join(tmpdir(), 'holiday-')), 'worker.mjs');
writeFileSync(file, source);
const worker = (await import(file)).default;

// D1 stand-in: prepare/bind/run/first/all, and batch() as one transaction, like D1.
function fakeD1() {
  const db = new DatabaseSync(':memory:');
  db.exec(schema); // the Worker creates the tables once per start-up; each test gets a fresh database
  const statement = (sql, args = []) => ({
    sql, args,
    bind: (...a) => statement(sql, a),
    run: async () => { const r = db.prepare(sql).run(...args); return { meta: { changes: Number(r.changes) } }; },
    first: async () => db.prepare(sql).get(...args) ?? null,
    all: async () => ({ results: db.prepare(sql).all(...args) }),
  });
  return {
    raw: db,
    prepare: (sql) => statement(sql),
    batch: async (stmts) => {
      db.exec('BEGIN');
      try {
        const out = [];
        for (const s of stmts) out.push(await s.run());
        db.exec('COMMIT');
        return out;
      } catch (e) { db.exec('ROLLBACK'); throw e; }
    },
  };
}

let env;
const PASSWORD = 'a-long-test-passphrase';
beforeEach(() => {
  env = { DB: fakeD1(), HASH_SALT: 'test-salt', REVIEW_PASSWORD: PASSWORD, ASSETS: { fetch: async () => new Response('page') } };
});
let ipCounter = 0;
const call = async (path, { method = 'GET', body, ip = `10.0.0.${++ipCounter % 250}`, auth } = {}) => {
  const headers = { 'cf-connecting-ip': ip, 'content-type': 'application/json' };
  if (auth) headers.authorization = `Bearer ${auth}`;
  const res = await worker.fetch(new Request(`https://holiday.test${path}`, { method, headers, body: body && JSON.stringify(body) }), env);
  return { status: res.status, data: await res.json() };
};
const wish = (extra = {}) => ({ text: 'A warm winter coat for my son', city: 'Calgary', kind: 'winter', via: 'email', contact: 'parent@example.com', agree: true, ...extra });
const liveOffer = async (total) => {
  await call('/api/offers', { method: 'POST', body: { name: 'Ada', how: 'Three mock interviews', email: 'ada@example.com' } });
  const { id } = env.DB.raw.prepare('SELECT id FROM offers').get();
  await call('/api/review', { method: 'POST', auth: PASSWORD, body: { action: 'offer:approve', id, title: 'Mock interview', who: 'An HR manager', total } });
  return id;
};
const claim = (offerId, ip) => call('/api/claims', { method: 'POST', ip, body: { offerId, name: 'Tolu', how: 'I have interviews next month', email: 'tolu@example.com' } });

test('a new wish waits for review and never shows its contact details', async () => {
  const sent = await call('/api/wishes', { method: 'POST', body: wish() });
  assert.equal(sent.status, 200);
  assert.match(sent.data.removeToken, /^[0-9a-f]{36}$/);
  assert.deepEqual((await call('/api/wishes')).data.wishes, [], 'pending wishes are not public');
  const { id } = env.DB.raw.prepare('SELECT id FROM wishes').get();
  await call('/api/review', { method: 'POST', auth: PASSWORD, body: { action: 'wish:approve', id } });
  const [shown] = (await call('/api/wishes')).data.wishes;
  assert.equal(shown.text, 'A warm winter coat for my son');
  assert.ok(!JSON.stringify(shown).includes('parent@example.com'), 'contact details stay private');
});

test('wishes asking for money, links or contact details are refused', async () => {
  for (const text of ['Please send $200 for groceries', 'Help me at www.example.com please', 'Email me at me@example.com today', 'Call me on 403 555 1234 5 please']) {
    assert.equal((await call('/api/wishes', { method: 'POST', body: wish({ text }) })).status, 400, text);
  }
});

test('the review page needs the password', async () => {
  assert.equal((await call('/api/review')).status, 401);
  assert.equal((await call('/api/review', { auth: 'wrong-password-123' })).status, 401);
  assert.equal((await call('/api/review', { auth: PASSWORD })).status, 200);
  env.REVIEW_PASSWORD = 'short';
  assert.equal((await call('/api/review', { auth: 'short' })).status, 401, 'a short password is never accepted');
});

test('the last gift goes to one person, and every spot taken has its claim saved', async () => {
  const offerId = await liveOffer(2);
  const results = await Promise.all([1, 2, 3, 4].map((n) => claim(offerId, `10.1.0.${n}`)));
  assert.deepEqual(results.map((r) => r.status).sort(), [200, 200, 409, 409]);
  const { left_count } = env.DB.raw.prepare('SELECT left_count FROM offers WHERE id = ?').get(offerId);
  const { n } = env.DB.raw.prepare('SELECT COUNT(*) AS n FROM claims').get();
  assert.equal(left_count, 0);
  assert.equal(n, 2, 'two spots taken, two claims saved');
});

test('if saving a claim fails, the spot is given back', async () => {
  const offerId = await liveOffer(1);
  env.DB.raw.exec('CREATE TRIGGER break_update BEFORE UPDATE ON offers BEGIN SELECT RAISE(ABORT, \'disk full\'); END');
  assert.equal((await claim(offerId, '10.2.0.1')).status, 500);
  env.DB.raw.exec('DROP TRIGGER break_update');
  assert.equal(env.DB.raw.prepare('SELECT COUNT(*) AS n FROM claims').get().n, 0, 'no claim without its spot');
  assert.equal(env.DB.raw.prepare('SELECT left_count FROM offers').get().left_count, 1, 'no spot without its claim');
  assert.equal((await claim(offerId, '10.2.0.2')).status, 200);
});

test('a closed or pending gift cannot be claimed', async () => {
  await call('/api/offers', { method: 'POST', body: { name: 'Ada', how: 'Resume review', email: 'ada@example.com' } });
  const { id } = env.DB.raw.prepare('SELECT id FROM offers').get();
  assert.equal((await claim(id, '10.3.0.1')).status, 409);
});

test('daily limits per visitor', async () => {
  const ip = '10.4.0.1';
  for (let i = 0; i < 3; i++) assert.equal((await call('/api/wishes', { method: 'POST', ip, body: wish() })).status, 200);
  assert.equal((await call('/api/wishes', { method: 'POST', ip, body: wish() })).status, 429);
});

test('without HASH_SALT, no fixed salt is used', async () => {
  delete env.HASH_SALT;
  await call('/api/wishes', { method: 'POST', ip: '10.5.0.1', body: wish() });
  const { ip_hash } = env.DB.raw.prepare('SELECT ip_hash FROM wishes').get();
  const day = new Date().toISOString().slice(0, 10);
  const digest = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`bcn-holiday|${day}|10.5.0.1`));
  const oldHash = [...new Uint8Array(digest)].slice(0, 12).map((b) => b.toString(16).padStart(2, '0')).join('');
  assert.notEqual(ip_hash, oldHash);
  assert.ok(!/HASH_SALT \|\| '/.test(source), 'no fixed fallback salt in the code');
});

test('after closing, every public form refuses new entries, removal still works, and the cron deletes everything', async () => {
  const sent = await call('/api/wishes', { method: 'POST', body: wish() });
  const offerId = await liveOffer(3);
  const realNow = Date.now;
  Date.now = () => Date.UTC(2027, 0, 31, 8);
  try {
    for (const [path, body] of [['/api/wishes', wish()], ['/api/grants', { wishId: 'x', name: 'A', how: 'I can help', email: 'a@example.com' }],
      ['/api/offers', { name: 'A', how: 'Something nice', email: 'a@example.com' }], ['/api/claims', { offerId, name: 'A', how: 'Please, thank you', email: 'a@example.com' }]]) {
      const r = await call(path, { method: 'POST', body });
      assert.equal(r.status, 400, path);
      assert.match(r.data.error, /closed/, path);
    }
    assert.equal((await call('/api/remove', { method: 'POST', body: { token: sent.data.removeToken } })).status, 200);
    await worker.scheduled({}, env);
    for (const t of ['wishes', 'grants', 'offers', 'claims']) assert.equal(env.DB.raw.prepare(`SELECT COUNT(*) AS n FROM ${t}`).get().n, 0, t);
  } finally { Date.now = realNow; }
});
