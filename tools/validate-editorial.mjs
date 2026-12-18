import { readdir, readFile } from 'node:fs/promises';
import { join, relative } from 'node:path';

const root = join(process.cwd(), 'dist');
const failures = [];

async function htmlFiles(directory) {
  const entries = await readdir(directory, { withFileTypes: true });
  const files = [];
  for (const entry of entries) {
    const target = join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await htmlFiles(target)));
    else if (entry.isFile() && entry.name.endsWith('.html')) files.push(target);
  }
  return files;
}

const files = await htmlFiles(root);
const titleOwners = new Map();
const internalPhrases = [
  'No artificial enrolment claims',
  'pending founder approval',
  'founder authorization',
  'approval register',
  'A detailed syllabus is pending',
  'when email is configured',
  'Controlled intelligence boundary',
  'Faculty context',
  'A portfolio is an engineering argument',
  'This index is reserved',
  'undefined',
  'null',
];

for (const file of files) {
  const html = await readFile(file, 'utf8');
  const page = '/' + relative(root, file).replaceAll('\\', '/').replace(/index\.html$/, '');
  if (/^\/google[a-f0-9]+\.html$/.test(page)) continue;
  const title = html.match(/<title[^>]*>([\s\S]*?)<\/title>/i)?.[1]?.trim() ?? '';
  const description = html.match(/<meta[^>]+name=["']description["'][^>]+content=["']([^"']*)["']/i)?.[1]?.trim() ?? '';
  const headings = [...html.matchAll(/<h1\b[^>]*>([\s\S]*?)<\/h1>/gi)].map((match) => match[1].replace(/<[^>]+>/g, '').trim());
  if (!title) failures.push(`${page}: missing title`);
  if (!description) failures.push(`${page}: missing description`);
  if (headings.length !== 1) failures.push(`${page}: expected one primary heading, found ${headings.length}`);
  if (title) {
    const owner = titleOwners.get(title);
    if (owner) failures.push(`duplicate title "${title}" on ${owner} and ${page}`);
    else titleOwners.set(title, page);
  }
  const visible = html.replace(/<script[\s\S]*?<\/script>/gi, '').replace(/<style[\s\S]*?<\/style>/gi, '');
  for (const phrase of internalPhrases) {
    if (visible.toLowerCase().includes(phrase.toLowerCase())) failures.push(`${page}: editorial phrase "${phrase}"`);
  }
  if (/\$\{(?:campaign|programme|Astro)\./.test(visible)) failures.push(`${page}: unresolved template interpolation`);
  if (/early[- ]bird/i.test(visible) && /not active|disabled|pending founder/i.test(visible)) failures.push(`${page}: inactive promotion is public`);
}

const programmePages = files.filter((file) => file.includes('academy') && file.includes('programmes') && file.endsWith('.html'));
if (programmePages.length !== 53) failures.push(`expected 53 programme pages, found ${programmePages.length}`);
for (const file of programmePages) {
  const html = await readFile(file, 'utf8');
  const page = '/' + relative(root, file).replaceAll('\\', '/');
  for (const marker of ['Learning objectives', 'Laboratory activity', 'Practical project', 'Assessment approach', 'Frequently asked questions']) {
    if (!html.includes(marker)) failures.push(`${page}: missing ${marker}`);
  }
}

if (failures.length) {
  console.error(`Editorial validation failed with ${failures.length} issue(s):`);
  for (const failure of failures) console.error(`- ${failure}`);
  process.exit(1);
}
console.log(`Editorial validation passed: ${files.length} HTML pages and ${programmePages.length} programme pages checked.`);
