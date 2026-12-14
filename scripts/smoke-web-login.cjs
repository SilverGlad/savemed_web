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
    const recoveryUrls = [];
    let recoveryRequests = 0;
    let resetRequests = 0;
    await context.route('**/*', (route) => {
      const request = route.request();
      const destination = new URL(request.url());
      if (destination.origin === url.origin && request.method() === 'GET') {
        return route.continue();
      }
      if (request.method() === 'POST' && !request.isNavigationRequest()) {
        const path = destination.pathname;
        if (path === '/api/users/forgot-password' || path === '/api/users/reset-password') {
          recoveryUrls.push(destination.href);
          const reset = path.endsWith('/reset-password');
          if (reset) resetRequests++;
          else recoveryRequests++;
          return route.fulfill({
            status: reset ? 400 : 200,
            contentType: 'application/json; charset=utf-8',
            headers: { 'access-control-allow-origin': '*' },
            body: JSON.stringify(reset
              ? { error: 'Código inválido ou expirado' }
              : { message: 'Código enviado' }),
          });
        }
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

    if (process.env.SAVEMED_SMOKE_RECOVERY !== '1') return;
    await waitForDismissal('Email ou senha incorretos');
    await page.getByRole('button', { name: 'Esqueci minha senha' }).click();
    const recovery = page;
    await recovery.getByRole('button', { name: 'Enviar código' }).click();
    for (const [label, value] of [
      ['Código', '123456'], ['Nova senha', 'local-test-password'],
      ['Confirmar nova senha', 'local-test-password'],
    ]) {
      const field = recovery.getByRole('textbox', { name: label, exact: true });
      await field.click();
      await field.press('ControlOrMeta+a');
      await page.keyboard.insertText(value);
      const length = await page.evaluate(() => document.activeElement?.value?.length);
      assert.equal(length, value.length, `Unexpected active input length for ${label}`);
    }
    const resetResponse = page.waitForResponse((response) =>
      new URL(response.url()).pathname === '/api/users/reset-password' &&
      response.status() === 400, { timeout: 8000 });
    try {
      await Promise.all([
        resetResponse,
        recovery.getByRole('button', { name: 'Redefinir senha' }).click(),
      ]);
    } catch (error) {
      const messages = await page.getByText(/Informe|Confirme|não confere|caracteres|expirado/).allTextContents();
      console.error('Recovery validation:', messages.filter((message) => message.length < 120));
      throw error;
    }
    assert.equal(resetRequests, 1, 'Reset must reach the intercepted endpoint');
    const resetError = recovery.getByText('Código inválido ou expirado');
    await resetError.first().waitFor({ state: 'attached' });
    await recovery.getByRole('button', { name: 'Reenviar código' }).click();
    await resetError.first().waitFor({ state: 'detached' });
    assert.equal(recoveryRequests, 2);
    if (expectedLoginUrl) {
      const forgotUrl = new URL('forgot-password', expectedLoginUrl).href;
      const resetUrl = new URL('reset-password', expectedLoginUrl).href;
      assert.deepEqual(recoveryUrls, [forgotUrl, resetUrl, forgotUrl]);
    }
    await recovery.getByRole('button', { name: 'Redefinir senha' }).click();
    await recovery.getByText('Informe o código de 6 dígitos.').first()
      .waitFor({ state: 'attached', timeout: 5000 });
    assert.equal(resetRequests, 1, 'Resending must prevent submission of the previous code');
    console.log('Web recovery smoke passed: expired code displayed and resend accepted.');
  } finally {
    await browser.close();
  }
}

main().catch((error) => {
  console.error(error.message);
  process.exitCode = 1;
});
