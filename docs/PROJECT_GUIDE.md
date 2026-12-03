# Goibibo Bus Booking Framework — Project Guide

This guide explains the Playwright JavaScript framework's purpose, structure, data flow, utility functions, and tests. It focuses on the Playwright project; the `src/agents/` and MCP setup are intentionally not covered.

## 1. What the project does

The project automates a Goibibo bus-booking journey in a real browser. It searches using configured origin and destination terms, chooses a selectable travel date 3–7 days from today, searches and filters buses, and makes runtime selections from the live results. It then validates the review page and enters generated traveller/contact data and configured billing details.

The automation deliberately stops after selecting the preference to save billing details to the profile. It does **not** click the final Pay, purchase, or payment control.

The core design separates responsibilities:

- **Playwright test** starts the browser flow and checks its outcome.
- **Page Objects** contain browser interactions and site-specific locators.
- **JourneyContext** stores the selections made during the run.
- **Utilities** provide reusable selection, text-normalization, and date logic.
- **Unit tests** exercise supporting logic without opening a browser.

## 2. High-level architecture

```text
Playwright test
  └── BookingFlow
        ├── Page Objects use the Playwright Page to interact with Goibibo
        └── JourneyContext stores and returns the selected journey data
              └── Final snapshot is returned to the test for assertions
```

The test runner supplies Playwright's `page` and `baseURL` fixtures. `BookingFlow` creates one context and the Page Objects for that page, then runs the journey steps sequentially. The same context is shared throughout the run, so later review validation can compare the website against the route, date, bus, points, seat, and fare selected earlier.

## 3. Project structure

```text
.
├── docs/
│   └── PROJECT_GUIDE.md
├── src/
│   ├── BookingFlow.js
│   ├── config.js
│   ├── context/
│   │   └── JourneyContext.js
│   ├── pages/
│   │   ├── BasePage.js
│   │   ├── SearchPage.js
│   │   ├── ResultsPage.js
│   │   └── CheckoutPage.js
│   └── utils/
│       ├── bookingDocument.js
│       ├── calendar.js
│       └── selection.js
├── tests/
│   ├── bus-booking.spec.js
│   └── unit/
│       ├── booking-document.test.js
│       ├── calendar.test.js
│       └── journey-context.test.js
├── .env.example
├── .gitignore
├── package.json
├── package-lock.json
├── playwright.config.js
└── README.md
```

### Root files

| File | Purpose and contribution |
| --- | --- |
| `package.json` | Declares the project as an ES module, lists dependencies, and defines commands for the end-to-end test, unit tests, and Allure reports. |
| `package-lock.json` | Locks the installed dependency versions so installs are reproducible. |
| `playwright.config.js` | Configures test discovery, timeouts, workers, reporters, base URL, browser mode, viewport, and failure-only artifacts. |
| `.env.example` | Template for local environment settings. Copy it to `.env` and provide the required city search terms. |
| `.gitignore` | Prevents local dependencies, environment secrets, generated reports, and test output from being committed. |
| `README.md` | Short setup and command reference. This guide provides the deeper architecture and file explanation. |

`node_modules/`, `.env`, `test-results/`, `allure-results/`, `booking-documents/`, and generated reports are local dependencies, private configuration, or runtime output—not application source.

## 4. Runtime journey, step by step

1. **Configuration is loaded.** `getBookingConfig()` reads environment variables and validates required values.
2. **The search page is opened.** `SearchPage` enters the configured origin/destination queries and chooses from live autocomplete suggestions.
3. **A journey date is chosen.** The date utility shuffles offsets 3, 4, 5, 6, and 7. `SearchPage` tries those dates in that randomized order, navigates the calendar when a target is in another month, and selects an enabled exact date. If a date is disabled, it tries the next candidate. The selected ISO date and offset are saved in the context.
4. **Buses are searched and filtered.** `ResultsPage` waits for results, applies the AC, Sleeper, and 6 PM–midnight filters, and counts visible result cards.
5. **Journey options are selected.** A bus, boarding point, dropping point, and available seat are selected from the live page. Their details are saved to the context.
6. **The review is validated.** The journey details and fare on the review page are checked against the saved context. Insurance is set to No.
7. **Traveller and billing details are entered.** Traveller/contact values are generated at runtime. Billing state and pincode come from configuration. The profile-save preference is selected.
8. **The flow ends safely.** The journey snapshot is written to a timestamped Word document in `booking-documents/`, then returned to the test. The test does not perform the final purchase or payment.

## 5. Playwright Page Objects

Page Objects keep browser operations close to the page they control. This makes the test itself readable and gives site-specific selector changes one predictable home: `src/pages/`.

### `src/pages/BasePage.js`

The common base class stores the Playwright `page` instance and exposes small helpers used by page objects, such as selecting a random visible option and returning its text.

### `src/pages/SearchPage.js`

Owns the search form and calendar interactions:

- Opens the configured Goibibo URL.
- Finds the origin/destination fields and chooses a live autocomplete suggestion, preferring an exact city match.
- Opens the date picker, reads the displayed month, navigates with the calendar arrows, and selects an enabled exact date.
- Searches for buses.

This is also where calendar-specific Goibibo locators belong. It stores both the selected ISO date and `daysFromToday`, which lets the test verify the 3–7-day rule.

### `src/pages/ResultsPage.js`

Owns interactions with search results:

- Waits for bus results and reports an explicit error for an empty result set.
- Finds visible bus result cards using the available card selectors.
- Applies AC, Sleeper, and departure-time filters.
- Counts visible bus cards.
- Selects a random bus with an available seat-selection control and extracts its name and fare.

