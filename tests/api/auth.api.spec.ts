import { test, expect } from '../../src/fixtures';
import { ErrorSchema, LoginResponseSchema, UserSchema } from '../../src/api/schemas';
import { buildUser } from '../../src/data/factories';

test.describe('Users & authentication API', () => {
  test('registers a user without exposing the password', { tag: '@smoke' }, async ({ api }) => {
    const data = buildUser();

    const res = await api.users.register(data);

    expect(res.status()).toBe(201);
    const body = UserSchema.parse(await res.json()); // strict schema: no `password` field allowed
    expect(body).toMatchObject({ name: data.name, email: data.email });
  });

  test('rejects a duplicate email with 409', async ({ api, user }) => {
    const res = await api.users.register(buildUser({ email: user.email }));

    expect(res.status()).toBe(409);
    expect(ErrorSchema.parse(await res.json()).error).toBe('email already registered');
  });

  // Data-driven negative cases: one row per validation rule.
  const invalidPayloads = [
    { case: 'missing name', payload: buildUser({ name: '' }) },
    { case: 'malformed email', payload: buildUser({ email: 'not-an-email' }) },
    { case: 'short password', payload: buildUser({ password: 'Ab1!' }) },
  ];
  for (const { case: name, payload } of invalidPayloads) {
    test(`rejects registration with ${name}`, async ({ api }) => {
      const res = await api.users.register(payload);
      expect(res.status()).toBe(400);
      ErrorSchema.parse(await res.json());
    });
  }

  test('logs in with valid credentials', { tag: '@smoke' }, async ({ api, user }) => {
    const res = await api.auth.login({ email: user.email, password: user.password });

    expect(res.status()).toBe(200);
    const body = LoginResponseSchema.parse(await res.json());
    expect(body.user.email).toBe(user.email);
  });

  test('refuses a wrong password', async ({ api, user }) => {
    const res = await api.auth.login({ email: user.email, password: `${user.password}x` });

    expect(res.status()).toBe(401);
  });
});
