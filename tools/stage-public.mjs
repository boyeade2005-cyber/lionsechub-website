import {
  copyFileSync,
  existsSync,
  lstatSync,
  mkdirSync,
  readdirSync,
  realpathSync,
} from 'node:fs';
import { dirname, resolve, sep } from 'node:path';

const approved = new Set([
  'BingSiteAuth.xml',
  'googlee69dc095c295b312.html',
  'assets/logo.png',
  'assets/scott-altiparmak.jpg',
  'assets/intro.mp4',
  'assets/intro-captions.vtt',
  'assets/video-poster.jpg',
  'assets/og.png',
]);
const staging = '.v2-public';
function verify(directory, prefix = '') {
  if (!existsSync(directory)) return;
  if (lstatSync(directory).isSymbolicLink())
    throw Error('Unexpected symlink in public staging');
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = prefix + entry.name;
    if (entry.isDirectory() && path === 'assets')
      verify(resolve(directory, entry.name), path + '/');
    else if (!entry.isFile() || !approved.has(path))
      throw Error(
        'Unexpected file in public staging; review the staging directory',
      );
  }
}
verify(staging);
const legacy = realpathSync('public');
for (const file of approved) {
  const from = realpathSync(resolve(legacy, file));
  if (!from.startsWith(legacy + sep))
    throw Error('Unexpected legacy asset path');
  const to = resolve(staging, file);
  mkdirSync(dirname(to), { recursive: true });
  copyFileSync(from, to);
}
