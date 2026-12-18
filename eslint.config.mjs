import astro from 'eslint-plugin-astro';
import ts from 'typescript-eslint';
export default [
  {
    ignores: [
      'public/**',
      '.v2-public/**',
      '.astro/**',
      'dist/**',
      '.npm-cache/**',
    ],
  },
  ...ts.configs.recommended,
  ...astro.configs.recommended,
];
