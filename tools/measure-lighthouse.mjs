import { spawn } from 'node:child_process';
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const modulePath = process.env.LIGHTHOUSE_MODULE || '.quality-cache/node_modules/lighthouse/core/index.js';
const { default: lighthouse } = await import(pathToFileURL(resolve(modulePath)).href);
const output = resolve(process.argv[2] || '.quality-cache/lighthouse');
mkdirSync(output, { recursive: true });
const bin = JSON.parse(readFileSync('node_modules/astro/package.json', 'utf8')).bin;
const launch = (file, args) => spawn(file, args, { stdio: 'ignore', windowsHide: true, env: { ...process.env, ASTRO_TELEMETRY_DISABLED: '1' } });
const astro = launch(process.execPath, [resolve('node_modules/astro', typeof bin === 'string' ? bin : bin.astro), 'preview', '--host', '127.0.0.1', '--port', '4321']);
const proxy = launch(process.execPath, ['--import','tsx','tools/preview-redirects.mjs']);
const chrome = launch(process.env.CHROME_PATH || 'C:/Program Files/Google/Chrome/Application/chrome.exe', ['--headless=new', '--remote-debugging-port=9223', '--user-data-dir=' + output + '/profile', '--no-first-run', '--disable-extensions', 'about:blank']);
async function ready(url) {
  for (let i = 0; i < 240; i++) {
    try { if ((await fetch(url)).ok) return; } catch { /* Startup. */ }
    await new Promise(done => setTimeout(done, 250));
  }
  throw Error('Startup timeout for ' + url);
}
try {
  await Promise.all([ready('http://127.0.0.1:4322/'), ready('http://127.0.0.1:9223/json/version')]);
  const results = [];
  for (let repetition = 1; repetition <= 3; repetition++) {
    for (const route of ['/academy', '/quantum-security']) {
      const result = await lighthouse('http://127.0.0.1:4322' + route, { port: 9223, output: 'json', logLevel: 'error', onlyCategories: ['performance', 'accessibility', 'best-practices', 'seo'] }, { extends: 'lighthouse:default', settings: { pauseAfterLoadMs: 1000, maxWaitForLoad: 60000 } });
      if (result.lhr.runtimeError) throw Error(result.lhr.runtimeError.message);
      if (result.lhr.audits['dom-size'].numericValue < (route === '/academy' ? 700 : 300)) throw Error('Incomplete document in Lighthouse sample');
      const filename = route.slice(1) + '-' + repetition + '.json';
      writeFileSync(output + '/' + filename, result.report);
      const summary = { route, repetition, version: result.lhr.lighthouseVersion,
        scores: Object.fromEntries(Object.entries(result.lhr.categories).map(([key, category]) => [key, Math.round(category.score * 100)])),
        blockingMs: result.lhr.audits['total-blocking-time'].numericValue,
        lcpMs: result.lhr.audits['largest-contentful-paint'].numericValue,
        cls: result.lhr.audits['cumulative-layout-shift'].numericValue,
        mainThread: result.lhr.audits['mainthread-work-breakdown'].details.items,
        accessibilityFindings: result.lhr.categories.accessibility.auditRefs.filter(ref => result.lhr.audits[ref.id].score === 0).map(ref => ref.id),
      };
      results.push(summary);
      writeFileSync(output + '/summary.json', JSON.stringify(results, null, 2));
      console.log(JSON.stringify({ route, repetition, scores: summary.scores, blockingMs: summary.blockingMs }));
    }
  }
} finally {
  chrome.kill();
  proxy.kill();
  astro.kill();
}
