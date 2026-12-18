import type { APIRoute } from 'astro';
import { organization, publicFacts } from '../data/organization';

export const GET: APIRoute = () =>
  new Response(
    JSON.stringify(
      {
        name: organization.name,
        url: organization.url,
        description: organization.description,
        legalDescription: organization.legalDescription,
        founder: organization.founder,
        areasOfActivity: organization.areas,
        facts: Object.fromEntries(publicFacts),
        statusNote:
          'This resource contains approved public facts only. It is not a directory of clients, employees, certifications or regulated services.',
      },
      null,
      2,
    ),
    { headers: { 'Content-Type': 'application/json; charset=utf-8' } },
  );
