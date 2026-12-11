import type { APIRequestContext } from '@playwright/test';
import { ApiClient } from './ApiClient';

export interface Credentials {
  email: string;
  password: string;
}

export interface NewUser extends Credentials {
  name: string;
}

export interface Shipping {
  fullName: string;
  address: string;
  zip: string;
}

export class UsersApi extends ApiClient {
  register(user: Partial<NewUser>) {
    return this.post('/api/users', user);
  }
}

export class AuthApi extends ApiClient {
  login(credentials: Partial<Credentials>) {
    return this.post('/api/auth/login', credentials);
  }
}

export class ProductsApi extends ApiClient {
  list() {
    return this.get('/api/products');
  }

  byId(id: number) {
    return this.get(`/api/products/${id}`);
  }
}

export class CartApi extends ApiClient {
  view() {
    return this.get('/api/cart');
  }

  addItem(productId: number, quantity = 1) {
    return this.post('/api/cart/items', { productId, quantity });
  }

  removeItem(productId: number) {
    return this.delete(`/api/cart/items/${productId}`);
  }
}

export class OrdersApi extends ApiClient {
  place(shipping: Partial<Shipping>, cardNumber: string) {
    return this.post('/api/orders', { shipping, payment: { cardNumber } });
  }

  byId(id: string) {
    return this.get(`/api/orders/${encodeURIComponent(id)}`);
  }
}

/** Facade so tests read as `api.cart.addItem(...)` instead of wiring clients by hand. */
export class ShopApi {
  readonly users: UsersApi;
  readonly auth: AuthApi;
  readonly products: ProductsApi;
  readonly cart: CartApi;
  readonly orders: OrdersApi;

  constructor(
    private readonly request: APIRequestContext,
    token?: string,
  ) {
    this.users = new UsersApi(request, token);
    this.auth = new AuthApi(request, token);
    this.products = new ProductsApi(request, token);
    this.cart = new CartApi(request, token);
    this.orders = new OrdersApi(request, token);
  }

  /** Returns a new facade authenticated with the given token. */
  as(token: string): ShopApi {
    return new ShopApi(this.request, token);
  }
}
