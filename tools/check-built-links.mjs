import { existsSync, readdirSync, readFileSync, statSync } from 'node:fs';
import { resolve, relative, sep } from 'node:path';
const root = resolve('dist');
const local = 'https://lionsechub.vercel.app';
const files = readdirSync(root, { recursive: true }).filter((file) =>
  file.endsWith('.html'),
);
const failures = new Set();
let checked = 0;
for (const file of files) {
  const html = readFileSync(resolve(root, file), 'utf8');
  const route =
    '/' + file.replaceAll(sep, '/').replace(/(?:^|\/)index\.html$/, '');
  for (const [, value] of html.matchAll(/\b(?:href|src)="([^"]+)"/g)) {
    const url = new URL(value.replaceAll('&amp;', '&'), local + route);
    if (url.origin !== local) continue;
    checked++;
    const path = resolve(root, '.' + decodeURIComponent(url.pathname));
    if (path !== root && relative(root, path).startsWith('..')) {
      failures.add(route + ' → invalid build path');
      continue;
    }
    const candidates = [resolve(path, 'index.html'), path + '.html', path];
    const target = candidates.find(
      (candidate) => existsSync(candidate) && statSync(candidate).isFile(),
    );
    if (!target) {
      failures.add(route + ' → ' + url.pathname);
      continue;
    }
    const id = decodeURIComponent(url.hash.slice(1));
    if (
      id &&
      target.endsWith('.html') &&
      !readFileSync(target, 'utf8').includes('id="' + id + '"')
    )
      failures.add(route + ' → ' + url.pathname + url.hash);
  }
}
for (const failure of failures) console.error(failure);
console.log(
  checked +
    ' local href/src references across ' +
    files.length +
    ' HTML files. ' +
    failures.size +
    ' unresolved destinations.',
);
process.exitCode = failures.size ? 1 : 0;
