import { test, expect } from '../../src/fixtures';
import { Products, formatBRL } from '../../src/data/constants';

test.describe('Cart', () => {
  test('adding from the catalog updates the badge and the cart', { tag: '@smoke' }, async ({ ui }) => {
    await ui.catalog.goto();

    await ui.catalog.addToCart(Products.keyboard.name);
    await ui.catalog.addToCart(Products.keyboard.name);
    await ui.catalog.cartLink.click();

    await ui.cart.expectLoaded();
    await expect(ui.cart.item(Products.keyboard.name).getByTestId('cart-item-quantity')).toHaveText('2');
    await expect(ui.cart.total).toHaveText(formatBRL(2 * Products.keyboard.price));
  });

  test('removing the last item shows the empty state', async ({ ui, actions }) => {
    // Precondition via API (App Action) — this test is about removing, not adding.
    await actions.fillCart([{ id: Products.mouse.id }]);
    await ui.cart.goto();

    await ui.cart.remove(Products.mouse.name);

    await expect(ui.cart.items).toHaveCount(0);
    await expect(ui.cart.emptyState).toBeVisible();
    await expect(ui.cart.checkoutButton).toBeDisabled();
  });
});
