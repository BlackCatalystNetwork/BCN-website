# BCN Holiday Exchange

holiday.blackcatalystnetwork.ca (Banks, 2026-11-26): a holiday wish wall for the BCN community. People post one wish with their city. Others offer to grant it, or list "gifts on offer" for several people. BCN makes every introduction privately. The page also has the "How African is your Christmas?" quiz and a Support BCN section (Interac e-Transfer to info@, Banks 2026-11-26; kept separate from wishes, which can never ask for money).

It is a **separate Cloudflare Worker (`bcn-holiday`)** from the main website (`bcn-website`) and doesn't change the main site's build.

| Path | What it is |
|---|---|
| `/` | The public page (`public/index.html`, `app.js`, `app.css`) |
| `/review` | Banks's private review page: approve wishes, see grant offers with both people's contact details, put gift offers live |
| `/privacy` | Privacy notice (what's collected, deleted by Jan 31, 2027) |
| `/remove#<token>` | The private take-down link each wish maker gets |
| `/api/*` | `worker.js`, with the data in a D1 database (`schema.sql`) |

## House rules (checked in the browser and again in `worker.js`)
- Things, services and help only. No cash, e-transfers or money amounts. No links, emails or phone numbers in a wish. 160 characters at most.
- Every wish waits for Banks's approval before it appears. Contact details are never returned by a public route.
- Spam guard: a hidden honeypot field and a per-day limit per visitor (3 wishes, 15 grant offers, 5 gift offers, 5 claims), using a scrambled code that changes daily.
- A daily cron deletes take-downs and rejected wishes after 7 days, and deletes everything on Jan 31, 2027.

## Introductions (Banks, 2026-11-26)
Banks approves wishes. Claude drafts each intro email from info@ for every new grant offer or gift claim, and Banks presses Send. Nobody's details go to the other person until both have agreed. After an intro goes out, mark it "introduced" on `/review`, and mark the wish "granted" once it has happened.

## One-time setup in Cloudflare (Banks)
1. **Create the Worker.** Workers & Pages → Create → Import a repository → `BlackCatalystNetwork/BCN-website`. Name it `bcn-holiday`. Under advanced settings set **Root directory** to `holiday` and leave the build command empty. Deploy command: `npx wrangler deploy`. Under Build watch paths, include only `holiday/*` so blog posts don't rebuild it. The first deploy creates the `bcn-holiday` D1 database, and the tables are created on the first visit.
2. **Review password.** `bcn-holiday` → Settings → Variables and secrets → add a **Secret** called `REVIEW_PASSWORD`: a long passphrase (at least 12 characters) that only you know. This is what you type on `/review`.
3. **Address.** `bcn-holiday` → Settings → Domains & routes → Add → Custom domain → `holiday.blackcatalystnetwork.ca`. This needs the domain's DNS on Cloudflare (main README, Hosting step 4). Until then the page works at the `bcn-holiday.<your-account>.workers.dev` address shown on the Worker's overview.

## Local testing
```
cd holiday
printf 'REVIEW_PASSWORD=test-password-123\n' > .dev.vars
npx wrangler dev
```

## Tests

`node --test holiday/tests/*.test.mjs` from the repo root (Node 22.23.4+; runs on every PR). It runs the real Worker against a SQLite stand-in for D1: privacy of contact details, the review password, gift claims (the last spot goes to one person, and a spot is never used up without its claim), daily limits, the closing date on every form and the Jan 31 deletion.
