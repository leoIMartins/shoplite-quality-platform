import { test, expect } from '../../src/fixtures';
import { Cards, Products, formatBRL } from '../../src/data/constants';
import { buildShipping } from '../../src/data/factories';

test.describe('Checkout', () => {
  test(
    'completes a purchase and shows the confirmation',
    { tag: '@smoke' },
    async ({ ui, actions, userApi }) => {
      const { total } = await actions.fillCart([{ id: Products.keyboard.id }, { id: Products.hub.id }]);
      await ui.checkout.goto();

      await ui.checkout.placeOrder(buildShipping(), Cards.approved);

      await ui.order.expectLoaded();
      await expect(ui.order.total).toHaveText(formatBRL(total));
      // Cross-check the UI against the backend, not just the screen.
      const orderId = (await ui.order.orderId.textContent()) ?? '';
      const order = await (await userApi.orders.byId(orderId)).json();
      expect(order.total).toBe(total);
    },
  );

  test('shows a friendly message when the card is declined', async ({ ui, actions }) => {
    await actions.fillCart([{ id: Products.mouse.id }]);
    await ui.checkout.goto();

    await ui.checkout.placeOrder(buildShipping(), Cards.declined);

    await expect(ui.checkout.error).toHaveText('Your card was declined. Try another card.');
    await expect(ui.page).toHaveURL(/checkout\.html$/);
  });

  test('asks the user to review invalid details', async ({ ui, actions }) => {
    await actions.fillCart([{ id: Products.mouse.id }]);
    await ui.checkout.goto();

    await ui.checkout.placeOrder(buildShipping({ zip: '123' }), Cards.approved);

    await expect(ui.checkout.error).toHaveText('Please review your details.');
  });
});
