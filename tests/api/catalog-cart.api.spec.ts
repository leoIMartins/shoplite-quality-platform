import { test, expect } from '../../src/fixtures';
import { CartSchema, ErrorSchema, ProductListSchema, ProductSchema } from '../../src/api/schemas';
import { Products } from '../../src/data/constants';

test.describe('Products API', () => {
  test('lists the catalog following the product contract', { tag: '@smoke' }, async ({ api }) => {
    const res = await api.products.list();

    expect(res.status()).toBe(200);
    const products = ProductListSchema.parse(await res.json());
    expect(new Set(products.map((p) => p.id)).size, 'product ids are unique').toBe(products.length);
  });

  test('returns a single product by id', async ({ api }) => {
    const res = await api.products.byId(Products.keyboard.id);

    expect(res.status()).toBe(200);
    expect(ProductSchema.parse(await res.json())).toMatchObject(Products.keyboard);
  });

  test('returns 404 for an unknown product', async ({ api }) => {
    const res = await api.products.byId(999_999);
    expect(res.status()).toBe(404);
  });
});

test.describe('Cart API', () => {
  test('requires authentication', async ({ api }) => {
    const res = await api.cart.view();

    expect(res.status()).toBe(401);
    ErrorSchema.parse(await res.json());
  });

  test('a new user starts with an empty cart', async ({ userApi }) => {
    const cart = CartSchema.parse(await (await userApi.cart.view()).json());
    expect(cart).toEqual({ items: [], total: 0 });
  });

  test('accumulates quantities and computes the total', { tag: '@smoke' }, async ({ userApi }) => {
    await userApi.cart.addItem(Products.keyboard.id, 1);
    await userApi.cart.addItem(Products.mouse.id, 2);
    const res = await userApi.cart.addItem(Products.keyboard.id, 1);

    expect(res.status()).toBe(201);
    const cart = CartSchema.parse(await res.json());
    expect(cart.items).toHaveLength(2);
    expect(cart.items.find((i) => i.productId === Products.keyboard.id)?.quantity).toBe(2);
    expect(cart.total).toBe(2 * Products.keyboard.price + 2 * Products.mouse.price);
  });

  test('blocks adding an out-of-stock product', async ({ userApi }) => {
    const res = await userApi.cart.addItem(Products.outOfStock.id);

    expect(res.status()).toBe(409);
    expect(ErrorSchema.parse(await res.json()).error).toBe('insufficient stock');
  });

  for (const quantity of [0, -1, 1.5]) {
    test(`rejects invalid quantity ${quantity}`, async ({ userApi }) => {
      const res = await userApi.cart.addItem(Products.keyboard.id, quantity);
      expect(res.status()).toBe(400);
    });
  }

  test('removes an item', async ({ userApi, actions }) => {
    await actions.fillCart([{ id: Products.keyboard.id }, { id: Products.hub.id }]);

    const res = await userApi.cart.removeItem(Products.keyboard.id);

    const cart = CartSchema.parse(await res.json());
    expect(cart.items.map((i) => i.productId)).toEqual([Products.hub.id]);
    expect(cart.total).toBe(Products.hub.price);
  });
});
