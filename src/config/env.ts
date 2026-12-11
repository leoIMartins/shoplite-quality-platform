/**
 * Single source of truth for environment-dependent values.
 * Everything can be overridden with env vars so the same suite runs locally,
 * in CI against the ephemeral app, or against a deployed environment.
 */
export const env = {
  baseURL: process.env.BASE_URL ?? 'http://localhost:3000',
  isCI: !!process.env.CI,
  standardUser: {
    email: process.env.STANDARD_USER_EMAIL ?? 'standard@shoplite.dev',
    password: process.env.STANDARD_USER_PASSWORD ?? 'Passw0rd!',
  },
} as const;

/** Storage state produced by tests/setup/auth.setup.ts for the seeded read-only user. */
export const STANDARD_USER_STATE = '.auth/standard-user.json';
