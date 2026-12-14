// Everything Banks may need to change without touching a page lives here.
// An empty link hides its button (or falls back to email), so nothing points nowhere.

export const site = {
  name: 'Black Catalyst Network',
  url: 'https://blackcatalystnetwork.ca',
  email: 'info@blackcatalystnetwork.ca',
  city: 'Calgary, Alberta',
  // Footer only, every page (Banks, 2026-11-11). Same number in the career app footer; change both together.
  phone: '403-889-4257',
  // Mission and goal, Banks's words (2026-10-25); replace the 2026-05-03 mission. The goal is a target, never a result.
  mission: 'Black Catalyst Network helps Black professionals and skilled newcomers land meaningful work in Canada faster, and helps employers hire them.',
  // How search engines and AI tools describe BCN (Organization schema, llms.txt). Job seekers first while For employers is
  // hidden (Banks, 2026-12-05). Same text as WEBSITE_ORG_DESCRIPTION in the career app's core/faq.py; change both together. No community
  // figure here: the app's homepage carries this text and keeps figures off (Banks, 2026-10-22).
  description: 'Black Catalyst Network helps Black professionals and skilled newcomers land meaningful work in Canada faster, with free career tools, guides and webinars. Job seekers never pay.',
  goal: '1 million Black professionals and skilled newcomers working in their chosen field by 2050.',
  // Land acknowledgement (Banks, 2026-10-26): short version, footer only. Same text in the career app; change both together.
  landAcknowledgement: [
    'We appreciate and acknowledge that we are gathered on the ancestral and traditional territory of the Blackfoot Nations who include: the Siksika, Piikani and Kainai First Nations; the Îethka Nakoda Wîcastabi First Nations comprised of: the Chiniki, Bearspaw, and Goodstoney First Nations; and the Tsuut’ina First Nation. Calgary is also homeland to the Métis – the Otipemisiwak – and includes the Nose Hill Métis District and the Elbow Métis District, within the Battle River Territory.',
    'We acknowledge and give gratitude to the many First Nations, Métis, and Inuit who have lived in and cared for these lands for generations and call Calgary home.',
  ],
  bebc: 'B8001',
  // Founder credit in every footer, links Banks's portfolio (Banks, 2026-12-13). Same link as the career app footer; change both together.
  founderPortfolio: 'https://banksfalade.ca',
  careerApp: 'https://careers.blackcatalystnetwork.ca',
  resumeTemplate: 'https://careers.blackcatalystnetwork.ca/careers/resume-template/',
  resumeCheck: 'https://careers.blackcatalystnetwork.ca/careers/resume-check/',
  jobTitles: 'https://careers.blackcatalystnetwork.ca/careers/job-titles/',
  skillsByRole: 'https://careers.blackcatalystnetwork.ca/careers/skills/',
  workWhileYouQualify: 'https://careers.blackcatalystnetwork.ca/careers/work-while-you-qualify/',
  // The career app's page for people planning to move (Banks, 2026-12-14)
  beforeYouArrive: 'https://careers.blackcatalystnetwork.ca/careers/before-you-arrive/',

  // TODO(Banks): paste these in when ready.
  bookingUrl: 'https://calendar.app.google/YTeGdb58SaM6V5qJ6', // Google Calendar Appointment Schedule (Banks, 2026-10-24)
  // Cloudflare Web Analytics token (Banks, 2026-10-26): private visit counts for Banks, no cookies. Empty = off.
  cloudflareAnalyticsToken: '7795e8022e0f4445afb1031385f33269',
  // Job Testimonial Google Form (Banks, 2026-10-25). Same link as STORY_FORM_URL in the career app.
  storyFormUrl: 'https://forms.gle/svaFpCjj4Ar6eRz27',
  // Google Business Profile, for reviews (Banks, 2026-10-25). Same link as GOOGLE_REVIEW_URL in the career app.
  googleReviewUrl: 'https://maps.app.goo.gl/wp2SWk2LcFS8ABYY7',
  // Stripe pay-what-you-want link for community support (Banks, 2026-11-29). Footer only; never "donate" (BCN is a business, no tax receipts). Same link as SUPPORT_URL in the career app.
  supportUrl: 'https://buy.stripe.com/cNifZhaFIbgA6Oea7VfIs0d',
  webinarPlaylistId: 'PLayFxT4eYvuU', // YouTube "Webinars" playlist (Banks, 2026-10-26); if YouTube can't read it, the page links to the channel
  social: {
    linkedin: 'https://www.linkedin.com/company/black-catalyst-network/', // Banks, 2026-10-24
    facebook: 'https://www.facebook.com/Blackcatalystnetwork', // Banks, 2026-10-24
    x: 'https://x.com/blackcatalystIn', // Banks, 2026-10-24
    instagram: 'https://www.instagram.com/blackcatalystnetwork', // Banks, 2026-10-24
    youtube: 'https://www.youtube.com/@BlackCatalystNetwork', // Banks, 2026-10-24 (channel UC8gldfwmjSV3zVTc_AdBaRA)
  },
};

// What BCN Talent fills, said broadly on purpose (Banks, 2026-10-24: a fixed role list boxes BCN in).
// The Alberta test-run roles in the BCN CLAUDE.md are the outreach focus, not a public limit.
// Roles that need a licence (engineering, healthcare, skilled trades) stay out.
export const talentFields =
  'Professional roles across finance and accounting, compliance, administration, project coordination, ' +
  'technology, customer success and marketing.';

// Intake survey: 565 newer members, 2026 (a sample, not the whole community). Banks cleared the
// percentages for public use on 2026-10-23. Always say "of the newer members we surveyed".
export const survey = {
  ontario: '52%',
  alberta: '26%',
  threePlusYears: '82%',
  ontarioOrAlberta: '78%',
};

// What newer members did before coming to Canada, grouped from the intake survey's free-text answer
// "What work were you doing before coming to Canada?" (565 answers; shares of all 565). Banks approved
// these for public use on 2026-11-13. Licensed roles (healthcare, engineering) are left out on purpose:
// BCN Talent doesn't fill them (Banks, 2026-11-13). Keep the list short; it sits on For employers.
export const surveyBackgrounds: [string, string][] = [
  ['Technology', '18%'],
  ['Banking, finance and accounting', '15%'],
  ['Project and operations management', '13%'],
  ['Marketing and sales', '8%'],
  ['Compliance, risk and legal', '7%'],
];

type NavLink = { href: string; label: string };
export const nav: (NavLink | { label: string; children: NavLink[] })[] = [
  // For employers is off the site until the business plan is final (Banks, 2026-12-05). To bring it back:
  // put this line back, rename src/pages/_employers.astro to employers.astro and drop /employers from public/_redirects.
  // { href: '/employers/', label: 'For employers' },
  { href: '/resources/', label: 'For job seekers' },
  // Resources (Banks, 2026-11-28): a drop-down holding Webinars and Guides; the footer lists them as plain links.
  { label: 'Resources', children: [
    { href: '/webinars/', label: 'Webinars' },
    { href: '/resources/#guides', label: 'Guides' },
  ] },
  { href: '/our-story/', label: 'Our story' },
  { href: '/contact/', label: 'Contact' },
];

// Every menu link as a flat list, for the footer.
export const navLinks: NavLink[] = nav.flatMap((l) => ('children' in l ? l.children : [l]));

export const mailto = (subject: string) =>
  `mailto:${site.email}?subject=${encodeURIComponent(subject)}`;
