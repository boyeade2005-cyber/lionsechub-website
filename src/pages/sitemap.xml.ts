import type { APIRoute } from 'astro';
import { phase3Routes } from '../data/phase3-routes';
import { pages } from '../content/site';
export const GET: APIRoute = ({ site }) => {
  const paths = [
    '/',
    '/academy',
    '/academy/payment-plans',
    '/academy/january-2027',
    '/company/fact-sheet',
    '/press',
    '/news',
    ...phase3Routes,
    ...pages.map(({ path }) => path),
  ];
  const urls = paths
    .map((path) => '<url><loc>' + new URL(path, site).href + '</loc></url>')
    .join('');
  return new Response(
    '<?xml version="1.0" encoding="UTF-8"?><urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">' +
      urls +
      '</urlset>',
    { headers: { 'Content-Type': 'application/xml' } },
  );
};
