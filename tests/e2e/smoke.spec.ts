import { test, expect, type Page } from '@playwright/test';

// Skip the once-per-session boot screen (currently not mounted on the home page).
const skipBootScreen = async (page: Page) => {
  await page.addInitScript(() => sessionStorage.setItem('daelijek_booted', 'true'));
};

const CASE_STUDIES = ['finance-management-app', 'rolesieve', 'opengov-kz', 'berik-zhunusbek'];

test.describe('pages render', () => {
  test.beforeEach(async ({ page }) => skipBootScreen(page));

  for (const path of ['/', '/about', '/contact', '/projects', ...CASE_STUDIES.map((s) => `/projects/${s}`)]) {
    test(`${path} responds 200 with a heading and no runtime errors`, async ({ page }) => {
      const errors: string[] = [];
      page.on('pageerror', (err) => errors.push(err.message));

      const response = await page.goto(path);
      expect(response?.status()).toBe(200);
      await expect(page.locator('h1').first()).toBeAttached();
      await expect(page).toHaveTitle(/Dias Yermek/);
      expect(errors).toEqual([]);
    });
  }

  test('case studies expose canonical and OpenGraph image', async ({ page }) => {
    await page.goto('/projects/rolesieve');
    await expect(page.locator('link[rel="canonical"]')).toHaveAttribute('href', /\/projects\/rolesieve$/);
    await expect(page.locator('meta[property="og:image"]')).toHaveAttribute('content', /\/og\/rolesieve\.jpg$/);
  });
});

test.describe('routing', () => {
  test('archive repositories have no case-study page', async ({ request }) => {
    const res = await request.get('/projects/evently', { maxRedirects: 0 });
    expect(res.status()).toBe(404);
  });

  test('legacy aliases redirect permanently', async ({ request }) => {
    const res = await request.get('/projects/role-sieve', { maxRedirects: 0 });
    expect(res.status()).toBe(308);
    expect(res.headers().location).toMatch(/\/projects\/rolesieve$/);
  });

  test('CV downloads as a PDF attachment', async ({ request }) => {
    const res = await request.get('/api/cv');
    expect(res.status()).toBe(200);
    expect(res.headers()['content-type']).toContain('application/pdf');
    expect(res.headers()['content-disposition']).toContain('attachment');
  });

  test('sitemap and robots are served', async ({ request }) => {
    const sitemap = await request.get('/sitemap.xml');
    expect(sitemap.status()).toBe(200);
    expect(await sitemap.text()).toContain('/projects/rolesieve');
    expect((await request.get('/robots.txt')).status()).toBe(200);
  });
});

