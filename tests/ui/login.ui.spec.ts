import { test, expect } from '../../src/fixtures';

test.describe('Login', () => {
  test('signs in and lands on the catalog', { tag: '@smoke' }, async ({ loginPage, catalogPage, user }) => {
    await loginPage.goto();

    await loginPage.signIn(user.email, user.password);

    await expect(loginPage.page).toHaveURL(/catalog\.html$/);
    await catalogPage.expectLoaded();
  });

  test('shows an error for invalid credentials', async ({ loginPage, user }) => {
    await loginPage.goto();

    await loginPage.signIn(user.email, 'wrong-password');

    await expect(loginPage.error).toHaveText('Invalid email or password');
    await expect(loginPage.page).toHaveURL(/login\.html$/);
  });

  test('redirects anonymous visitors to login', async ({ page }) => {
    await page.goto('/cart.html');
    await expect(page).toHaveURL(/login\.html$/);
  });
});
