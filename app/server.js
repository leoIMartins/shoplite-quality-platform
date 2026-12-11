/**
 * ShopLite — a small, deterministic e-commerce app used as the System Under Test.
 *
 * It exists so the test suite is self-contained: CI boots it in seconds, state is
 * in-memory, and every behaviour the tests rely on is documented here.
 * Not production code — intentionally simple.
 */
const express = require('express');
const crypto = require('node:crypto');
const path = require('node:path');

const PORT = Number(process.env.PORT ?? 3000);
const DECLINED_CARD = '4000000000000002'; // mirrors Stripe's generic-decline test card

const products = [
  { id: 1, name: 'Mechanical Keyboard', price: 8990, stock: 25 },
  { id: 2, name: 'Wireless Mouse', price: 3490, stock: 40 },
  { id: 3, name: 'USB-C Hub', price: 4590, stock: 15 },
  { id: 4, name: '27" Monitor', price: 129900, stock: 8 },
  { id: 5, name: 'Noise-Cancelling Headphones', price: 24990, stock: 12 },
  { id: 6, name: 'Laptop Stand', price: 2990, stock: 0 },
];

const users = new Map(); // email -> user
const sessions = new Map(); // token -> userId
const carts = new Map(); // userId -> [{ productId, quantity }]
const orders = new Map(); // orderId -> order

function createUser({ name, email, password }) {
  const user = { id: crypto.randomUUID(), name, email: email.toLowerCase(), password };
  users.set(user.email, user);
  return user;
}

// Seeded user, used by read-only tests that share an authenticated storage state.
createUser({ name: 'Standard User', email: 'standard@shoplite.dev', password: 'Passw0rd!' });

const publicUser = ({ id, name, email }) => ({ id, name, email });

function cartView(userId) {
  const items = (carts.get(userId) ?? []).map(({ productId, quantity }) => {
    const p = products.find((x) => x.id === productId);
    return { productId, name: p.name, price: p.price, quantity, subtotal: p.price * quantity };
  });
  return { items, total: items.reduce((sum, i) => sum + i.subtotal, 0) };
}

const app = express();
app.use(express.json());

// Small artificial latency makes timing issues visible instead of hiding them.
app.use('/api', (_req, _res, next) => setTimeout(next, Number(process.env.API_DELAY_MS ?? 30)));

app.get('/api/health', (_req, res) => res.json({ status: 'ok' }));

app.post('/api/users', (req, res) => {
  const { name, email, password } = req.body ?? {};
  if (!name || !email || !password) {
    return res.status(400).json({ error: 'name, email and password are required' });
  }
  if (!/^\S+@\S+\.\S+$/.test(email)) return res.status(400).json({ error: 'invalid email' });
  if (String(password).length < 8) {
    return res.status(400).json({ error: 'password must have at least 8 characters' });
  }
  if (users.has(email.toLowerCase())) return res.status(409).json({ error: 'email already registered' });
  return res.status(201).json(publicUser(createUser({ name, email, password })));
});

app.post('/api/auth/login', (req, res) => {
  const { email, password } = req.body ?? {};
  const user = email && users.get(String(email).toLowerCase());
  if (!user || user.password !== password) return res.status(401).json({ error: 'invalid credentials' });
  const token = crypto.randomBytes(24).toString('hex');
  sessions.set(token, user.id);
  return res.json({ token, user: publicUser(user) });
});

app.get('/api/products', (_req, res) => res.json(products));

app.get('/api/products/:id', (req, res) => {
  const product = products.find((p) => p.id === Number(req.params.id));
  return product ? res.json(product) : res.status(404).json({ error: 'product not found' });
});

function requireAuth(req, res, next) {
  const token = (req.get('authorization') ?? '').replace(/^Bearer /, '');
  const userId = sessions.get(token);
  if (!userId) return res.status(401).json({ error: 'unauthorized' });
  req.userId = userId;
  return next();
}

app.get('/api/cart', requireAuth, (req, res) => res.json(cartView(req.userId)));

app.post('/api/cart/items', requireAuth, (req, res) => {
  const productId = Number(req.body?.productId);
  const quantity = Number(req.body?.quantity ?? 1);
  if (!Number.isInteger(quantity) || quantity < 1) {
    return res.status(400).json({ error: 'quantity must be a positive integer' });
  }
  const product = products.find((p) => p.id === productId);
  if (!product) return res.status(404).json({ error: 'product not found' });

  const cart = carts.get(req.userId) ?? [];
  const line = cart.find((i) => i.productId === productId);
  const newQuantity = (line?.quantity ?? 0) + quantity;
  if (newQuantity > product.stock) return res.status(409).json({ error: 'insufficient stock' });

  if (line) line.quantity = newQuantity;
  else cart.push({ productId, quantity });
  carts.set(req.userId, cart);
  return res.status(201).json(cartView(req.userId));
});

app.delete('/api/cart/items/:productId', requireAuth, (req, res) => {
  const cart = (carts.get(req.userId) ?? []).filter((i) => i.productId !== Number(req.params.productId));
  carts.set(req.userId, cart);
  return res.json(cartView(req.userId));
});

app.post('/api/orders', requireAuth, (req, res) => {
  const { shipping, payment } = req.body ?? {};
  const cart = cartView(req.userId);
  if (cart.items.length === 0) return res.status(400).json({ error: 'cart is empty' });
  if (!shipping?.fullName || !shipping?.address || !/^\d{5}-?\d{3}$/.test(shipping?.zip ?? '')) {
    return res.status(400).json({ error: 'invalid shipping details' });
  }
  const card = String(payment?.cardNumber ?? '').replace(/\s/g, '');
  if (!/^\d{16}$/.test(card)) return res.status(400).json({ error: 'invalid card number' });
  if (card === DECLINED_CARD) return res.status(402).json({ error: 'payment declined' });

  const order = {
    id: `ORD-${crypto.randomBytes(4).toString('hex').toUpperCase()}`,
    userId: req.userId,
    items: cart.items,
    total: cart.total,
    status: 'confirmed',
    createdAt: new Date().toISOString(),
  };
  orders.set(order.id, order);
  carts.set(req.userId, []);
  const { userId: _omit, ...body } = order;
  return res.status(201).json(body);
});

app.get('/api/orders/:id', requireAuth, (req, res) => {
  const order = orders.get(req.params.id);
  if (!order || order.userId !== req.userId) return res.status(404).json({ error: 'order not found' });
  const { userId: _omit, ...body } = order;
  return res.json(body);
});

app.use(express.static(path.join(__dirname, 'public')));
app.get('/', (_req, res) => res.redirect('/login.html'));

app.listen(PORT, () => console.log(`ShopLite running on http://localhost:${PORT}`));
