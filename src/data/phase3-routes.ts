import { programmes } from './academy.js';
export const phase3Routes = [
  '/settings',
  '/academy/tuition',
  '/academy/corporate-training',
  ...programmes.map(({ id }) => '/academy/programmes/' + id),
];
