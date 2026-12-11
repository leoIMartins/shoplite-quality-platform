// Shared helpers for ShopLite pages (vanilla JS, no build step).
const ShopLite = {
  token: () => localStorage.getItem('token'),

  async api(path, { method = 'GET', body } = {}) {
    const res = await fetch(`/api${path}`, {
      method,
      headers: {
        'Content-Type': 'application/json',
        ...(ShopLite.token() ? { Authorization: `Bearer ${ShopLite.token()}` } : {}),
      },
      body: body ? JSON.stringify(body) : undefined,
    });
    if (res.status === 401 && path !== '/auth/login') {
      localStorage.removeItem('token');
      location.href = '/login.html';
    }
    const data = await res.json().catch(() => ({}));
    return { ok: res.ok, status: res.status, data };
  },

  requireLogin() {
    if (!ShopLite.token()) location.href = '/login.html';
  },

  money: (cents) => `R$ ${(cents / 100).toFixed(2).replace('.', ',')}`,

  async refreshCartCount() {
    const badge = document.querySelector('[data-testid="cart-count"]');
    if (!badge) return;
    const { data } = await ShopLite.api('/cart');
    badge.textContent = String((data.items ?? []).reduce((n, i) => n + i.quantity, 0));
  },

  logout() {
    localStorage.removeItem('token');
    location.href = '/login.html';
  },
};
