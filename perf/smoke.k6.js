/**
 * Performance smoke test — runs in CI on every pull request and push to main.
 * Goal: catch performance regressions early, not to benchmark capacity.
 * The thresholds ARE the test: if any is crossed, k6 exits non-zero and CI fails.
 */
import http from 'k6/http';
import { check, group, sleep } from 'k6';

const BASE_URL = __ENV.BASE_URL || 'http://localhost:3000';
const JSON_HEADERS = { 'Content-Type': 'application/json' };

export const options = {
  scenarios: {
    browse_and_buy: {
      executor: 'ramping-vus',
      stages: [
        { duration: '10s', target: 10 },
        { duration: '20s', target: 10 },
        { duration: '5s', target: 0 },
      ],
    },
  },
  thresholds: {
    http_req_failed: ['rate<0.01'],
    http_req_duration: ['p(95)<300'],
    'http_req_duration{endpoint:products}': ['p(95)<200'],
    'http_req_duration{endpoint:checkout}': ['p(95)<400'],
    checks: ['rate>0.99'],
  },
};

export default function () {
  const email = `perf.${__VU}.${__ITER}.${Date.now()}@shoplite.test`;
  const password = 'Perf!Passw0rd';

  const token = group('auth', () => {
    http.post(`${BASE_URL}/api/users`, JSON.stringify({ name: 'Perf User', email, password }), {
      headers: JSON_HEADERS,
    });
    const res = http.post(`${BASE_URL}/api/auth/login`, JSON.stringify({ email, password }), {
      headers: JSON_HEADERS,
    });
    check(res, { 'login 200': (r) => r.status === 200 });
    return res.json('token');
  });

  const authHeaders = { ...JSON_HEADERS, Authorization: `Bearer ${token}` };

  group('browse', () => {
    const res = http.get(`${BASE_URL}/api/products`, { tags: { endpoint: 'products' } });
    check(res, { 'products 200': (r) => r.status === 200 });
  });

  sleep(1); // think time

  group('buy', () => {
    const add = http.post(`${BASE_URL}/api/cart/items`, JSON.stringify({ productId: 2, quantity: 1 }), {
      headers: authHeaders,
    });
    check(add, { 'add to cart 201': (r) => r.status === 201 });

    const order = http.post(
      `${BASE_URL}/api/orders`,
      JSON.stringify({
        shipping: { fullName: 'Perf User', address: 'Rua Teste, 100', zip: '01001-000' },
        payment: { cardNumber: '4242424242424242' },
      }),
      { headers: authHeaders, tags: { endpoint: 'checkout' } },
    );
    check(order, { 'order 201': (r) => r.status === 201 });
  });

  sleep(1);
}
