// llms.txt: a plain summary of the site for AI tools (same public rules as every page).
// Job seekers first (Banks, 2026-12-05: For employers is hidden), so BCN Talent terms stay out until that page returns.
// Built at deploy time so every published guide is listed, including posts Banks adds through /admin.
import { publishedPosts } from '../posts';
import { site } from '../site.config';

export async function GET() {
  const posts = await publishedPosts();
  const guides = posts.map((p) => `- [${p.data.title}](${site.url}/resources/${p.id}/): ${p.data.description}`).join('\n');
  const text = `# Black Catalyst Network

> ${site.description} BCN is a certified Black business (BEBC #B8001).

Mission: ${site.mission}
Goal: ${site.goal}

## Quick facts
- Who it's for: Black professionals and skilled newcomers in Canada, in all professional fields (not only tech).
- Where: across Canada. BCN is incorporated in Calgary, Alberta.
- Job seekers never pay. The career app, resume check, job title lookup, resume template, job tracker, webinars and guides are free.
- Community referrals: no vouching, no guarantees.
- BCN does not give immigration or work permit advice.
- Employers who want to hire through BCN can get in touch through the Contact page.
- Certified Black business: BEBC #${site.bebc} (Black Entrepreneurs and Businesses of Canada Society).
- Full text of every guide: ${site.url}/llms-full.txt

## For job seekers
- [Free resume check](https://careers.blackcatalystnetwork.ca/careers/resume-check/): plain-language feedback on common Canadian resume problems, no account needed
- [What's my job called in Canada?](https://careers.blackcatalystnetwork.ca/careers/job-titles/): the Canadian names for job titles from other countries
- [Skills employers ask for, by role](https://careers.blackcatalystnetwork.ca/careers/skills/): the skills, tools and certificates Canadian employers ask for in each role
- [Work while you qualify](https://careers.blackcatalystnetwork.ca/careers/work-while-you-qualify/): roles licensed professionals can start in Canada without a licence while they get one
- [BCN career app](https://careers.blackcatalystnetwork.ca): matches your experience to Canadian roles and shows your skill gaps
- [Free ATS resume template](https://careers.blackcatalystnetwork.ca/careers/resume-template/): a free resume template that applicant tracking systems can read
- [Job tracker (Excel)](https://blackcatalystnetwork.ca/downloads/BCN-job-tracker-template.xlsx): free spreadsheet to track applications, follow-ups and interviews
- [Webinars](https://blackcatalystnetwork.ca/webinars/): free live online sessions, past topics and recordings
- [For job seekers](https://blackcatalystnetwork.ca/resources/): all the free tools, videos and guides in one place

## Guides for job seekers
${guides}

## About
- [Our story](https://blackcatalystnetwork.ca/our-story/): from Nigerian Canadian Life on X Spaces (2022) to a community of 3,000+ Black professionals across Canada
- [Contact](https://blackcatalystnetwork.ca/contact/): info@blackcatalystnetwork.ca
`;
  return new Response(text, { headers: { 'Content-Type': 'text/plain; charset=utf-8' } });
}
