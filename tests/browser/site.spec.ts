import { expect, test } from '@playwright/test';
import migration from '../../docs/route-migration.json' with { type: 'json' };
import hosting from '../../vercel.json' with { type: 'json' };

test('serves every legacy, strategic and Phase 3 route', async ({
  request,
}) => {
  for (const path of [
    ...migration.routes.map(({ route }) => route),
    ...migration.strategic,
    ...migration.phase3,
    ...migration.globalExperience,
    ...migration.verification,
  ]) {
    expect((await request.get(path)).status(), path).toBe(200);
  }
  expect((await request.get('/assets/docs/unapproved.pdf')).status()).toBe(404);
});

test('maps historical HTML URLs to live destinations in Vercel configuration', async ({
  request,
}) => {
  for (const { legacyHtml, route } of migration.routes) {
    expect(hosting.redirects).toContainEqual({
      source: legacyHtml,
      destination: route,
      permanent: true,
    });
    const redirected = await request.get(
      'http://127.0.0.1:4322' + legacyHtml + '?source=legacy',
      {
        maxRedirects: 0,
      },
    );
    expect(redirected.status()).toBe(308);
    expect(redirected.headers().location).toBe(route + '?source=legacy');
    expect((await request.get(redirected.headers().location)).ok(), route).toBe(
      true,
    );
  }
});

test('primary menus link to independent pages and history survives reload', async ({
  page,
}) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  const nav = page.getByRole('navigation', { name: 'Primary navigation' });
  const routes = [
    ['Company', '/about'],
    ['Solutions', '/services'],
    ['Industries', '/industries'],
    ['Technologies', '/technologies'],
    ['Research', '/research'],
    ['Academy', '/academy'],
    ['Ventures', '/ventures'],
  ];
  await page.goto('/');
  for (const [label, path] of routes) {
    await nav.getByRole('link', { name: label, exact: true }).click();
    await expect(page).toHaveURL(path);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  }
  await page.goBack();
  await expect(page).toHaveURL('/academy');
  await page.goForward();
  await expect(page).toHaveURL('/ventures');
  await page.reload();
  await expect(
    page.getByRole('heading', { name: 'Ventures', exact: true }),
  ).toBeVisible();
  await page.goto('/quantum-security/migration#demonstration');
  await expect(page.locator('#demonstration')).toBeVisible();
  const pilot = page.getByText('Pilot a compatible change', { exact: true });
  await pilot.click();
  await expect(page.getByText(/Pilot results and unresolved/)).toBeVisible();
});

test('mobile menu supports keyboard focus, Escape and independent pages', async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  const trigger = page.locator('.mobile-nav > summary');
  await trigger.focus();
  await page.keyboard.press('Enter');
  const nav = page.getByRole('navigation', { name: 'Mobile navigation' });
  const technologies = nav.locator(
    'summary[aria-label="Show Technologies links"]',
  );
  await technologies.focus();
  await page.keyboard.press('Enter');
  await expect(
    nav.getByRole('link', { name: 'Agentic AI security' }),
  ).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(technologies).toBeFocused();
  await page.keyboard.press('Escape');
  await expect(trigger).toBeFocused();
  await trigger.click();
  await technologies.click();
  await nav.getByRole('link', { name: 'Agentic AI security' }).click();
  await expect(page).toHaveURL('/agentic-ai-security');
});

test('search, programme breadcrumbs and country-driven pricing preferences', async ({
  page,
}) => {
  await page.goto('/settings');
  const controls = page.locator('main [data-region-controls]');
  await controls.locator('[data-country]').focus();
  await controls.locator('[data-country]').selectOption('FR');
  await page.getByRole('link', { name: 'Browse programme prices' }).click();
  await expect(page.locator('main [data-country]')).toHaveValue('FR');
  await expect(page.locator('main [data-pricing-note]')).toContainText('NGN');
  await page
    .getByRole('searchbox', { name: 'Search programmes' })
    .fill('cybersecurity foundations');
  await expect(page.locator('#programme-count')).toHaveText('1 programme');
  await page
    .getByRole('link', { name: 'Cybersecurity Foundations', exact: true })
    .click();
  await expect(page).toHaveURL('/academy/programmes/cybersecurity-foundations');
  await expect(page.locator('[data-tuition]').first()).toContainText('₦');
  await page
    .getByRole('navigation', { name: 'Breadcrumb' })
    .getByRole('link', { name: 'Academy' })
    .click();
  await expect(page).toHaveURL('/academy');
});

