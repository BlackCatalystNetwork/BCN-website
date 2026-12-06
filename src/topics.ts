// Topic clusters for the guides on For job seekers, in the order of the filter buttons (content plan, Banks 2026-12-05).
// Each guide picks one in /admin ("Topic"); public/admin/config.yml lists the same options.
// "Hiring in Canada" holds the one employer guide. It is off For job seekers (Banks, 2026-12-06: keep the hub for
// job seekers) and linked from For employers instead; the guide's own page stays live and in the sitemap.
export const TOPICS = [
  'Job search foundations',
  'Career pivots',
  'Regulated professions',
  'AI and future skills',
  'Hiring in Canada',
] as const;
export type Topic = (typeof TOPICS)[number];
// The clusters shown on For job seekers: every topic except the employer one
export const JOB_SEEKER_TOPICS = TOPICS.filter((t) => t !== 'Hiring in Canada');
