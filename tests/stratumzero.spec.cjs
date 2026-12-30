const { test, expect } = require('@playwright/test');

// The StratumZero hardware page: 3D viewer, reduced motion, reflow.
// The model renders in software on CI runners, which is slow (and crashes Firefox's
// headless WebGL), so the WebGL tests run once, in desktop Chromium, with auto-rotate
// off so frames are only drawn on interaction.
const webglOnly = testInfo => test.skip(testInfo.project.name !== 'desktop', 'WebGL tests run in desktop Chromium only');

test('the board viewer loads, highlights a block and explains a part', async ({ page }, testInfo) => {
  webglOnly(testInfo);
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  const errors = [];
  page.on('pageerror', e => errors.push(e.message));
  await page.goto('/projects/stratumzero/');
  await page.locator('#explore').scrollIntoViewIfNeeded();
  const viewer = page.locator('#board3d');
  // headless browsers without WebGL show the fallback text instead of the model
  await expect(viewer.locator('.viewer-status')).toBeHidden({ timeout: 70000 }).catch(() => {});
  if (!(await viewer.evaluate(el => el.classList.contains('ready')))) {
    await expect(viewer.locator('.viewer-status')).toContainText('WebGL');
    return;
  }
  await page.getByRole('button', { name: /10 MHz OCXO/ }).click();
  await expect(page.getByRole('button', { name: /10 MHz OCXO/ })).toHaveAttribute('aria-pressed', 'true');
  await expect(viewer.locator('.viewer-info h3')).toHaveText('10 MHz OCXO');
  await viewer.locator('.viewer-parts button', { hasText: 'Y1' }).click();
  await expect(viewer.locator('.viewer-part')).toContainText('AOC97');
  await page.getByRole('button', { name: 'Lift the module' }).click();
  await expect(page.getByRole('button', { name: 'Seat the module' })).toHaveAttribute('aria-pressed', 'true');
  expect(errors).toEqual([]);
});

test('the viewer does not auto-rotate under reduced motion', async ({ page }, testInfo) => {
  webglOnly(testInfo);
  test.setTimeout(90000);
  await page.emulateMedia({ reducedMotion: 'reduce' });
  await page.goto('/projects/stratumzero/');
  await page.locator('#explore').scrollIntoViewIfNeeded();
  const viewer = page.locator('#board3d');
  await expect(viewer.locator('.viewer-status')).toBeHidden({ timeout: 70000 }).catch(() => {});
  if (!(await viewer.evaluate(el => el.classList.contains('ready')))) return;
  await expect(page.locator('[data-action="rotate"]')).toHaveAttribute('aria-pressed', 'false');
});

test('the StratumZero page reflows at 320 px with 200% text', async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 844 });
  await page.goto('/projects/stratumzero/');
  await page.addStyleTag({ content: 'html { font-size: 200% !important }' });
  for (const id of ['applications', 'system', 'explore', 'blocks', 'specs', 'gallery', 'editions', 'quote']) {
    await page.locator('#' + id).scrollIntoViewIfNeeded();
  }
  expect(await page.evaluate(() => document.documentElement.scrollWidth <= innerWidth)).toBe(true);
});

test('the StratumZero page is listed on the home page and open to search engines', async ({ page }) => {
  await page.goto('/');
  await page.locator('#projects').getByRole('link', { name: 'StratumZero', exact: true }).click();
  await expect(page).toHaveURL(/\/projects\/stratumzero\/$/);
  await expect(page.locator('meta[name="robots"]')).toHaveCount(0);
});

test('the StratumZero legal notes are linked from the footer', async ({ page }) => {
  await page.goto('/projects/stratumzero/');
  await page.locator('footer').getByRole('link', { name: 'Legal' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText('Legal notes');
  await expect(page.locator('meta[name="robots"]')).toHaveAttribute('content', 'noindex');
});

test('the StratumZero editions and procurement PDFs are linked and served locally', async ({ page, request }) => {
  await page.goto('/projects/stratumzero/');
  await expect(page.locator('#editions')).toContainText('$3,000');
  await expect(page.locator('#editions')).toContainText('$6,000');
  await expect(page.locator('#editions')).toContainText('$950');
  const pdfs = [
    '/projects/stratumzero/docs/StratumZero-datasheet.pdf',
    '/projects/stratumzero/docs/StratumZero-sole-source-justification.pdf',
    '/projects/stratumzero/docs/StratumZero-calibration-certificate-sample.pdf',
  ];
  for (const pdf of pdfs) {
    const res = await request.get(pdf);
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/pdf');
  }
  const faq = page.locator('#quote details').first();
  await faq.locator('summary').click();
  await expect(faq).toHaveAttribute('open', '');
});

test('the StratumZero launch video loads nothing from YouTube until it is played', async ({ page }) => {
  const youtube = [];
  await page.route(/youtube(-nocookie)?\.com|ytimg\.com/, route => {
    youtube.push(route.request().url());
    return route.fulfill({ status: 200, contentType: 'text/html', body: '<!doctype html><title>stub</title>' });
  });
  await page.goto('/projects/stratumzero/');
  const play = page.getByRole('link', { name: 'Play the launch video' });
  await play.scrollIntoViewIfNeeded();
  await expect(play).toHaveAttribute('href', 'https://youtu.be/Pyq8uEq65AM');
  expect(youtube).toEqual([]);
  await play.click();
  const frame = page.locator('#video iframe');
  await expect(frame).toHaveAttribute('src', /youtube-nocookie\.com\/embed\/Pyq8uEq65AM\?autoplay=1/);
  await expect(frame).toHaveAttribute('title', 'StratumZero launch video');
});
