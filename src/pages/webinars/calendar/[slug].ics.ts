// "Add to calendar" files for upcoming webinars (src/webinars.ts). Built only for sessions that haven't ended.
import type { APIRoute, GetStaticPaths } from 'astro';
import { upcoming, ics, type UpcomingWebinar } from '../../../webinars';
import { site } from '../../../site.config';

export const getStaticPaths: GetStaticPaths = () => upcoming().map((w) => ({ params: { slug: w.slug }, props: { w } }));

export const GET: APIRoute = ({ props }) =>
  new Response(ics((props as { w: UpcomingWebinar }).w, site.url), {
    headers: { 'Content-Type': 'text/calendar; charset=utf-8' },
  });
