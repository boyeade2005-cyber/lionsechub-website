import assert from 'node:assert/strict';
import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

const current = JSON.parse(readFileSync('src/data/programmes.json', 'utf8'));
const baseline = JSON.parse(
  readFileSync('tests/fixtures/approved-programmes.json', 'utf8'),
);
assert.equal(current.length, 53, 'The canonical catalogue must contain 53 programmes');
assert.equal(new Set(current.map(({ id }) => id)).size, 53, 'Programme IDs must be unique');
const byId = new Map(current.map((programme) => [programme.id, programme]));
for (const expected of baseline) {
  const actual = byId.get(expected.id);
  assert(actual, `Missing commercial programme: ${expected.id}`);
  const required =
    expected.id === 'python-for-cybersecurity-automation'
      ? { ...expected, baseMinor: 40000000, status: 'available', weeks: 8 }
      : expected;
  for (const field of ['title', 'description', 'category', 'weeks', 'baseMinor', 'status']) {
    assert.equal(actual[field], required[field], `${expected.id} ${field} drifted`);
  }
}
const python = byId.get('python-for-cybersecurity-automation');
assert.equal(python.baseMinor, 40000000, 'Python tuition must be NGN 400,000 in minor units');
assert.equal(python.status, 'available', 'Python must accept applications');
assert.equal(python.weeks, 8, 'Python duration must remain eight weeks');

const htmlFiles = [];
function walk(directory) {
  if (!existsSync(directory)) return;
  for (const entry of readdirSync(directory, { withFileTypes: true })) {
    const path = join(directory, entry.name);
    if (entry.isDirectory()) walk(path);
    else if (entry.name.endsWith('.html')) htmlFiles.push(path);
  }
}
walk('dist');
assert(htmlFiles.length > 0, 'Commercial preservation checks require a built dist directory');
const html = htmlFiles.map((file) => readFileSync(file, 'utf8')).join('\n');
assert(html.includes('controlslist="nodownload noplaybackrate"'), 'Video download affordance was restored');
assert(html.includes('Scott Altiparmak'), 'Approved Scott faculty profile is missing from public output');
assert(html.includes('Information Security &amp; Digital Engagement Lead') || html.includes('Information Security & Digital Engagement Lead'), 'Approved Scott title is missing from public output');
assert(html.includes('We Don&#39;t Just Teach Technology') || html.includes("We Don't Just Teach Technology"), 'Academy positioning is missing');
assert(html.includes('Adeboye Alade'), 'Founder identity is missing from the public content set');
console.log(`Verified ${current.length} programme records, approved Scott faculty publication, founder content and protected video controls across ${htmlFiles.length} HTML files.`);
