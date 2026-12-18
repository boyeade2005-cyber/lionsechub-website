import type { APIRoute } from 'astro';
import { pages } from '../content/site';
export const GET: APIRoute = ({ site }) => {
  const links = pages.map(
    ({ title, path, intro, status }) =>
      '- [' +
      title +
      '](' +
      new URL(path, site).href +
      '): ' +
      (status ? status + '. ' : '') +
      intro,
  );
  return new Response(
    [
      '# LionSec Hub',
      '',
      '> Global cybersecurity and advanced technology.',
      '',
      ...links,
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
};
