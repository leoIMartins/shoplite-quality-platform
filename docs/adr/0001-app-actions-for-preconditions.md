# ADR 0001 — Reach preconditions through the API (App Actions), test behaviour through the UI

- **Status:** accepted
- **Date:** 2026-12

## Context

A classic Page Object suite builds every precondition through the UI: to test checkout, it logs in,
browses the catalog, adds items, opens the cart, and only then reaches the screen under test.

That creates three problems:

1. **Cascading failures.** A broken login button fails every checkout, cart and order test. The report
   shows 40 red tests for one bug, and the real signal is buried.
2. **Slowness.** Most of the run time is spent on steps that other specs already cover.
3. **Flakiness.** Every extra UI step is one more chance for a timing issue.

## Decision

- **Page Objects** (`src/pages`) model what the user sees and does on _one_ screen. They do not
  navigate across screens to build state.
- **App Actions** (`src/actions`) put the app into the required state through the API: sign the user
  in by injecting a session, fill the cart, etc.
- Each UI spec exercises the UI **only for the behaviour it is about.** The checkout spec fills the cart
  via API and then drives the checkout form; the cart spec is the one that adds items through the UI.

## Consequences

- A failing login breaks the login spec, not the whole suite.
- UI specs are short and read like the acceptance criteria they verify.
- We need a reliable API for test setup. Here it is the product API itself; in other systems this can
  be a dedicated test-data endpoint, guarded so it never ships to production.
- Coverage of the "full journey" is kept on purpose in a small number of `@smoke` tests.
