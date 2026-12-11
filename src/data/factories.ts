import { faker } from '@faker-js/faker';
import type { NewUser, Shipping } from '../api/clients';

/**
 * Test data builders. Each call returns unique, valid data; tests override only
 * the fields that matter to them, which keeps intent visible:
 *   buildUser({ password: 'short' })  // clearly a negative test about password
 */
export function buildUser(overrides: Partial<NewUser> = {}): NewUser {
  const name = faker.person.fullName();
  return {
    name,
    email: `qa.${faker.string.alphanumeric(10).toLowerCase()}@shoplite.test`,
    password: `Qa!${faker.string.alphanumeric(12)}`,
    ...overrides,
  };
}

export function buildShipping(overrides: Partial<Shipping> = {}): Shipping {
  return {
    fullName: faker.person.fullName(),
    address: faker.location.streetAddress(),
    zip: faker.helpers.replaceSymbols('#####-###'),
    ...overrides,
  };
}
