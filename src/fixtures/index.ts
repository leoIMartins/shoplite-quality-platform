import { test as base, expect, type Page } from '@playwright/test';
import { AppActions } from '../actions/appActions';
import { ShopApi, type NewUser } from '../api/clients';
import { LoginResponseSchema } from '../api/schemas';
import { buildUser } from '../data/factories';
import { CartPage, CatalogPage, CheckoutPage, LoginPage, OrderConfirmationPage } from '../pages/pages';

export type TestUser = NewUser & { token: string };

/** Page objects bound to a page that is already signed in as the test's `user`. */
export interface SignedInUi {
  page: Page;
  catalog: CatalogPage;
  cart: CartPage;
  checkout: CheckoutPage;
  order: OrderConfirmationPage;
}

type Fixtures = {
  /** Unauthenticated API facade. */
  api: ShopApi;
  /** A brand-new user per test: no shared state, safe to run fully parallel (docs/adr/0002). */
  user: TestUser;
  /** API facade authenticated as `user`. */
  userApi: ShopApi;
  /** State-setting shortcuts that bypass the UI, acting as `user` (docs/adr/0001). */
  actions: AppActions;
  /** UI already signed in as `user`. */
  ui: SignedInUi;
  /** Anonymous page objects, for login tests and storage-state tests. */
  loginPage: LoginPage;
  catalogPage: CatalogPage;
};

export const test = base.extend<Fixtures>({
  api: async ({ request }, use) => {
    await use(new ShopApi(request));
  },

  user: async ({ api }, use) => {
    const data = buildUser();
    expect((await api.users.register(data)).status(), 'registering test user').toBe(201);
    const login = await api.auth.login({ email: data.email, password: data.password });
    const { token } = LoginResponseSchema.parse(await login.json());
    await use({ ...data, token });
  },

  userApi: async ({ api, user }, use) => {
    await use(api.as(user.token));
  },

  actions: async ({ userApi }, use) => {
    await use(new AppActions(userApi));
  },

  ui: async ({ page, actions, user }, use) => {
    await actions.signIn(page, user.token);
    await use({
      page,
      catalog: new CatalogPage(page),
      cart: new CartPage(page),
      checkout: new CheckoutPage(page),
      order: new OrderConfirmationPage(page),
    });
  },

  loginPage: async ({ page }, use) => use(new LoginPage(page)),
  catalogPage: async ({ page }, use) => use(new CatalogPage(page)),
});

export { expect };
