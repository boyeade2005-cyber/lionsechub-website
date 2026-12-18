import { chromium } from '@playwright/test';
import { mkdirSync } from 'node:fs';

const browser = await chromium.launch({ channel: 'chrome', headless: true });
const page = await browser.newPage({ reducedMotion: 'reduce' });
mkdirSync('docs/screenshots/release', { recursive: true });
for (const [name, width, height] of [
  ['home-1440', 1440, 1000],
  ['home-1920', 1920, 1200],
  ['home-tablet-1024', 1024, 1000],
  ['home-mobile-390', 390, 844],
]) {
  await page.setViewportSize({ width, height });
  await page.goto('http://127.0.0.1:4321/', { waitUntil: 'networkidle' });
  await page.screenshot({
    path: `docs/screenshots/release/${name}.jpg`,
    type: 'jpeg',
    quality: 84,
    fullPage: true,
    animations: 'disabled',
  });
}
await page.setViewportSize({ width: 1440, height: 1000 });
await page.goto('http://127.0.0.1:4321/leadership/adeboye-alade', { waitUntil: 'networkidle' });
await page.screenshot({ path: 'docs/screenshots/release/founder-no-portrait-1440.jpg', type: 'jpeg', quality: 84, fullPage: true, animations: 'disabled' });
await page.goto('http://127.0.0.1:4321/faculty', { waitUntil: 'networkidle' });
await page.screenshot({ path: 'docs/screenshots/release/faculty-scott-1440.jpg', type: 'jpeg', quality: 84, fullPage: true, animations: 'disabled' });
await browser.close();
