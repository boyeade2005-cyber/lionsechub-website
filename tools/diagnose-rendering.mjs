import { chromium } from '@playwright/test';
import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';

const output = resolve('.quality-cache/rendering-diagnosis');
mkdirSync(output, { recursive: true });
const bin = JSON.parse(readFileSync('node_modules/astro/package.json', 'utf8')).bin;
const server = spawn(process.execPath, [resolve('node_modules/astro', typeof bin === 'string' ? bin : bin.astro), 'preview', '--host', '127.0.0.1', '--port', '4321'], { stdio: 'ignore', windowsHide: true });
let browser;
try {
  for (let attempt = 0; attempt < 240; attempt++) {
    try { if ((await fetch('http://127.0.0.1:4321/')).ok) break; } catch { /* Startup. */ }
    await new Promise(done => setTimeout(done, 250));
  }
  browser = await chromium.launch({ channel: 'msedge', headless: true });
  const results = [];
  for (let repetition = 0; repetition < 3; repetition++) {
    for (const route of ['/academy', '/quantum-security']) {
      for (const variant of ['baseline', 'no-balance', 'no-containment', 'both']) {
        const context = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 1, isMobile: true, hasTouch: true });
        const page = await context.newPage();
        await page.route('**/*.css', async request => {
          const response = await request.fetch();
          let css = await response.text();
          if (variant === 'no-balance' || variant === 'both') css = css.replace(/text-wrap:\s*balance/g, 'text-wrap:wrap');
          if (variant === 'no-containment' || variant === 'both') css = css.replace(/content-visibility:\s*auto/g, 'content-visibility:visible');
          await request.fulfill({ response, body: css });
        });
        const session = await context.newCDPSession(page);
        await session.send('Performance.enable');
        await session.send('Emulation.setCPUThrottlingRate', { rate: 4 });
        await page.addInitScript(() => {
          globalThis.__longTasks = [];
          new PerformanceObserver(list => globalThis.__longTasks.push(...list.getEntries().map(entry => entry.duration))).observe({ type: 'longtask', buffered: true });
        });
        const response = await page.goto('http://127.0.0.1:4321' + route, { waitUntil: 'load' });
        await page.waitForFunction(() => document.readyState==='complete' && !!document.querySelector('h1') && (!location.pathname.startsWith('/academy') || document.querySelectorAll('[data-programme-card]').length===53));
          const identity = await page.evaluate(() => ({ title: document.title, heading: document.querySelector('h1')?.textContent, elements: document.querySelectorAll('*').length, programmes: document.querySelectorAll('[data-programme-card]').length }));
        if (response?.status() !== 200 || identity.elements < 300 || (route === '/academy' && identity.programmes !== 53)) {
          console.log(JSON.stringify({ invalidSample: true, route, variant, status: response?.status(), ...identity }));
          throw Error('Page identity check failed');
        }
        const { metrics } = await session.send('Performance.getMetrics');
        const durations = Object.fromEntries(metrics.filter(m => ['LayoutDuration', 'RecalcStyleDuration', 'ScriptDuration', 'TaskDuration', 'LayoutCount', 'RecalcStyleCount', 'Nodes'].includes(m.name)).map(m => [m.name, m.value]));
        const longTasks = await page.evaluate(() => globalThis.__longTasks);
        const result = { repetition, route, variant, ...durations, identity, blockingMs: longTasks.reduce((total, duration) => total + Math.max(0, duration - 50), 0) };
        results.push(result);
        console.log(JSON.stringify(result));
        await context.close();
      }
    }
  }
  writeFileSync(output + '/measurements.json', JSON.stringify(results, null, 2));
} finally {
  await browser?.close();
  server.kill();
}
