import { test as setup, expect } from '@playwright/test';
import { env, STANDARD_USER_STATE } from '../../src/config/env';
import { LoginPage } from '../../src/pages/pages';

/**
 * Signs in once through the real UI and saves the browser storage state.
 * Read-only specs reuse it via `test.use({ storageState })`, so they skip login entirely.
 * Specs that change data use a fresh user per test instead (see docs/adr/0002).
 */
setup('authenticate standard user', async ({ page }) => {
  const login = new LoginPage(page);
  await login.goto();
  await login.signIn(env.standardUser.email, env.standardUser.password);
  await expect(page).toHaveURL(/catalog/);
  await page.context().storageState({ path: STANDARD_USER_STATE });
});
