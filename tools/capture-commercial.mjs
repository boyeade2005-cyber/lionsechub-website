import { chromium } from '@playwright/test';
import { mkdir } from 'node:fs/promises';

const baseURL = 'http://127.0.0.1:4322';
const output = 'docs/screenshots/commercial';
await mkdir(output, { recursive: true });
const browser = await chromium.launch({ channel: 'chrome', headless: true });
const context = await browser.newContext({ locale: 'en-NG' });

const captures = [
  ['faculty-all', '/faculty'],
  ['founder-faculty', '/leadership/adeboye-alade'],
  ['scott-public', '/leadership/scott-altiparmak'],
  ['academy-prices', '/academy'],
  ['python-ngn', '/academy/programmes/python-for-cybersecurity-automation'],
  ['settings-country', '/settings'],
  ['python-application', '/academy/admissions?programme=python-for-cybersecurity-automation'],
];

for (const [name, path] of captures) {
  for (const width of [1440, 390]) {
    const page = await context.newPage({ viewport: { width, height: width === 390 ? 844 : 1000 } });
    await page.goto(baseURL + path, { waitUntil: 'networkidle', timeout: 30000 });
    await page.screenshot({
      path: `${output}/${name}-${width}.jpg`,
      fullPage: true,
      type: 'jpeg',
      quality: 86,
      animations: 'disabled',
    });
    await page.close();
  }
}

for (const width of [1440, 390]) {
  const page = await context.newPage({ viewport: { width, height: width === 390 ? 844 : 1000 } });
  await page.goto(baseURL + '/academy', { waitUntil: 'networkidle', timeout: 30000 });
  const country = page.locator('main [data-region-controls] [data-country]');
  await country.focus();
  await country.dispatchEvent('pointerdown');
  await country.selectOption('FR');
  await page.waitForTimeout(1200);
  await page.screenshot({
    path: `${output}/france-tuition-${width}.jpg`,
    fullPage: true,
    type: 'jpeg',
    quality: 86,
    animations: 'disabled',
  });
  await page.close();
}

await browser.close();
