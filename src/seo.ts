// Structured data for search engines and AI answer tools (SEO/AEO, 2026-10-24).
import { site, survey, talentFields } from './site.config';

// JSON for a <script type="application/ld+json"> block; < and > are escaped so text can't close the tag.
export const ldJson = (data: unknown) =>
  JSON.stringify(data).replace(/</g, '\\u003c').replace(/>/g, '\\u003e');

// Organization (SEO audit, Banks 2026-12-05): legal name, founder, city and country make BCN easy to tell
// apart from unrelated organisations with a similar name. City only, never a street address.
export const organizationSchema = () => ({
  '@context': 'https://schema.org',
  '@type': 'Organization',
  '@id': `${site.url}/#organization`,
  name: site.name,
  legalName: 'Black Catalyst Network Inc.',
  alternateName: ['BCN', 'BCN Talent'],
  url: `${site.url}/`,
  logo: `${site.url}/images/logo.png`,
  email: site.email,
  telephone: `+1-${site.phone}`,
  founder: {
    '@type': 'Person',
    name: 'Adebanke "Banks" Falade',
    url: `${site.url}/our-story/`,
  },
  address: {
    '@type': 'PostalAddress',
    addressLocality: 'Calgary',
    addressRegion: 'AB',
    addressCountry: 'CA',
  },
  // Job seekers first while For employers is hidden (Banks, 2026-12-05); same text as the career app's core/faq.py.
  description: site.description,
  areaServed: { '@type': 'Country', name: 'Canada' },
  // Only profiles Banks confirmed (site.config.ts)
  sameAs: Object.values(site.social).filter(Boolean),
});

// Employer FAQ on /employers/: the visible questions and the FAQPage schema both come from this list.
// Wording follows the locked BCN Talent terms; nothing here mixes in the community-referral promise.
export const employerFaq: [string, string][] = [
  ['What is BCN Talent?',
    'BCN Talent is the recruitment service of Black Catalyst Network. We find, screen and shortlist experienced professionals for hard-to-fill roles.'],
  ['Why choose BCN Talent?',
    `Our candidates come from a community of 3,000+ Black professionals, and ${survey.threePlusYears} of the newer members we surveyed in 2026 have 3 or more years of experience. An in-house HR professional screens every candidate, there's nothing upfront and you only pay if you hire, and placed candidates come with a 90-day replacement guarantee.`],
  ['What roles do you fill?',
    `${talentFields} Tell us the role you're struggling to fill.`],
  ['How are candidates screened?',
    'An in-house HR professional screens every candidate before you see them.'],
  ['How does pricing work?',
    "Nothing upfront, and you only pay if you hire. Pricing depends on the role; Banks will walk you through it on a call. Candidates never pay."],
  ['Is there a guarantee?',
    'Placed candidates come with a 90-day replacement guarantee.'],
  ['Where are your candidates?',
    `Across Canada, mostly in major cities such as Toronto and Calgary. Of the newer members we surveyed in 2026, ${survey.ontario} live in Ontario and ${survey.alberta} in Alberta.`],
  ['Is BCN a certified Black business?',
    `Yes. BCN is certified by the Black Entrepreneurs and Businesses of Canada Society, certificate #${site.bebc}.`],
];

// For job seekers (old WordPress FAQ, Banks 2026-10-24), adjusted to the locked rules: the career app does show
// jobs now, and community referrals stay "no vouching, no guarantees". Never mix in BCN Talent's guarantee.
export const jobSeekerFaq: [string, string][] = [
  ['How is BCN different from a job board?',
    'A job board lists openings. We prepare you for how the Canadian market actually reads a candidate — resume norms, interview expectations, terminology — and connect you to a community of people already working inside Canadian companies.'],
  ['Do you guarantee a job or a referral?',
    'No. Community referrals, no vouching, no guarantees. We help you get job-ready and open the door to people already working in Canada. Referrals depend on fit, and we never promise outcomes we don’t control.'],
  ['Which free tool should I use first?',
    'If you already have a resume, run it through the free resume check to see what Canadian employers expect you to leave out. If you’re not sure which roles fit you, start with the career app. If your old job title reads differently here, look it up in Job titles in Canada.'],
];

export const faqSchema = (faq: [string, string][]) => ({
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  mainEntity: faq.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
});
