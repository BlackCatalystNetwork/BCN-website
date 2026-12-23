---
name: verify
description: Click through the website the way a visitor does: every page on desktop and phone, every link, the phone menu and the guide filters. Use after any change to the site (on the built copy, before merging), after a merge goes live, or when Banks says "verify", "check the site works" or "/verify". The career app has its own verify skill in the BCN repo.
---

# Verify the website

`npm test` checks the rules in the built files. This checks the pages in a real browser. It is
read-only (the site has no forms that post anywhere), so the same script runs on the local build
and on live. It takes about a minute.

## 1. Built copy (every change, before merging)

```bash
npm test                                         # builds dist/ and runs the rule tests
node .claude/skills/verify/scripts/walk_site.mjs
```

The script serves `dist/` itself with the `/*` headers from `public/_headers` (the same
Content-Security-Policy Cloudflare sends), so a new inline style or outside script shows up as a
console error here instead of on live. Outside requests (YouTube thumbnails, Cloudflare's visit
counter) are blocked here and on live, and only their own failed loads are ignored. Don't answer
the visit counter with an empty file: Cloudflare puts an integrity hash on it, so an empty one shows
as a console error on every page (2026-12-23).

What it checks, one PASS / FAIL line each:
- every page in the sitemap, on desktop and on a phone: loads, one h1, no console or CSP errors,
  no broken images, no sideways scroll on the phone, footer has BEBC #B8001 and the tap-to-call phone
- every link on those pages that stays on this site (a `_redirects` entry counts, e.g. `/employers/`)
- the phone menu opens and Escape closes it
- on For job seekers, a topic filter narrows the guides and a search with no hits says so
- an unknown page gives 404

Pages come from the sitemap, so a new guide is covered with no change to the script. Screenshots
go to `/tmp/verify-site/`.

## 2. Look, then break the part you changed

Open the pages your change touched with Playwright and look at the screenshots (wait 1.5 s after
load for the fade-in). On a phone and at 1280 wide: long guide titles, the Resources drop-down,
keyboard only (Tab through the menu and filters), reduced motion, dark mode from Display. Check
the "Anything people will see" rule in CLAUDE.md: fix the worst thing, at most two rounds.

## 3. Live (after the merge is published)

Banks publishes; never deploy. Once she has:

```bash
node .claude/skills/verify/scripts/walk_site.mjs --base https://blackcatalystnetwork.ca
```

On live it also checks the security headers, follows redirects, and blocks Cloudflare's visit
counter and YouTube thumbnails, so the check never shows up in Banks's visitor stats.

**From a cloud session blackcatalystnetwork.ca is blocked** (connect_rejected). Ask Banks to allow
the host in the cloud environment's network settings, run it on her Mac through Remote Control, or
fall back to a Firecrawl scrape of each sitemap page (status and text only) and say the browser
walk didn't run.

## 4. Report

Lead with the count, then each FAIL in plain words with its screenshot, then anything that looked
wrong in the screenshots. A FAIL caused by an intended change means the script is out of date:
fix it in the same PR. Don't re-run a walk that passed unless files changed since.
