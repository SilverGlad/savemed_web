const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const url = new URL('http://127.0.0.1:8093/savemed/');
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_EXECUTABLE,
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      serviceWorkers: 'block',
    });
    let requests = 0;
    await context.route('**/*', (route) => {
      const request = route.request();
      const destination = new URL(request.url());
      if (destination.origin === url.origin && request.method() === 'GET') {
        return route.continue();
      }
      if (!request.isNavigationRequest() &&
          destination.pathname === '/api/users/login' && request.method() === 'POST') {
        requests++;
        return route.fulfill({
          status: 503,
          contentType: 'application/json',
          headers: {
            'access-control-allow-origin': '*',
            'access-control-expose-headers': 'x-request-id',
            'x-request-id': 'qa-browser-503',
          },
          body: JSON.stringify({ error: 'internal qa detail' }),
        });
      }
      return route.abort();
    });

    const page = await context.newPage();
    await page.goto(url.href);
    await page.locator('flt-semantics-placeholder').dispatchEvent('click');
    await page.getByRole('textbox', { name: 'Email', exact: true }).click();
    await page.keyboard.type('qa@example.invalid');
    await page.keyboard.press('Tab');
    await page.keyboard.type('local-test-password');
    await page.keyboard.press('Enter');
    await page.locator('[aria-live="polite"]').filter({ hasText: 'qa-browser-503' })
      .first().waitFor({ state: 'attached' });
    assert.equal(requests, 1);
    assert.equal(await page.getByText('internal qa detail').count(), 0);
    console.log('Web login smoke passed: one request and accessible support code.');
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
