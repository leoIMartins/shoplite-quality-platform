# ShopLite Quality Platform

[![CI](https://github.com/leoIMartins/shoplite-quality-platform/actions/workflows/ci.yml/badge.svg)](https://github.com/leoIMartins/shoplite-quality-platform/actions/workflows/ci.yml)
[![Nightly cross-browser](https://github.com/leoIMartins/shoplite-quality-platform/actions/workflows/nightly.yml/badge.svg)](https://github.com/leoIMartins/shoplite-quality-platform/actions/workflows/nightly.yml)
[![Test report](https://img.shields.io/badge/report-GitHub%20Pages-2f6fed)](https://leoimartins.github.io/shoplite-quality-platform/)

An end-to-end test platform for a small e-commerce app: **UI, API, contract and performance tests**
in one TypeScript codebase, running in a **sharded GitHub Actions pipeline** with merged reports
published on every push.

It is built the way I would set up quality engineering for a real product team: tests that are fast,
isolated, readable as acceptance criteria, and that fail for one reason only.

## Highlights

- **Playwright + TypeScript (strict)** — UI and API tests share fixtures, data builders and clients.
- **App Actions + Page Objects** — preconditions go through the API, so each UI test exercises only the
  behaviour it is about ([ADR 0001](docs/adr/0001-app-actions-for-preconditions.md)).
- **Isolated data, fully parallel** — every test that writes data gets its own user; read-only tests
  share a stored session ([ADR 0002](docs/adr/0002-isolated-test-data.md)).
- **Response contracts with Zod** — strict schemas catch renamed fields, type changes and leaked data
  (e.g. a `password` in a user payload) even when the status code is right.
- **Security-minded API checks** — authentication required, and users cannot read each other's orders.
- **k6 performance smoke** — thresholds on p95 latency and error rate fail the build on regression.
- **CI that scales** — lint/types/format gate → API tests + 4 UI shards in parallel → merged HTML report
  on GitHub Pages; nightly Chromium/Firefox/WebKit run; non-blocking quarantine job for flaky tests
  ([policy](docs/flaky-tests.md)).

## Architecture

```mermaid
flowchart LR
  subgraph Tests
    UI[tests/ui] --> FX
    API[tests/api] --> FX
  end
  FX[fixtures<br/>user · api · ui · actions] --> PO[Page Objects<br/>src/pages]
  FX --> AA[App Actions<br/>src/actions]
  FX --> CL[API clients<br/>src/api]
  FX --> DF[Data factories<br/>src/data]
  AA --> CL
  CL --> SC[Zod contracts<br/>src/api/schemas.ts]
  PO -- browser --> APP[(ShopLite<br/>app/)]
  CL -- HTTP --> APP
  K6[perf/smoke.k6.js] -- load --> APP
```

| Layer          | Responsibility                                                        | Does **not**                            |
| -------------- | --------------------------------------------------------------------- | --------------------------------------- |
| `tests/`       | Describe behaviour; hold the assertions                               | Build state through the UI              |
| `src/fixtures` | Wire everything per test: fresh user, authenticated API, signed-in UI | Contain assertions about the product    |
| `src/pages`    | Locators and user intents for one screen                              | Navigate across screens to set up state |
| `src/actions`  | Put the app in a given state via API                                  | Assert UI behaviour                     |
| `src/api`      | HTTP clients + response contracts                                     | Hide the raw response from tests        |
| `src/data`     | Unique, valid test data with readable overrides                       | Depend on existing data                 |

## Test strategy

| Suite                 | What it covers                                                                             | Runs                            |
| --------------------- | ------------------------------------------------------------------------------------------ | ------------------------------- |
| API (`tests/api`)     | Registration, auth, catalog, cart rules, orders, payment decline, authorization, contracts | Every PR (no browser, seconds)  |
| UI (`tests/ui`)       | Login, catalog, cart, checkout journeys and error messages                                 | Every PR, Chromium, 4 shards    |
| Cross-browser         | Same UI suite on Chromium, Firefox and WebKit                                              | Nightly                         |
| Performance (`perf/`) | Browse-and-buy scenario, 10 VUs; p95 and error-rate thresholds                             | Every PR                        |
| `@smoke`              | Critical path subset across API and UI                                                     | On demand: `npm run test:smoke` |

## Getting started

Requirements: Node 22+ (`.nvmrc`), and [k6](https://grafana.com/docs/k6/latest/set-up/install-k6/) for performance tests.

```bash
npm ci
npx playwright install chromium

npm test              # API + UI (Chromium) — the app starts automatically
npm run test:api      # API only, no browser
npm run test:smoke    # critical path only
npm run report        # open the last HTML report

npm run app:start     # in another terminal, then:
npm run perf          # k6 smoke test
```

Run against a deployed environment instead of the local app:

```bash
BASE_URL=https://staging.example.com npm test
```

## CI pipeline

```mermaid
flowchart LR
  A[Lint · types · format] --> B[API tests]
  A --> C1[UI shard 1]
  A --> C2[UI shard 2]
  A --> C3[UI shard 3]
  A --> C4[UI shard 4]
  A --> Q[Quarantine<br/>non-blocking]
  B --> P[k6 performance]
  B --> R[Merge reports]
  C1 & C2 & C3 & C4 --> R
  R --> G[GitHub Pages<br/>main only]
```

## Project structure

```text
app/                  System under test (Express + vanilla JS, in-memory, deterministic)
src/
  api/                API clients and Zod response contracts
  actions/            App Actions — state setup through the API
  pages/              Page Objects
  fixtures/           Playwright fixtures wiring everything together
  data/               Factories and constants (test cards, seeded catalog)
  config/             Environment configuration
tests/
  setup/              Authenticates once, stores session for read-only specs
  api/                API specs
  ui/                 UI specs
perf/                 k6 scripts
docs/                 ADRs and the flaky-test policy
.github/workflows/    CI and nightly pipelines
```

## Why a bundled app?

The app under test lives in `app/` so the pipeline is self-contained: no external environment to go
down, no shared data, and every rule the tests rely on is visible in one file. The framework does not
depend on it — point `BASE_URL` at another environment and the same suite runs there.

## Roadmap

- [ ] Consumer-driven contract tests with Pact
- [ ] Visual regression on key screens
- [ ] Test-duration and flakiness trend published alongside the report
- [ ] Stripe test-mode checkout (iframe handling) as an optional payment provider

## Author

**Leonardo Ignácio Martins** — QA Lead / Quality Engineer ·
[LinkedIn](https://www.linkedin.com/in/leonardo-i-martins) · [GitHub](https://github.com/leoIMartins)
