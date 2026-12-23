import { dev } from 'astro';
import { chromium } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';
import assert from 'node:assert/strict';
import { mkdir } from 'node:fs/promises';
// Developer-tool shadow DOM is not site content and contaminates screenshots/heading audits.
const server = await dev({ root: process.cwd(), devToolbar: { enabled: false }, server: { host: '127.0.0.1', port: 4329 } });
let browser;
const deadline = setTimeout(() => { console.error('Browser check exceeded 80 seconds'); process.exit(1); }, 80000);
try {
  // Use the full Chromium download, not the optional headless-shell artifact.
  browser = await chromium.launch({ executablePath: chromium.executablePath(), headless: true });
  const context = await browser.newContext({ serviceWorkers: 'block' });
    // UI-only challenge double: never contact Cloudflare or imply real CAPTCHA verification.
    await context.addInitScript(() => {
      window.turnstile = {
        render: (_element, options) => { queueMicrotask(() => options.callback('isolated-browser-token')); return 'mock-widget'; },
        remove: () => {},
      };
    });
  const page = await context.newPage();
  const errors = [];
  const performanceSamples = [];
  page.on('pageerror', error => errors.push(error.message));
  let mockSubmissions = 0;
  await context.route('**/*', route => {
    const request = route.request();
    const url = new URL(request.url());
    // Never forward a browser mutation to a backend that may have live credentials.
    if (!['GET', 'HEAD'].includes(request.method())) {
      if (url.origin === 'http://127.0.0.1:4329' && url.pathname === '/api/research' && request.method() === 'POST') {
        mockSubmissions++;
        return route.fulfill({ status: 200, contentType: 'application/json', body: JSON.stringify({ ok: true, mode: 'mock', kind: 'research', stored: false, delivered: false }) });
      }
      return route.abort();
    }
    return url.origin === 'http://127.0.0.1:4329' ? route.continue() : route.abort();
  });
  const origin = 'http://127.0.0.1:4329';
  const routes = ['/', '/services', '/pricing', '/request-sample', '/cold-email-marketing', '/industries/saas', '/privacy-policy', '/one-time-setup', '/ongoing-management', '/contact', '/wordpress-technical-support', '/google-ads-management', '/portfolio', '/analytics-conversion-tracking'];
  for (const width of [320, 375, 768, 1024, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    for (const path of routes) {
      const res = await page.goto(origin + path);
      assert.equal(res.status(), 200, path);
      if (width === 375 || width === 1440) {
        const timing = await page.evaluate(() => {
          const nav = performance.getEntriesByType('navigation')[0];
          return { ttfbMs: Math.round(nav.responseStart), domContentLoadedMs: Math.round(nav.domContentLoadedEventEnd), loadMs: Math.round(nav.loadEventEnd), resources: performance.getEntriesByType('resource').length };
        });
        performanceSamples.push({ path, width, ...timing });
      }
      const overflow = await page.evaluate(() => document.documentElement.scrollWidth > innerWidth + 1);
      assert.equal(overflow, false, `${path} overflows at ${width}px`);
      assert.equal(await page.locator('h1').count(), 1, `${path} at ${width}px: ${JSON.stringify(await page.locator('h1').allTextContents())}`);
    }
  }
  await page.setViewportSize({ width: 375, height: 900 });
  await page.goto(origin);
  await page.locator('.mobile-nav summary').click();
  assert.ok(await page.locator('.mobile-nav nav a').first().isVisible());
  await page.locator('.mobile-nav summary').click();
  const accessibilityFailures = [];
  for (const path of ['/', '/request-sample', '/pricing', '/cold-email-marketing', '/wordpress-technical-support', '/google-ads-management']) {
    await page.goto(origin + path);
    const results = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21aa']).analyze();
    for (const v of results.violations) accessibilityFailures.push({ path, id: v.id, nodes: v.nodes.map(n => ({ target: n.target, summary: n.failureSummary })) });
  }
  await page.goto(origin);
  await page.locator('.ops-faq summary').first().click();
  assert.ok(await page.locator('.ops-faq details').first().getAttribute('open') !== null);
  // Preserve the secondary buyer journey without a second form submission or live request.
  await page.goto(origin + '/b2b-prospect-research');
  await page.getByRole('link', { name: 'Research & Enrichment Pricing', exact: true }).click();
  assert.equal(new URL(page.url()).hash, '#research-outbound-pricing');
  const legacyPricing = page.locator('#research-outbound-pricing');
  assert.equal(await legacyPricing.evaluate(el => el.open), true);
  await legacyPricing.getByRole('link', { name: 'Request a Free Prospect Sample', exact: true }).first().click();
  assert.equal(new URL(page.url()).pathname, '/request-sample');
  await page.goto(origin + '/wordpress-technical-support');
  await page.getByRole('link', { name: 'Discuss your project', exact: false }).click();
  assert.equal(new URL(page.url()).pathname, '/free-consultation');
  await page.goto(origin + '/request-sample');
  await page.waitForFunction(() => !document.querySelector('astro-island[ssr]'));
  await page.getByRole('textbox', { name: 'Name', exact: false }).fill('Preview Example');
  await page.getByRole('textbox', { name: 'Business email' }).fill('preview@example.test');
  await page.getByRole('textbox', { name: 'Tell us about your project' }).fill('Fictional local research request for validation only.');
  await page.getByRole('checkbox').check();
  const [reply] = await Promise.all([
    page.waitForResponse(r => r.url().endsWith('/api/research') && r.request().method() === 'POST'),
    page.getByRole('button', { name: 'Request Prospect Sample' }).click(),
  ]);
  assert.equal(reply.status(), 200);
    assert.equal(mockSubmissions, 1, 'Exactly one isolated UI submission; no backend delivery');
  await page.getByRole('status').filter({ hasText: 'Mock validation complete' }).waitFor();
  const missing = await page.goto(origin + '/definitely-missing-preview-route');
  assert.equal(missing.status(), 404);
  assert.deepEqual(errors, []);
  await mkdir('artifacts', { recursive: true });
  await import('node:fs/promises').then(({ writeFile }) => writeFile('artifacts/performance-dev.json', JSON.stringify(performanceSamples, null, 2)));
  console.log('Local development navigation timings (not production Core Web Vitals):', JSON.stringify(performanceSamples));
  await page.setViewportSize({ width: 1440, height: 1000 });
  await page.goto(origin);
  await page.emulateMedia({ reducedMotion: 'reduce' });
    assert.equal(await page.locator('.ops-hero-copy').evaluate(el => getComputedStyle(el).animationName), 'none');
    assert.equal(await page.locator('.ops-ticket').evaluate(el => getComputedStyle(el).transform), 'none');
  await page.screenshot({ path: 'artifacts/home-desktop.png', fullPage: true });
  await page.locator('.ops-hero').screenshot({ path: 'artifacts/hero-desktop.png' });
  await page.setViewportSize({ width: 768, height: 1024 });
  await page.screenshot({ path: 'artifacts/home-tablet.png', fullPage: true });
  await page.locator('.ops-hero').screenshot({ path: 'artifacts/hero-tablet.png' });
  await page.setViewportSize({ width: 375, height: 900 });
  await page.screenshot({ path: 'artifacts/home-mobile.png', fullPage: true });
  await page.locator('.ops-hero').screenshot({ path: 'artifacts/hero-mobile.png' });
  assert.deepEqual(accessibilityFailures, [], 'Accessibility violations across tested routes');
  console.log('PASS: route/viewport checks; menu, FAQ, intercepted UI mock form (not backend/CAPTCHA verification), missing-route 404; zero browser exceptions; axe WCAG A/AA checks on selected routes. External requests blocked.');
} finally {
  clearTimeout(deadline);
  await browser?.close();
  await server.stop();
}
