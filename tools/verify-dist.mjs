import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { extname, join } from 'node:path';
import assert from 'node:assert/strict';
const manifests = JSON.parse(readFileSync('docs/route-migration.json', 'utf8'));
const routes = [
  ...manifests.routes.map(({ route }) => route),
  ...manifests.strategic,
  ...manifests.phase3,
  ...manifests.globalExperience,
];
for (const path of routes) {
  const base = join('dist', path.slice(1));
  assert(
    existsSync(join(base, 'index.html')) || existsSync(base + '.html'),
    'Missing built route ' + path,
  );
}
for (const file of manifests.verification)
  assert(existsSync(join('dist', file.slice(1))), 'Missing verification file');
for (const file of readdirSync('dist', { recursive: true })) {
  assert(extname(file).toLowerCase() !== '.pdf', 'Unexpected PDF in V2 output');
  if (extname(file) === '.html') {
    const html = readFileSync(join('dist', file), 'utf8');
    assert(
      !html.includes('/assets/docs/'),
      'Legacy document URL leaked into HTML',
    );
    for (const [tag, attributes] of html.matchAll(/<script\b([^>]*)>/gi)) {
      assert(
        /\bsrc=/.test(attributes) ||
          /type="application\/ld\+json"/.test(attributes),
        'Inline executable script conflicts with CSP: ' + tag,
      );
    }
  }
}
console.log(
  'Verified ' +
    routes.length +
    ' content routes, verification files and PDF exclusion.',
);
