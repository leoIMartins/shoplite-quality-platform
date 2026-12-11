# Flaky test policy

A flaky test is worse than no test: it teaches the team to ignore red builds.

## Rules

1. **Retries are a detector, not a fix.** CI retries failed tests up to 2 times. A test that passes on
   retry is reported as _flaky_ in the HTML report and must be investigated.
2. **Quarantine instead of deleting or skipping.** Tag the test with `@quarantine` and link an issue:

   ```ts
   test(
     'applies coupon at checkout',
     {
       tag: '@quarantine',
       annotation: { type: 'issue', description: 'https://github.com/<owner>/<repo>/issues/42' },
     },
     async ({ ui }) => {
       /* ... */
     },
   );
   ```

   Quarantined tests are excluded from the blocking run and keep running in the non-blocking
   `quarantine` CI job, so we still see when they become stable again.

3. **A quarantine has a deadline.** Fix or delete within two weeks; quarantine is not a graveyard.
4. **Prevent the usual causes** (enforced by lint and review):
   - no `waitForTimeout` — wait for a state (`toHaveText`, `toBeVisible`, a network response);
   - no `force: true` — if the element is not clickable, that is a finding;
   - no shared mutable data between tests (see ADR 0002);
   - locators by `data-testid` or role, never by CSS structure.

## Investigating

- Download the `playwright-report` artifact and open the **trace** of the failed attempt
  (`trace: 'on-first-retry'`).
- Re-run locally many times to reproduce: `npx playwright test <file> --repeat-each=20 --workers=4`.
