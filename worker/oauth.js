// GitHub sign-in for the blog editor (/admin), step 1 of 2: send the editor to GitHub.
// Needs GITHUB_CLIENT_ID and GITHUB_CLIENT_SECRET (a GitHub OAuth app whose callback is <site>/api/callback)
// in the Worker's Settings → Variables and secrets.
export async function auth(request, env) {
  if (!env.GITHUB_CLIENT_ID) return new Response('Blog editor sign-in is not set up yet (GITHUB_CLIENT_ID).', { status: 500 });
  const origin = new URL(request.url).origin;
  const state = crypto.randomUUID();
  const github = new URL('https://github.com/login/oauth/authorize');
  github.searchParams.set('client_id', env.GITHUB_CLIENT_ID);
  github.searchParams.set('redirect_uri', `${origin}/api/callback`);
  // 'public_repo' (2026-12-12): this repo is public, so the editor only needs write access to public repos. If the
  // repo is ever made private again, change it back to 'repo' or sign-in will fail to save posts.
  github.searchParams.set('scope', 'public_repo');
  github.searchParams.set('state', state);
  return new Response(null, {
    status: 302,
    headers: {
      Location: github.toString(),
      'Set-Cookie': `decap_oauth_state=${state}; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=600`,
    },
  });
}

// GitHub sign-in for the blog editor (/admin), step 2 of 2: swap GitHub's code for a token and hand it
// to the editor window. The token only ever goes to this same site (postMessage to its own origin).
export async function callback(request, env) {
  const url = new URL(request.url);
  const code = url.searchParams.get('code');
  const state = url.searchParams.get('state');
  const expected = (request.headers.get('Cookie') || '').match(/decap_oauth_state=([^;]+)/)?.[1];
  if (!code || !state || state !== expected) return reply('error', { message: 'Sign-in expired. Close this window and try again.' });

  const res = await fetch('https://github.com/login/oauth/access_token', {
    method: 'POST',
    headers: { Accept: 'application/json', 'Content-Type': 'application/json', 'User-Agent': 'bcn-website' },
    body: JSON.stringify({
      client_id: env.GITHUB_CLIENT_ID,
      client_secret: env.GITHUB_CLIENT_SECRET,
      code,
      redirect_uri: `${url.origin}/api/callback`,
    }),
  });
  const data = await res.json().catch(() => ({}));
  if (!data.access_token) return reply('error', { message: data.error_description || 'GitHub sign-in failed.' });
  return reply('success', { token: data.access_token, provider: 'github' });
}

// Decap CMS's popup handshake: say "authorizing", wait for the editor to answer, then send the result.
function reply(status, content) {
  const message = JSON.stringify(`authorization:github:${status}:${JSON.stringify(content)}`).replace(/</g, '\\u003c');
  const html = `<!doctype html><meta charset="utf-8"><title>Signing in…</title><script>
    (function () {
      var message = ${message};
      window.addEventListener('message', function (e) {
        if (e.origin !== window.location.origin) return;
        window.opener.postMessage(message, e.origin);
      }, { once: true });
      window.opener.postMessage('authorizing:github', window.location.origin);
    })();
  </script>`;
  return new Response(html, {
    headers: {
      'Content-Type': 'text/html; charset=utf-8',
      'Cache-Control': 'no-store',
      // This page skips public/_headers (the Worker answers it), so it carries its own: only its own
      // short script runs, no other site can frame it, and the token never leaks in a Referer
      'Content-Security-Policy': "default-src 'none'; script-src 'unsafe-inline'; base-uri 'none'; frame-ancestors 'none'",
      'X-Frame-Options': 'DENY',
      'X-Content-Type-Options': 'nosniff',
      'Referrer-Policy': 'no-referrer',
      'Set-Cookie': 'decap_oauth_state=; Path=/api; HttpOnly; Secure; SameSite=Lax; Max-Age=0',
    },
  });
}