const captures = [
  ['home', '/'],
  ['about', '/about'],
  ['solutions', '/services'],
  ['quantum-security', '/quantum-security'],
  ['post-quantum-cryptography', '/post-quantum-cryptography'],
  ['agentic-ai-security', '/agentic-ai-security'],
  ['technologies', '/technologies'],
  ['montevia', '/ventures/montevia'],
  ['academy', '/academy'],
  ['programme', '/academy/programmes/cybersecurity-foundations'],
  ['admissions', '/academy/admissions'],
  ['proposal', '/proposal'],
];
for (const [name, path] of captures) {
  test('captures built page ' + name, async ({ page }, info) => {
    const browserErrors: string[] = [];
    page.on('pageerror', (error) => browserErrors.push(error.message));
    page.on('console', (message) => {
      if (message.type() === 'error') browserErrors.push(message.text());
    });
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      for (const image of await page.locator('main img').all()) {
        await image.scrollIntoViewIfNeeded();
        await expect
          .poll(() =>
            image.evaluate(
              (element) =>
                element instanceof HTMLImageElement && element.naturalWidth > 0,
            ),
          )
          .toBe(true);
      }
      await page.evaluate(() => window.scrollTo(0, 0));
      // Full-page captures must render content beyond the current viewport.
      await page.evaluate(() => {
        for (const section of document.querySelectorAll<HTMLElement>(
          '.heritage-section, [data-programme-category]',
        )) {
          section.style.contentVisibility = 'visible';
        }
      });
      await page.screenshot({
        path: info.outputPath(name + '-' + width + '.jpg'),
        type: 'jpeg',
        quality: 82,
        animations: 'disabled',
        fullPage: true,
      });
      expect(browserErrors).toEqual([]);
    }
  });
}

