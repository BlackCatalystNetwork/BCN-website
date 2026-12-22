// Past webinar flyers on /webinars/, newest first (Banks, 2026-10-26: all sessions can be shown).
// Source: Banks's Drive folder "Webinars Jpegs". Add a new flyer to public/images/webinars/ (640x800 JPEG)
// and a line here. Recordings are on YouTube, not here.
export interface Webinar {
  title: string;
  date?: string; // as printed on the flyer; leave out when the flyer has none
  speakers: string; // for the image's alt text
  image: string;
}

export const webinars: Webinar[] = [
  { title: 'Resume building workshop', date: 'September 26, 2026', speakers: 'Favour Omenai and Banks Falade', image: '2026-09-resume-building.jpg' },
  { title: 'Land your first Canadian interview', date: 'August 29, 2026', speakers: 'Ola Ayilara and Banks Falade', image: '2026-08-first-canadian-interview.jpg' },
  { title: 'AML and compliance', date: 'August 1, 2026', speakers: 'Uche Ughonu and Michael Oladekojo, moderated by Banks Falade', image: '2026-08-aml-compliance.jpg' },
  { title: 'UI/UX portfolio review', speakers: 'Ola Ayilara and Banks Falade', image: '2026-07-ui-ux-portfolio-review.jpg' },
  { title: 'Career positioning and resume building', date: 'July 11, 2026', speakers: 'Tim Akinbinu and Banks Falade', image: '2026-07-career-positioning.jpg' },
  { title: 'Same career, new country: a Canadian resume that works', date: 'July 5, 2026', speakers: 'Babafemi Okegbenro and Banks Falade', image: '2026-07-career-workshop.jpg' },
  { title: 'Get headhunted on LinkedIn', date: 'June 27, 2026', speakers: 'Ahmed Oyeleke and Banks Falade', image: '2026-06-linkedin.jpg' },
  { title: 'Resume workshop', date: 'June 20, 2026', speakers: 'Favour Omenai and Banks Falade', image: '2026-06-resume-workshop.jpg' },
  { title: 'Property management workshop', date: 'May 20, 2026', speakers: 'Emmanuel Olowo and Banks Falade', image: '2026-05-property-management.jpg' },
];

// Upcoming webinars on /webinars/, soonest first (Banks, 2026-12-22: a calendar with every speaker).
// Source: the "Black Catalyst Network" webinar invites in Banks's Google Calendar. Times are Alberta time
// (`start`/`end` carry the UTC offset: Alberta stays on UTC-6 all year since its 2026 time change; tzdata 2026e).
// A session drops off the list by itself once it ends (at build time, and in the browser by upcoming.js).
// `flyer`: the speaker graphic in public/images/webinars/ (640x800 JPEG, same as the past flyers); until
// Banks sends it the card shows the date instead. Never publish the meeting link: people ask for it by email.
// Speakers who present off camera get no photo and are named the way Banks names them on the invite.
export const eventTopics = ['Job search', 'Career pathways', 'Technology and AI'] as const;
export type EventTopic = typeof eventTopics[number];

export interface UpcomingWebinar {
  topic: EventTopic;
  slug: string; // also the .ics file name
  title: string;
  start: string; // ISO 8601 with offset, Alberta time
  end: string;
  speaker: string;
  role?: string;
  about: string; // one sentence, from the invite
  flyer?: string;
}

export const upcomingWebinars: UpcomingWebinar[] = [
  { slug: '2027-01-interview-prep', topic: 'Job search', title: 'Interview prep and storytelling', start: '2027-01-16T10:00:00-06:00', end: '2027-01-16T11:00:00-06:00', speaker: 'Favour Omenai', role: 'Talent acquisition consultant', about: 'Tips and tricks for telling your story in a Canadian interview.', flyer: '2027-01-interview-prep.jpg' },
  { slug: '2027-01-newcomer-to-promoted', topic: 'Job search', title: 'From newcomer to promoted', start: '2027-01-30T10:00:00-06:00', end: '2027-01-30T11:00:00-06:00', speaker: 'Princewill Akuma', about: 'Winning your first role abroad and building a LinkedIn presence that gets you seen.', flyer: '2027-01-newcomer-to-promoted.jpg' },
  { slug: '2027-02-property-management', topic: 'Career pathways', title: 'Careers in property management', start: '2027-02-06T10:00:00-06:00', end: '2027-02-06T11:30:00-06:00', speaker: 'Frances', role: 'Senior property manager', about: 'What property management work looks like and how people in our community get into it.', flyer: '2027-02-property-management.jpg' },
  { slug: '2027-02-engineering-licensing', topic: 'Career pathways', title: "A Black immigrant's journey to professional engineering licensing in Canada", start: '2027-02-20T10:00:00-06:00', end: '2027-02-20T11:00:00-06:00', speaker: 'Tomisin Michael', about: 'One engineer’s route to a professional licence in Canada.', flyer: '2027-02-engineering-licensing.jpg' },
  { slug: '2027-03-compensation-negotiation', topic: 'Job search', title: 'Compensation negotiation', start: '2027-03-20T10:00:00-06:00', end: '2027-03-20T11:00:00-06:00', speaker: 'Favour Omenai', role: 'Talent acquisition consultant', about: 'How to talk about pay when you get an offer.', flyer: '2027-03-compensation-negotiation.jpg' },
  { slug: '2027-04-it-cybersecurity-mock-interviews', topic: 'Technology and AI', title: 'Mock interviews for IT and cybersecurity roles', start: '2027-04-10T10:00:00-06:00', end: '2027-04-10T11:00:00-06:00', speaker: 'Toluwani Daramola', about: 'Practise answering interview questions for IT and cybersecurity jobs.' },
];

