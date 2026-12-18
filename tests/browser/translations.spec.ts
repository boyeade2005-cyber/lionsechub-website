import { test, expect } from '@playwright/test';
test('review-only French and Arabic routes support RTL and independent preferences', async ({
  page,
  request,
}, info) => {
  test.skip(
    process.env.ENABLE_TRANSLATION_PREVIEW !== 'true',
    'Translation review build only',
  );
  for (const language of ['fr', 'ar']) {
    const result = await request.get('/' + language + '/academy');
    expect(result.status()).toBe(200);
    await page.setViewportSize({ width: 390, height: 844 });
    await page.goto(
      '/' +
        language +
        '/academy/admissions?programme=python-for-cybersecurity-automation',
    );
    await expect(page.locator('html')).toHaveAttribute('lang', language);
    await expect(page.locator('html')).toHaveAttribute(
      'dir',
      language === 'ar' ? 'rtl' : 'ltr',
    );
    await expect(page.locator('meta[name=robots]')).toHaveAttribute(
      'content',
      'noindex,nofollow',
    );
    await expect(page.locator('[name=programme]')).toHaveValue(
      'python-for-cybersecurity-automation',
    );
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBeLessThanOrEqual(390);
    await page.screenshot({
      path: info.outputPath(language + '-admissions-390.jpg'),
      fullPage: true,
      type: 'jpeg',
      quality: 82,
    });
    await page.goto('/' + language + '/initiatives/gulf-technology');
    await expect(page.locator('h1')).toHaveText(
      'LionSec Gulf Technology Initiative',
    );
  }
  await page.goto('/');
  await page.locator('.global-selector>summary').click();
  await page.locator('[data-language]').selectOption('/fr');
  await expect(page).toHaveURL('/fr');
  await expect(page.locator('html')).toHaveAttribute('lang', 'fr');
});
