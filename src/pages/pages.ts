import { expect, type Locator, type Page } from '@playwright/test';

/**
 * Page Objects model *what the user can see and do* on each screen.
 * They expose locators and user intents; business assertions stay in the tests.
 * Preconditions (login, cart contents) are NOT done here — see src/actions.
 */
abstract class BasePage {
  protected abstract readonly path: string;

  constructor(readonly page: Page) {}

  async goto() {
    await this.page.goto(this.path);
    await this.expectLoaded();
  }

  abstract expectLoaded(): Promise<void>;
}

export class LoginPage extends BasePage {
  protected readonly path = '/login.html';
  readonly email = this.page.getByTestId('login-email');
  readonly password = this.page.getByTestId('login-password');
  readonly submit = this.page.getByTestId('login-submit');
  readonly error = this.page.getByTestId('login-error');

  async expectLoaded() {
    await expect(this.submit).toBeVisible();
  }

  async signIn(email: string, password: string) {
    await this.email.fill(email);
    await this.password.fill(password);
    await this.submit.click();
  }
}

export class CatalogPage extends BasePage {
  protected readonly path = '/catalog.html';
  readonly products = this.page.getByTestId('product-card');
  readonly cartCount = this.page.getByTestId('cart-count');
  readonly cartLink = this.page.getByTestId('cart-link');

  async expectLoaded() {
    await expect(this.products.first()).toBeVisible();
  }

  product(name: string): Locator {
    return this.products.filter({
      has: this.page.getByTestId('product-name').getByText(name, { exact: true }),
    });
  }

  async addToCart(name: string) {
    const before = Number(await this.cartCount.textContent());
    await this.product(name).getByTestId('add-to-cart').click();
    // Wait for the UI to reflect the change instead of sleeping.
    await expect(this.cartCount).toHaveText(String(before + 1));
  }
}

export class CartPage extends BasePage {
  protected readonly path = '/cart.html';
  readonly items = this.page.getByTestId('cart-item');
  readonly total = this.page.getByTestId('cart-total');
  readonly emptyState = this.page.getByTestId('cart-empty');
  readonly checkoutButton = this.page.getByTestId('go-to-checkout');

  async expectLoaded() {
    await expect(this.page.getByRole('heading', { name: 'Your cart' })).toBeVisible();
  }

  item(name: string): Locator {
    return this.items.filter({ hasText: name });
  }

  async remove(name: string) {
    await this.item(name).getByTestId('remove-item').click();
  }
}

export class CheckoutPage extends BasePage {
  protected readonly path = '/checkout.html';
  readonly fullName = this.page.getByTestId('shipping-name');
  readonly address = this.page.getByTestId('shipping-address');
  readonly zip = this.page.getByTestId('shipping-zip');
  readonly cardNumber = this.page.getByTestId('card-number');
  readonly placeOrderButton = this.page.getByTestId('place-order');
  readonly error = this.page.getByTestId('checkout-error');

  async expectLoaded() {
    await expect(this.placeOrderButton).toBeVisible();
  }

  async placeOrder(shipping: { fullName: string; address: string; zip: string }, card: string) {
    await this.fullName.fill(shipping.fullName);
    await this.address.fill(shipping.address);
    await this.zip.fill(shipping.zip);
    await this.cardNumber.fill(card);
    await this.placeOrderButton.click();
  }
}

export class OrderConfirmationPage extends BasePage {
  protected readonly path = '/order.html';
  readonly orderId = this.page.getByTestId('order-id');
  readonly status = this.page.getByTestId('order-status');
  readonly total = this.page.getByTestId('order-total');

  async expectLoaded() {
    await expect(this.page).toHaveURL(/\/order\.html\?id=ORD-/);
    await expect(this.status).toHaveText('confirmed');
  }
}
