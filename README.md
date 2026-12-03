# Goibibo Bus Booking Agent Framework

Playwright JavaScript automation using Page Objects, focused booking agents, a shared `JourneyContext`, Faker-generated traveller/contact values, Allure reporting, and Playwright MCP-assisted locator discovery.

## Setup

1. Install Node.js and dependencies: `npm install`
2. Copy `.env.example` to `.env`.
3. Set `BUS_FROM_QUERY` and `BUS_TO_QUERY` to search terms for the live city autocomplete. They are search inputs, not fixed route selections; the framework chooses from the visible suggestions.
4. Review the billing configuration and run `npm test`.
5. In VS Code, trust the workspace and start the `playwright` MCP server when prompted. Use Copilot Agent Mode with `.github/agents/locator-discovery.agent.md` to inspect locator changes.

The flow chooses a future date, filters the visible results, randomly selects a matching bus, boarding/drop point and available seat, then validates the review against `JourneyContext`. It selects the no-insurance option, enters generated traveller/contact data and billing address, and selects the profile-save preference. It deliberately stops before any purchase or payment action.

At the end of each successful flow, the captured journey, selected bus/seat, traveller/contact, and billing details are saved to a timestamped Word document in `booking-documents/`. The document is a pre-payment summary, not a confirmed booking.

## Configuration

| Variable | Purpose |
| --- | --- |
| `GOIBIBO_BUS_URL` | Bus search page URL |
| `BUS_FROM_QUERY`, `BUS_TO_QUERY` | Required city autocomplete search terms |
| `BILLING_STATE`, `BILLING_PINCODE` | Billing address values |
| `HEADLESS` | Set to `false` for headed debugging |
| `ACTION_TIMEOUT_MS` | Playwright action timeout |

No itinerary or passenger values are baked into the agents. If the live site changes its controls, use Playwright MCP to inspect the UI and update the matching Page Object.

## Run and inspect

- `npm run test:unit` — unit tests for calendar logic, journey context, city matching, and Word document generation
- `npm test` — end-to-end Playwright test
- `booking-documents/` — generated Word summaries from successful booking-flow runs (ignored by Git)
- `npm run report:allure` — generate the Allure report after a run
- `npm run report:allure:open` — open the generated report (requires Allure CLI)

The Playwright config retains screenshots, video, and traces only for failed tests. Allure results are written to `allure-results/`.

For the detailed architecture, Page Object, utility, and testing guide, see [docs/PROJECT_GUIDE.md](docs/PROJECT_GUIDE.md).