test.describe('interactions', () => {
  test('home opens at once, without a gate', async ({ page }) => {
    await page.goto('/');
    await expect(page.getByRole('dialog')).toHaveCount(0);
    await expect(page.getByRole('heading', { level: 1 })).toBeVisible();
  });

  test('FinTrack story follows the scroll in both directions', async ({ page }) => {
    await page.goto('/projects/finance-management-app');
    const active = (step: string) => expect(page.locator(`[data-step="${step}"]`)).toHaveAttribute('data-active', 'true');
    const scrollTo = (progress: number) =>
      page.evaluate((p) => {
        const stage = document.querySelector<HTMLElement>('[data-stage]')!;
        window.scrollTo(0, stage.offsetTop + p * (stage.offsetHeight - window.innerHeight));
      }, progress);
    await active('hero');
    await scrollTo(0.52);
    await active('analytics');
    await scrollTo(1);
    await active('assistant');
    await scrollTo(0);
    await active('hero');
  });

  test('floating buttons step aside on the way down and return on the way up', async ({ page }) => {
    await page.goto('/projects/finance-management-app');
    await page.waitForLoadState('networkidle');
    const menu = page.locator('.hud-chrome');
    await expect(menu).toHaveCSS('opacity', '1');
    await page.evaluate(() => window.scrollTo(0, 1500));
    await expect(menu).toHaveCSS('opacity', '0');
    await page.evaluate(() => window.scrollTo(0, 1300));
    await expect(menu).toHaveCSS('opacity', '1');
  });

  // Clicked right after load: while a step is fading in, Playwright's retries scroll the page
  // themselves and move the story away from the link.
  test('FinTrack link skips the story and goes to the screens', async ({ page }) => {
    await page.goto('/projects/finance-management-app');
    await page.locator('[data-step="hero"] a[href="#screens"]').click();
    await expect(page.locator('#screens')).toBeInViewport();
  });

  test('FinTrack keeps the still pictures when motion is reduced', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    const models: string[] = [];
    page.on('request', (r) => r.url().includes('/models/') && models.push(r.url()));
    await page.goto('/projects/finance-management-app');
    await page.waitForLoadState('networkidle');
    await expect(page.locator('[data-stage]')).toHaveAttribute('data-stage', 'poster');
    expect(models).toEqual([]);
  });

  test('terminal opens with backtick, runs a command, closes with Escape', async ({ page, isMobile }) => {
    test.skip(isMobile, 'keyboard shortcut is a desktop feature');
    await skipBootScreen(page);
    await page.goto('/about');
    // The shortcut listener is attached on hydration; wait for the app to settle first.
    await page.waitForLoadState('networkidle');
    await expect(page.getByRole('button', { name: /Interactive terminal/ })).toBeVisible();

    await page.keyboard.press('`');
    const terminal = page.getByRole('dialog', { name: 'Interactive terminal' });
    await expect(terminal).toBeVisible();

    const input = terminal.getByRole('textbox', { name: 'Terminal command' });
    await expect(input).toBeFocused();
    await input.fill('projects');
    await input.press('Enter');
    await expect(terminal).toContainText('PRODUCTION CASE STUDIES');

    await page.keyboard.press('Escape');
    await expect(terminal).toBeHidden();
  });

  test('gallery preview opens from the keyboard and returns focus', async ({ page }) => {
    await skipBootScreen(page);
    await page.goto('/projects/rolesieve');

    const frame = page.getByRole('button', { name: /^Open full size:/ }).first();
    await frame.scrollIntoViewIfNeeded();
    await frame.focus();
    await page.keyboard.press('Enter');

    const preview = page.getByRole('dialog').last();
    await expect(preview).toBeVisible();
    await expect(preview.getByRole('button', { name: 'Close preview' })).toBeFocused();

    await page.keyboard.press('Escape');
    await expect(preview).toBeHidden();
    await expect(frame).toBeFocused();
  });

  test('gallery arrows move the active frame and update the caption', async ({ page }) => {
    await skipBootScreen(page);
    await page.goto('/projects/rolesieve');

    const current = page.locator('[data-frame][aria-current="true"]');
    await current.scrollIntoViewIfNeeded();
    const first = await current.getAttribute('aria-label');
    await page.getByRole('button', { name: 'Next frame' }).click();
    await expect(current).not.toHaveAttribute('aria-label', first ?? '');
  });

  test('gallery is endless: previous from the first frame lands on the last one', async ({ page }) => {
    await skipBootScreen(page);
    await page.goto('/projects/rolesieve');

    // Clones are aria-hidden, so role queries see each frame exactly once.
    const frames = page.getByRole('button', { name: /^Open full size:/ });
    const lastLabel = await frames.last().getAttribute('aria-label');
    const current = page.locator('[data-frame][aria-current="true"]');
    await current.scrollIntoViewIfNeeded();
    await page.getByRole('button', { name: 'Previous frame' }).click();
    await expect(current).toHaveAttribute('aria-label', lastLabel ?? '');
  });

  test('gallery advances on its own when nobody touches it', async ({ page }) => {
    await skipBootScreen(page);
    await page.goto('/projects/rolesieve');

    const current = page.locator('[data-frame][aria-current="true"]');
    await current.scrollIntoViewIfNeeded();
    // The pointer is never moved onto the page: hovering the gallery pauses autoplay.
    const first = await current.getAttribute('aria-label');
    await expect(current).not.toHaveAttribute('aria-label', first ?? '', { timeout: 12_000 });
  });

  test('next case shows its cover at the cursor and opens on click', async ({ page, isMobile }) => {
    test.skip(isMobile, 'touch devices show the cover inline');
    await skipBootScreen(page);
    await page.goto('/projects/rolesieve');

    const next = page.getByRole('link', { name: /^Next case/ });
    const preview = page.locator('body > [aria-hidden="true"]', { has: page.locator('img') });
    await next.scrollIntoViewIfNeeded();
    await expect(preview).toHaveCSS('opacity', '0');
    await next.hover();
    await expect(preview).toHaveCSS('opacity', '1');
    await next.click();
    await expect(page).toHaveURL(/\/projects\/opengov-kz$/);
  });

  test('a project without screenshots shows its cover once and no gallery', async ({ page }) => {
    await skipBootScreen(page);
    await page.goto('/projects/berik-zhunusbek');
    await expect(page.locator('article header img')).toHaveCount(1);
    await expect(page.locator('[data-frame]')).toHaveCount(0);
  });
});

test.describe('reduced motion', () => {
  test('smooth scrolling and autoplaying motion are disabled', async ({ page }) => {
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await skipBootScreen(page);
    await page.goto('/projects/rolesieve');
    expect(await page.evaluate(() => matchMedia('(prefers-reduced-motion: reduce)').matches)).toBe(true);
    await expect(page.locator('html')).not.toHaveClass(/lenis/);

    // The gallery never moves on its own.
    const frame = page.getByRole('button', { name: /^Open full size:/ }).first();
    await frame.scrollIntoViewIfNeeded();
    const before = await frame.boundingBox();
    await page.waitForTimeout(1200);
    expect((await frame.boundingBox())?.x).toBe(before?.x);
    await expect(page.locator('.animate-case-progress')).toHaveCount(0);
  });
});
