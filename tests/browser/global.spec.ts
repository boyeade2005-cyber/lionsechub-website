import { test, expect } from '@playwright/test';
test('Python applications carry selection and truthful configuration state', async ({
  page,
  request,
}) => {
  await page.goto('/academy/programmes/python-for-cybersecurity-automation');
  await expect(page.locator('[data-tuition]')).toContainText('400,000');
  await page.getByRole('link', { name: /Apply Now/ }).click();
  await expect(page.locator('[name=programme]')).toHaveValue(
    'python-for-cybersecurity-automation',
  );
  await expect(page.locator('[data-selected-tuition]')).toContainText(
    '400,000',
  );
  await expect(
    page.locator('[data-application-form] button[type=submit]'),
  ).toBeDisabled();
  await expect(page.locator('[data-form-status]')).toContainText(
    'Nothing has been submitted',
  );
  const result = await request.post('/api/submissions', {
    data: { kind: 'admission' },
  });
  expect(result.status()).toBe(503);
  expect(await result.json()).not.toHaveProperty('stored', true);
});
test('country updates availability while the application quote stays visible', async ({
  page,
}) => {
  await page.goto(
    '/academy/admissions?programme=python-for-cybersecurity-automation',
  );
  const country = page.locator('form [data-country]');
  await country.focus();
  await country.selectOption('FR');
  await expect(country).toHaveValue('FR');
  await expect(page.locator('[data-selected-tuition]')).toContainText('₦');
  await page.reload();
  await expect(country).toHaveValue('FR');
  await country.focus();
  await country.selectOption('DE');
  await expect(page.locator('[data-selected-tuition]')).toContainText('₦');
});
test('all available programmes expose commercial detail and enrolment metadata', async ({
  page,
}) => {
  const available = [
    'cybersecurity-foundations',
    'cybersecurity-technical-fast-track',
    'soc-analyst-security-operations',
    'ethical-hacking-penetration-testing',
    'digital-forensics-incident-response',
    'cloud-security-engineering-aws-azure',
    'devsecops-secure-ci-cd-pipelines',
    'python-for-cybersecurity-automation',
  ];
  for (const id of available) {
    await page.goto('/academy/programmes/' + id);
    await expect(page.locator('h1')).toBeVisible();
    await expect(page.locator('[data-tuition]')).toBeVisible();
    await expect(page.getByText(/weeks/).first()).toBeVisible();
    await expect(page.getByRole('heading', { name: 'How this programme works' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Delivery format' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Entry requirements' })).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Faculty context' })).toBeVisible();
    await expect(page.getByRole('link', { name: /Apply Now/ })).toBeVisible();
    await expect(page.locator('select[data-currency]')).toHaveCount(0);
  }
});
test('approved Scott faculty profile is published and 3D loads only on request', async ({
  page,
}) => {
  const resources: string[] = [];
  page.on('request', (r) => resources.push(r.url()));
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/technologies/ecosystem');
  expect(resources.some((u) => u.includes('ecosystem-scene'))).toBe(false);
  await page.locator('[data-launch]').click();
  await expect(page.locator('[data-stage] canvas')).toBeVisible();
  await expect(page.locator('[data-pause]')).toHaveText('Resume motion');
  await page.locator('[data-node="9"]').click();
  await expect(page.locator('[data-node="9"]')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(page.locator('[data-scene-status]')).toContainText(
    'post-quantum',
  );
  await page.goto('/leadership');
  await expect(page.locator('main')).toContainText('Scott Altiparmak');
});
const captures = [
  ['global', '/global'],
  ['leadership', '/leadership'],
  ['faculty', '/faculty'],
  ['community', '/academy/community'],
  ['gulf', '/initiatives/gulf-technology'],
  ['investors', '/investors'],
  ['python', '/academy/programmes/python-for-cybersecurity-automation'],
  ['ai-security', '/service-ai-security'],
];
for (const [name, path] of captures)
  test('global screenshot ' + name, async ({ page }, info) => {
    for (const width of [390, 1440]) {
      await page.setViewportSize({ width, height: 900 });
      await page.goto(path);
      await expect(page.locator('h1')).toBeVisible();
      for (const img of await page.locator('main img').all()) {
        await img.scrollIntoViewIfNeeded();
        await expect
          .poll(() => img.evaluate((i) => (i as HTMLImageElement).naturalWidth))
          .toBeGreaterThan(0);
      }
      expect(
        await page.evaluate(() => document.documentElement.scrollWidth),
      ).toBeLessThanOrEqual(width);
      await page.evaluate(() => scrollTo(0, 0));
      await page.screenshot({
        path: info.outputPath(name + '-' + width + '.jpg'),
        fullPage: true,
        type: 'jpeg',
        quality: 82,
        animations: 'disabled',
      });
    }
  });
test('header controls fit all required responsive widths', async ({ page }) => {
  for (const width of [360, 390, 768, 1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto('/');
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(width);
    const control = page.locator('.global-selector>summary');
    await control.focus();
    await page.keyboard.press('Enter');
    await expect(page.locator('.global-panel')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(control).toBeFocused();
  }
});