### `src/pages/CheckoutPage.js`

Owns booking and review interactions:

- Selects boarding and dropping point rows and confirms their radio controls are selected.
- Finds available seats, excluding unavailable/booked seats, and selects one at random.
- Continues to the review page and reads its text after the expected fare appears.
- Selects No for insurance.
- Fills traveller/contact/billing fields, selects the configured state where needed, and selects the profile-save preference.

It does not click Pay or submit a purchase.

### `src/utils/bookingDocument.js`

After all booking-flow steps complete, this utility writes the `JourneyContext` snapshot to a timestamped `.docx` file under `booking-documents/`. It includes the selected route/date, filters, bus/fare, boarding and dropping points, seat, insurance choice, traveller/contact data, and billing values. The saved document is a pre-payment record, not a confirmed booking.

## 6. Shared runtime state: `JourneyContext`

`src/context/JourneyContext.js` is the run-local store for values selected or generated during the journey. It is not a database or global store; each `BookingFlow` creates a fresh instance.

Its responsibilities are to:

- Allow only known journey fields, such as `route`, `travelDate`, `selectedBus`, `boardingPoint`, `droppingPoint`, `seat`, `fare`, `traveller`, `contact`, `billing`, and the generated `bookingDocument` path.
- Reject unknown keys and empty values instead of silently accepting incomplete state.
- Clone values when setting and getting them, preventing outside code from accidentally mutating stored data.
- Return a cloned `snapshot()` at the end for test assertions and reporting.

This shared state is what lets review validation compare the page against the exact earlier selections instead of making a second, potentially different selection.

## 7. What “utils” means in this project

“Utils” is short for **utilities**: small reusable functions that support multiple pages or isolate deterministic logic from browser interaction. They are not page objects and do not own a Playwright page.

### `src/utils/selection.js`

- `randomItem(items, description)` selects one item and throws a descriptive error if the list is empty.
- `visibleEnabledLocators(locator)` filters a Playwright locator down to elements that are both visible and enabled.
- `randomVisibleLocator(locator, description)` combines that filtering with random selection.
- `locatorText(locator)` reads text and collapses whitespace.
- `normalizeText(value)` normalizes whitespace and casing for comparisons.
- `preferExactCitySuggestions(suggestions, query)` prefers autocomplete entries whose city name matches the search query exactly, avoiding accidental matches on suburbs or unrelated labels.

These helpers are used by Page Objects so common selection and text-handling behavior is not duplicated.

### `src/utils/calendar.js`

`randomizedTravelDateCandidates()` creates local-calendar dates at offsets 3 through 7 from today and shuffles their order. Date arithmetic naturally handles month and year rollover. It returns each date together with its offset; `SearchPage` checks those candidates against the live calendar and chooses the first enabled one.

Keeping this logic separate makes the offset range and rollover behavior testable without opening a browser.

## 8. Tests: end-to-end versus unit tests

### End-to-end test: `tests/bus-booking.spec.js`

This Playwright spec runs the real browser flow. It checks that a route, date, bus, and seat were selected, verifies the date is exactly the recorded 3–7-day offset, and confirms the flow reached the intended insurance and profile-save states.

Playwright discovers this file because `playwright.config.js` matches `**/*.spec.js`.

### Why `tests/unit/` exists

The `unit` folder contains fast tests for individual pieces of logic that do not need a browser:

- `calendar.test.js` checks the candidate offsets, random ordering, and month rollover.
- `journey-context.test.js` checks context isolation/validation and exact-city suggestion matching.

These tests run with Node's built-in test runner using `npm run test:unit`. Their `.test.js` names are not matched by Playwright's `**/*.spec.js` pattern, so they remain separate from the full live booking test.

Unit tests make edge cases quick to reproduce. For example, a test can verify that Nov 26 plus a 7-day offset becomes Dec 3 without loading Goibibo.

## 9. Configuration and environment

`src/config.js` reads environment variables through `dotenv` and validates them before a run:

- `BUS_FROM_QUERY` and `BUS_TO_QUERY` are required search queries; the actual city selections come from live autocomplete.
- `BILLING_STATE` defaults to Telangana.
- `BILLING_PINCODE` defaults to `500081` and must contain exactly six digits.
- `GOIBIBO_BUS_URL` is used as the Playwright base URL, with the bus page URL as a fallback.
- `HEADLESS` controls whether Chromium runs headless; set it to `false` for headed debugging.
- `ACTION_TIMEOUT_MS` controls Playwright action timeouts.

The real `.env` file is local and ignored by Git. Do not copy private environment values into source files or commit `.env`; use `.env.example` as the template.

## 10. Playwright reporting and artifacts

`playwright.config.js` uses the list reporter and the Allure Playwright reporter. Raw Allure results are written to `allure-results/`.

Screenshots, videos, and traces are configured to be retained **only on test failure**:

- `screenshot: 'only-on-failure'`
- `video: 'retain-on-failure'`
- `trace: 'retain-on-failure'`

Playwright writes its test artifacts under `test-results/`. These are generated diagnostics, not source files.

## 11. Common commands

Run these commands from the project root:

```powershell
npm install
Copy-Item .env.example .env
npm run test:unit
npm test
```

Set `BUS_FROM_QUERY` and `BUS_TO_QUERY` in `.env` before running the live test. For a visible browser session in PowerShell:

```powershell
$env:HEADLESS = 'false'
npm test
```

Generate or open the Allure report with:

```powershell
npm run report:allure
npm run report:allure:open
```

The Allure CLI is needed to generate/open the report. The regular Playwright test run already writes raw result files to `allure-results/`.
