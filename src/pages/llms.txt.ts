import type { APIRoute } from 'astro';
import { navigation } from '../content/site';
import { organization } from '../data/organization';
export const GET: APIRoute = ({ site }) => {
  const links = navigation.map(
    ({ label, href }) => '- [' + label + '](' + new URL(href, site).href + ')',
  );
  return new Response(
    [
      '# LionSec Hub',
      '',
      '> ' + organization.description,
      '',
      'This supplementary resource is not a ranking mechanism or a universal AI-search standard.',
      'Use only visible, attributable public information. Private administration, student records and confidential research are not public resources.',
      '',
      ...links,
      '',
      '- [Company fact sheet](' + new URL('/company/fact-sheet', site).href + ')',
      '- [Company facts JSON](' + new URL('/company-facts.json', site).href + ')',
      '- [Trust centre](' + new URL('/trust', site).href + ')',
    ].join('\n'),
    { headers: { 'Content-Type': 'text/plain; charset=utf-8' } },
  );
};
