import { test, expect } from '../../src/fixtures';
import { STANDARD_USER_STATE } from '../../src/config/env';
import { Products, formatBRL } from '../../src/data/constants';

// Read-only checks: reuse the session saved by tests/setup/auth.setup.ts — no login per test.
test.use({ storageState: STANDARD_USER_STATE });

test.describe('Catalog (read-only, shared session)', () => {
  test.beforeEach(async ({ catalogPage }) => {
    await catalogPage.goto();
  });

  test('shows every product from the API', async ({ catalogPage, api }) => {
    const products = await (await api.products.list()).json();
    await expect(catalogPage.products).toHaveCount(products.length);
  });

  test('formats prices in BRL', async ({ catalogPage }) => {
    await expect(catalogPage.product(Products.keyboard.name).getByTestId('product-price')).toHaveText(
      formatBRL(Products.keyboard.price),
    );
  });

  test('disables add-to-cart for out-of-stock products', async ({ catalogPage }) => {
    const button = catalogPage.product(Products.outOfStock.name).getByTestId('add-to-cart');
    await expect(button).toBeDisabled();
    await expect(button).toHaveText('Out of stock');
  });
});
