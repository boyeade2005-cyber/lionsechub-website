import { navigation as original } from '../content/site.js';
const link = (path: string, title: string) => ({
  path,
  title,
  intro: '',
  group: 'Explore',
});
export const navigation = original.map((group) => ({
  ...group,
  links: [
    ...group.links,
    ...(group.label === 'Company'
      ? [
          link('/leadership', 'Leadership'),
          link('/global', 'Global delivery'),
          link('/investors', 'Investor relations'),
          link('/partnerships', 'Strategic partnerships'),
        ]
      : group.label === 'Academy'
        ? [
            link('/academy/start-here', 'Start Here'),
            link('/academy/career-foundry', 'Career Foundry'),
            link('/faculty', 'Faculty'),
            link('/academy/community', 'Learning community'),
          ]
        : group.label === 'Technologies'
          ? [link('/technologies/ecosystem', 'Technology ecosystem')]
          : group.label === 'Ventures'
            ? [
                link(
                  '/initiatives/gulf-technology',
                  'LionSec Gulf Technology Initiative',
                ),
              ]
            : []),
  ],
}));
