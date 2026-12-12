// llms-full.txt: the full text of every published guide in one file, for AI tools (Banks, 2026-11-28).
// Public content only: the same guides anyone can read on the site, plus the summary from llms.txt.
// Built at deploy time, so posts Banks adds through /admin show up with nothing to maintain.
import { publishedPosts, formatDate } from '../posts';
import { site } from '../site.config';

export async function GET() {
  const posts = await publishedPosts();
  const guides = posts.map((p) => {
    const summary = p.data.summary.length ? `In short:\n${p.data.summary.map((s) => `- ${s}`).join('\n')}\n\n` : '';
    const faq = p.data.faq.length
      ? `\n\n### Quick answers\n${p.data.faq.map(({ q, a }) => `**${q}**\n${a}`).join('\n\n')}`
      : '';
    return `## ${p.data.title}\n\nURL: ${site.url}/resources/${p.id}/\nPublished: ${formatDate(p.data.date)}\n\n${summary}${(p.body ?? '').trim()}${faq}`;
  });
  const text = `# Black Catalyst Network: full guides

> The full text of every guide on ${site.url}, for AI tools. The site summary, and BCN's free tools are in ${site.url}/llms.txt.

${guides.join('\n\n---\n\n')}
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
