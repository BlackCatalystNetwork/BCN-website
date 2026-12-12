# BCN website (candidate WordPress replacement)

A fast static site for blackcatalystnetwork.ca, built with Astro. WordPress stays live until Banks decides to switch.

Pages: Home · For employers · For job seekers (free tools, latest YouTube videos and the blog) · Resources menu (Webinars, Guides) · Our story · Contact. The header's "Career app" button goes to careers.blackcatalystnetwork.ca.

## Writing a blog post (no code)
1. Go to `blackcatalystnetwork.ca/admin` and log in with GitHub.
2. **For job seekers (guides) → New Post.** Fill in the title, a one-line summary, the date and the post. Add a cover image if you like.
3. **Save**, then set the status to **Ready** and click **Publish**. The site rebuilds itself in about a minute.

"Hide from the site" keeps a post as a draft.

You can also ask Claude Code: "write a Resources post about…", "fix the typo in…", "add a page for…".

## Links to fill in
`src/site.config.ts` holds the booking link (Google Calendar Appointment Schedule), and social links. An empty link hides its button or falls back to an email to info@.

## Run it
Needs Node 22.23.4 or newer (Node 24 works). Versions are pinned exactly (`.npmrc` has `save-exact`). To upgrade: `npm install astro@<version>`, run `npm test`, then merge.
```
npm install
npm run dev        # http://localhost:4321
npm test           # builds, then checks the locked rules
```
To try the editor locally, run `npx decap-server` next to `npm run dev` and open http://localhost:4321/admin/.

`npm test` fails the build if a page shows the admin phone, "5,000", Buy Social, Calendly, WhatsApp, co-founder wording, "Olamide", Western Financial, a licence number, sponsorship claims or a BCN Talent fee amount. It also fails if the 90-day guarantee shows up anywhere except the BCN Talent section, or if any internal link is broken. Add a rule to `tests/site.test.mjs` whenever CLAUDE.md gains one.

## Capability statement
`public/downloads/BCN-capability-statement.pdf` is linked from For employers. Its source is `capability-statement/index.html` (one Letter page). To update it, edit the HTML and ask Claude Code to regenerate the PDF (it renders the page with Playwright). `npm test` checks the source against the same rules as the site: no phone number, no street address, no DEI or equity claims, no unconfirmed figures.

## Hosting: Cloudflare (Banks, 2026-10-26; replaces Netlify)
The site runs as a Cloudflare Worker named `bcn-website` that serves the built static files (`wrangler.jsonc`). Pushing to `main` (including a blog post published from `/admin`) builds and publishes it. Free plan.
1. **Connected** (done 2026-10-26): Workers & Pages → `bcn-website`, linked to this repo; deploy command `npx wrangler deploy`, which runs `npm test` first (build plus checks), so a page that breaks a locked rule is never published. If a blog post from /admin doesn't appear, open the failed build's log in Cloudflare: the last lines say which rule it broke.
2. **Blog editor sign-in.** GitHub → Settings → Developer settings → OAuth Apps → New OAuth App. Homepage `https://blackcatalystnetwork.ca`; callback `https://bcn-website.<your-subdomain>.workers.dev/api/callback` (the address shown on the Worker's overview; change it to `https://blackcatalystnetwork.ca/api/callback` after the domain switch). Then in Cloudflare → `bcn-website` → Settings → Variables and secrets, add `GITHUB_CLIENT_ID` (text) and `GITHUB_CLIENT_SECRET` (secret). `worker/oauth.js` does the rest.
3. **Weekly rebuild for new YouTube videos.** Cloudflare → Manage account → Account API tokens → Create token → template "Edit Cloudflare Workers". In GitHub → this repo → Settings → Secrets and variables → Actions, add `CLOUDFLARE_API_TOKEN` (that token) and `CLOUDFLARE_ACCOUNT_ID` (the ID in the dashboard address). `.github/workflows/weekly-rebuild.yml` then republishes every Monday.
4. **Domain switch** (when Banks is happy with the preview): `bcn-website` → Domains → add `blackcatalystnetwork.ca` and `www`. Cloudflare must run the domain's DNS: add the domain to Cloudflare, check the imported records include Zoho mail (MX, SPF/DKIM TXT) and `careers.` (the career app server), then change the nameservers in Namecheap to the two Cloudflare gives you.
5. Old WordPress links redirect through `public/_redirects`. Recreate any other WordPress pages or posts worth keeping: export them via WordPress → Tools → Export and give the file to Claude Code.

WooCommerce goes away. The Employment Accelerator is off the site for now (Banks, 2026-10-24).
