import { expect, type Page } from '@playwright/test';
import type { ShopApi } from '../api/clients';

/**
 * App Actions: reach the state a test needs through the API, not the UI.
 *
 * A checkout test should not fail because the login screen broke — the login
 * tests cover that. Setting state via API keeps each UI test focused on one
 * screen, and makes the suite several times faster. See docs/adr/0001.
 */
export class AppActions {
  constructor(private readonly api: ShopApi) {}

  /** Injects a session token before any page script runs (same as a real login). */
  async signIn(page: Page, token: string) {
    await page.addInitScript((t) => window.localStorage.setItem('token', t), token);
  }

  /** Fills the user's cart directly through the API. */
  async fillCart(items: Array<{ id: number; quantity?: number }>) {
    for (const { id, quantity = 1 } of items) {
      const res = await this.api.cart.addItem(id, quantity);
      expect(res.status(), `seeding product ${id} into cart`).toBe(201);
    }
    const cart = await this.api.cart.view();
    return (await cart.json()) as { total: number };
  }
}