test('restores founder biography, engineering depth and course content without portrait or student files', async ({
  page,
  request,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/leadership/adeboye-alade');
  await expect(
    page.getByRole('heading', { name: 'Adeboye Alade', exact: true }).first(),
  ).toBeVisible();
  await expect(
    page.getByRole('img', { name: 'Adeboye Alade, founder of LionSec Hub' }),
  ).toHaveCount(0);
  expect((await request.get('/assets/founder.jpg')).status()).toBe(404);
  await expect(page.locator('video source')).toHaveAttribute(
    'src',
    '/assets/intro.mp4',
  );
  await expect(page.locator('video track')).toHaveAttribute(
    'src',
    /intro-en[^/]*\.vtt$/,
  );
  expect((await request.get('/assets/intro-captions.vtt')).ok()).toBe(true);
  expect((await request.head('/assets/intro.mp4')).ok()).toBe(true);
  await page.getByRole('button', { name: 'Singapore' }).click();
  await expect(page.getByRole('button', { name: 'Singapore' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await page.goto('/service-ai-security');
  await expect(
    page.getByRole('heading', { name: 'RAG & Data Pipeline Security' }),
  ).toBeVisible();
  await page.goto('/academy/programmes/cybersecurity-foundations');
  await page.getByText('Curriculum', { exact: true }).click();
  await expect(
    page.getByText('Networking basics and TCP/IP', { exact: true }),
  ).toBeVisible();
  await page.goto('/proposal?engagement=corporate-training');
  await expect(page.getByLabel('Engagement type')).toHaveValue(
    'Corporate training',
  );
});

test('serves Vercel policy headers and excludes private files in the built preview', async ({
  request,
}) => {
  const response = await request.get('/about');
  const headers = response.headers();
  expect(headers['content-security-policy']).toContain(
    "frame-ancestors 'none'",
  );
  expect(headers['content-security-policy']).toContain("script-src 'self'");
  expect(headers['x-content-type-options']).toBe('nosniff');
  expect(headers['x-frame-options']).toBe('DENY');
  expect(headers['referrer-policy']).toBe('strict-origin-when-cross-origin');
  expect(headers['permissions-policy']).toContain('payment=()');
  const privatePath = await request.get('/assets/docs/unapproved.pdf');
  expect(privatePath.status()).toBe(404);
  expect(privatePath.headers()['x-robots-tag']).toContain('noindex');
});
test('technology walkthroughs and reduced-motion states work independently of animation', async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/');
  expect(
    await page
      .locator('.with-atmosphere')
      .evaluate(
        (element) => getComputedStyle(element, '::before').animationName,
      ),
  ).toBe('none');
  await page.goto('/about');
  await expect(
    page.getByRole('button', { name: 'Pause rotation' }),
  ).toBeHidden();
  for (const path of [
    '/quantum-security',
    '/post-quantum-cryptography',
    '/quantum-security/cryptographic-agility',
    '/quantum-security/migration',
    '/agentic-ai-security',
    '/ventures/montevia',
  ]) {
    await page.goto(path + '#demonstration');
    const steps = page.locator('#demonstration details');
    await steps.nth(1).locator('summary').click();
    await expect(steps.nth(1)).toHaveAttribute('open', '');
    await expect(steps.nth(1).getByText('Evidence to retain')).toBeVisible();
  }
});
test('intro plays and exposes media controls on desktop and mobile', async ({
  browser,
}, info) => {
  for (const mobile of [false, true]) {
    const context = await browser.newContext({
      baseURL: String(info.project.use.baseURL),
      isMobile: mobile,
      hasTouch: mobile,
      viewport: { width: mobile ? 390 : 1440, height: 900 },
    });
    const page = await context.newPage();
    await page.goto('/about#introduction');
    const video = page.locator('video');
    await expect(video).toHaveAttribute('controls', '');
    await expect(video).toHaveAttribute('playsinline', '');
    await video.evaluate(async (element: HTMLVideoElement) => {
      element.muted = true;
      await element.play();
    });
    await expect
      .poll(() =>
        video.evaluate((element: HTMLVideoElement) => element.currentTime),
      )
      .toBeGreaterThan(0.1);
    const state = await video.evaluate((element: HTMLVideoElement) => ({
      duration: element.duration,
      tracks: element.textTracks.length,
      hasNativeFullscreen: typeof element.requestFullscreen === 'function',
    }));
    expect(state.duration).toBeCloseTo(57.75, 1);
    expect(state.tracks).toBeGreaterThan(0);
    await expect
      .poll(() =>
        video.evaluate(
          (element: HTMLVideoElement) =>
            element.textTracks[0].cues?.length ?? 0,
        ),
      )
      .toBe(16);
    const last = await video.evaluate((element: HTMLVideoElement) => {
      const cues = element.textTracks[0].cues!;
      const cue = cues[cues.length - 1] as VTTCue;
      return { end: cue.endTime, text: cue.text };
    });
    expect(last.end).toBeLessThanOrEqual(state.duration);
    expect(last.text).toContain('security analyst');
    expect(state.hasNativeFullscreen).toBe(true);
    if (!mobile) {
      await page.evaluate(() => {
        const button = document.createElement('button');
        button.textContent = 'Fullscreen verification';
        const element = document.querySelector('video')!;
        element.before(button);
        button.addEventListener(
          'click',
          () => void element.requestFullscreen(),
        );
      });
      await page
        .getByRole('button', { name: 'Fullscreen verification' })
        .click();
      await expect
        .poll(() => page.evaluate(() => document.fullscreenElement?.tagName))
        .toBe('VIDEO');
      await page.evaluate(() => document.exitFullscreen());
    }
    await context.close();
  }
});

test('commercial restoration publishes approved faculty and keeps Python tuition consistent', async ({
  page,
}) => {
  await page.goto('/faculty');
  await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  await expect(page.getByText('Scott Altiparmak', { exact: true })).toBeVisible();
  await expect(page.getByText('Information Security & Digital Engagement Lead', { exact: true })).toBeVisible();
  await expect(page.locator('img[alt="Scott Altiparmak"]')).toBeVisible();

  await page.goto('/academy/programmes/python-for-cybersecurity-automation');
  await expect(page.getByText('Python for Cybersecurity & Automation', { exact: true }).first()).toBeVisible();
  await expect(page.locator('[data-tuition]').first()).toContainText('400,000');
  await expect(page.getByText(/8 weeks/).first()).toBeVisible();
  await expect(page.getByText('Available · confirm cohort', { exact: true })).toBeVisible();
  await expect(page.getByRole('link', { name: 'Apply Now' })).toHaveAttribute(
    'href',
    '/academy/admissions?programme=python-for-cybersecurity-automation',
  );

  await page.goto('/about#introduction');
  await expect(page.locator('video')).toHaveAttribute(
    'controlslist',
    'nodownload noplaybackrate',
  );
  await expect(page.locator('video')).toHaveAttribute('disablepictureinpicture', '');

  await page.goto('http://127.0.0.1:4330/command/personnel/scott-altiparmak');
  await expect(page.getByRole('heading', { name: 'Scott Altiparmak' })).toBeVisible();
  await expect(page.getByText('Public profile preview')).toBeVisible();
  await expect(page.getByText('Information Security & Digital Engagement Lead')).toBeVisible();
  await expect(page.locator('img[alt="Scott Altiparmak supplied portrait"]')).toBeVisible();
});