// Independently organised events: link to the organiser, never collect registrations for them.
export interface ExternalEvent {
  title: string;
  topic: EventTopic;
  organiser: string;
  start: string;
  end: string;
  timeLabel: string;
  about: string;
  url: string;
}

export const externalEvents: ExternalEvent[] = [
  {
    title: 'The State of AI Governance 2027',
    topic: 'Technology and AI',
    organiser: 'Adaptive Security',
    start: '2027-01-19T19:00:00Z',
    end: '2027-01-19T19:45:00Z',
    timeLabel: 'Tuesday, January 19, 2027 · 2 p.m. Eastern · 45 minutes',
    about: 'How organisations can identify unmanaged AI use, protect sensitive data and set AI policies. Includes a vendor product demonstration.',
    url: 'https://www.adaptivesecurity.com/webinar/state-of-ai-governance-2027',
  },
];

export const upcomingExternalEvents = (now = new Date()) =>
  externalEvents.filter((w) => new Date(w.end) > now).sort((a, b) => a.start.localeCompare(b.start));

const TZ = 'America/Edmonton';
const fmt = (opts: Intl.DateTimeFormatOptions, tz = TZ) => new Intl.DateTimeFormat('en-CA', { timeZone: tz, ...opts });

/** Sessions that haven't ended yet, soonest first. */
export const upcoming = (now = new Date()) =>
  upcomingWebinars.filter((w) => new Date(w.end) > now).sort((a, b) => a.start.localeCompare(b.start));

/** "Saturday, January 16", "Jan", "16" and "10 to 11 a.m. Alberta time (11 a.m. to noon Eastern)" for the cards. */
export function when(w: UpcomingWebinar) {
  const s = new Date(w.start), e = new Date(w.end);
  const time = (d: Date, tz: string) => {
    const t = fmt({ hour: 'numeric', minute: '2-digit', hour12: true }, tz).formatToParts(d);
    const h = t.find((p) => p.type === 'hour')!.value, m = t.find((p) => p.type === 'minute')!.value;
    const ap = t.find((p) => p.type === 'dayPeriod')!.value.toLowerCase().startsWith('p') ? 'p.m.' : 'a.m.';
    return { clock: m === '00' ? h : `${h}:${m}`, ap };
  };
  const range = (tz: string) => {
    const a = time(s, tz), b = time(e, tz);
    return `${a.clock}${a.ap === b.ap ? '' : ` ${a.ap}`} to ${b.clock} ${b.ap}`;
  };
  return {
    day: fmt({ weekday: 'long', month: 'long', day: 'numeric', year: 'numeric' }).format(s),
    month: fmt({ month: 'short' }).format(s).replace('.', ''),
    date: fmt({ day: 'numeric' }).format(s),
    time: `${range(TZ)} Alberta time (${range('America/Toronto')} Eastern)`,
  };
}

/** One calendar file per session, so people can add it to Google, Outlook or Apple Calendar. */
export function ics(w: UpcomingWebinar, siteUrl: string) {
  const stamp = (iso: string) => new Date(iso).toISOString().replace(/[-:]/g, '').replace(/\.\d{3}/, '');
  const esc = (t: string) => t.replace(/\\/g, '\\\\').replace(/([,;])/g, '\\$1').replace(/\n/g, '\\n');
  const url = `${siteUrl}/webinars/`;
  return [
    'BEGIN:VCALENDAR', 'VERSION:2.0', 'PRODID:-//Black Catalyst Network//Webinars//EN', 'CALSCALE:GREGORIAN', 'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${w.slug}@blackcatalystnetwork.ca`,
    `DTSTAMP:${stamp(w.start)}`,
    `DTSTART:${stamp(w.start)}`,
    `DTEND:${stamp(w.end)}`,
    `SUMMARY:${esc(`${w.title} (Black Catalyst Network webinar)`)}`,
    `DESCRIPTION:${esc(`Free online webinar with ${w.speaker}${w.role ? `, ${w.role.toLowerCase()}` : ''}. ${w.about} Email info@blackcatalystnetwork.ca for the link. ${url}`)}`,
    'LOCATION:Online',
    `URL:${url}`,
    'END:VEVENT', 'END:VCALENDAR', '',
  ].join('\r\n');
}
