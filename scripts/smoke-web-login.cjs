const assert = require('node:assert/strict');
const { chromium } = require(process.env.PLAYWRIGHT_MODULE || 'playwright');

async function main() {
  const url = new URL('http://127.0.0.1:8093/savemed/');
  const expectedLoginUrl = process.env.SAVEMED_EXPECTED_LOGIN_URL;
  const browser = await chromium.launch({
    executablePath: process.env.CHROME_EXECUTABLE,
  });
  try {
    const context = await browser.newContext({
      viewport: { width: 390, height: 844 },
      serviceWorkers: 'block',
    });
    const attempts = [];
    await context.route('**/*', (route) => {
      const request = route.request();
      const destination = new URL(request.url());
      if (destination.origin === url.origin && request.method() === 'GET') {
        return route.continue();
      }
      if (!request.isNavigationRequest() &&
          destination.pathname === '/api/users/login' && request.method() === 'POST') {
        attempts.push({ url: destination.href, body: request.postData() });
        if (attempts.length === 2) return route.abort('internetdisconnected');
        const unauthorized = attempts.length === 4;
        const supportCode = `qa-browser-503-${attempts.length}`;
        return route.fulfill({
          status: unauthorized ? 401 : 503,
          contentType: 'application/json',
          headers: {
            'access-control-allow-origin': '*',
            'access-control-expose-headers': 'x-request-id',
            'x-request-id': supportCode,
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
    const announcement = page.locator('[aria-live="polite"]');
    const firstError = announcement.filter({ hasText: 'qa-browser-503-1' });
    await firstError
      .first().waitFor({ state: 'attached' });
    assert.equal(attempts.length, 1);
    const login = page.getByRole('button', { name: 'Entrar', exact: true });
    const waitForDismissal = (message) => page.getByText(message, { exact: false })
      .first().waitFor({ state: 'detached' });
    await waitForDismissal('qa-browser-503-1');
    await login.click();
    await announcement.filter({ hasText: 'Verifique sua internet' })
      .first().waitFor({ state: 'attached' });
    assert.equal(attempts.length, 2);
    await waitForDismissal('Verifique sua internet');
    await login.click();
    await announcement.filter({ hasText: 'qa-browser-503-3' })
      .first().waitFor({ state: 'attached' });
    assert.equal(attempts.length, 3);
    await waitForDismissal('qa-browser-503-3');
    await login.click();
    await announcement.filter({ hasText: 'Email ou senha incorretos' })
      .first().waitFor({ state: 'attached' });
    assert.equal(attempts.length, 4);
    assert.equal(await page.getByText(/qa-browser-503-4/).count(), 0);
    assert.ok(attempts[0].body !== null && attempts.every(({ body }) => body === attempts[0].body),
      'Manual retry should preserve the form data');
    if (expectedLoginUrl) {
      assert.ok(attempts.every(({ url }) => url === expectedLoginUrl),
        'Login must target the API configured for this build');
    }
    assert.equal(await page.getByText('internal qa detail').count(), 0);
    console.log('Web login smoke passed: one request per action, preserved fields, accessible support codes.');
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
