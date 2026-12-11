/** Card numbers follow Stripe's test-card conventions. */
export const Cards = {
  approved: '4242424242424242',
  declined: '4000000000000002',
} as const;

/** Seeded catalog in the app under test (app/server.js). */
export const Products = {
  keyboard: { id: 1, name: 'Mechanical Keyboard', price: 8990 },
  mouse: { id: 2, name: 'Wireless Mouse', price: 3490 },
  hub: { id: 3, name: 'USB-C Hub', price: 4590 },
  outOfStock: { id: 6, name: 'Laptop Stand', price: 2990 },
} as const;

export const formatBRL = (cents: number) => `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`;
