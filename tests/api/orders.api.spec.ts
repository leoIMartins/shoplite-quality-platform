import { test, expect } from '../../src/fixtures';
import { CartSchema, ErrorSchema, OrderSchema } from '../../src/api/schemas';
import { Cards, Products } from '../../src/data/constants';
import { buildShipping, buildUser } from '../../src/data/factories';

test.describe('Orders API', () => {
  test('places an order and empties the cart', { tag: '@smoke' }, async ({ userApi, actions }) => {
    const { total } = await actions.fillCart([
      { id: Products.keyboard.id },
      { id: Products.mouse.id, quantity: 3 },
    ]);

    const res = await userApi.orders.place(buildShipping(), Cards.approved);

    expect(res.status()).toBe(201);
    const order = OrderSchema.parse(await res.json());
    expect(order.total).toBe(total);
    const cart = CartSchema.parse(await (await userApi.cart.view()).json());
    expect(cart.items, 'cart is cleared after a successful order').toHaveLength(0);
  });

  test('keeps the cart when the payment is declined', async ({ userApi, actions }) => {
    await actions.fillCart([{ id: Products.hub.id }]);

    const res = await userApi.orders.place(buildShipping(), Cards.declined);

    expect(res.status()).toBe(402);
    expect(ErrorSchema.parse(await res.json()).error).toBe('payment declined');
    const cart = CartSchema.parse(await (await userApi.cart.view()).json());
    expect(cart.items, 'user can retry with another card').toHaveLength(1);
  });

  test('rejects checkout with an empty cart', async ({ userApi }) => {
    const res = await userApi.orders.place(buildShipping(), Cards.approved);
    expect(res.status()).toBe(400);
  });

  const invalidShipping = [
    { case: 'missing address', shipping: buildShipping({ address: '' }) },
    { case: 'malformed ZIP', shipping: buildShipping({ zip: '123' }) },
  ];
  for (const { case: name, shipping } of invalidShipping) {
    test(`rejects shipping with ${name}`, async ({ userApi, actions }) => {
      await actions.fillCart([{ id: Products.keyboard.id }]);
      const res = await userApi.orders.place(shipping, Cards.approved);
      expect(res.status()).toBe(400);
    });
  }

  test('does not let a user read another user’s order', async ({ api, userApi, actions }) => {
    await actions.fillCart([{ id: Products.keyboard.id }]);
    const order = OrderSchema.parse(
      await (await userApi.orders.place(buildShipping(), Cards.approved)).json(),
    );

    // A second, independent user tries to fetch the first user's order.
    const intruder = buildUser({ name: 'Intruder' });
    await api.users.register(intruder);
    const { token } = await (await api.auth.login(intruder)).json();
    const res = await api.as(token).orders.byId(order.id);

    expect(res.status(), 'orders are scoped to their owner').toBe(404);
  });
});
