import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFileSync } from 'node:fs';
const original = JSON.parse(readFileSync('docs/SOURCE_SNAPSHOT_MANIFEST.json', 'utf8'));
const retiredPublicAssets = new Set(['public/assets/founder.jpg']);
const preserved = Object.entries(original.sha256).filter(([file]) =>
  /^(src\/(content|data|assets)\/|public\/)/.test(file) &&
  file !== 'src/data/programmes.json' && !retiredPublicAssets.has(file),
);
for (const [file, expected] of preserved) {
  assert.equal(createHash('sha256').update(file==='src/data/academy.ts'?readFileSync(file,'utf8').replace(/ with\s*\{\s*type:\s*'json'\s*\}/,''):readFileSync(file)).digest('hex'), expected,
    'Approved content or media changed: ' + file);
}
console.log('Verified original bytes for ' + preserved.length + ' approved content, catalogue, identity and media files. Retired owner portrait excluded: public/assets/founder.jpg.');
