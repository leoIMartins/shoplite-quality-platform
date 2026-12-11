# ADR 0002 — Every test that writes data owns its data

- **Status:** accepted
- **Date:** 2026-12

## Context

Shared test users are the most common source of flaky suites: two parallel tests add to the same cart,
one test leaves state that breaks the next, and the order of execution starts to matter.

## Decision

Two kinds of tests, two strategies:

| Test type                            | Strategy                                                                                                      | Where                         |
| ------------------------------------ | ------------------------------------------------------------------------------------------------------------- | ----------------------------- |
| Changes data (cart, orders, account) | A **new user per test**, created via API by the `user` fixture with unique data from `src/data/factories.ts`  | most specs                    |
| Only reads data (catalog)            | A **shared session** for a seeded user, created once by the `setup` project and reused through `storageState` | `tests/ui/catalog.ui.spec.ts` |

Rules:

- No test depends on another test having run.
- No test cleans up after another test — isolation makes cleanup unnecessary.
- Factories generate valid data; a test overrides only the field it is about
  (`buildUser({ password: 'short' })`), so the intent of each negative test is visible.

## Consequences

- The suite runs with `fullyParallel: true` and can be sharded across CI machines in any order.
- Creating a user costs two extra API calls per test (register + login) — a cheap price for determinism.
- Read-only tests skip login entirely, which shows _when_ sharing state is safe.
