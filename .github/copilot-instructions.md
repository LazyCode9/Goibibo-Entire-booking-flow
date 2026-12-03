# Goibibo Bus Booking Automation

- Use the configured `playwright` MCP server in `.vscode/mcp.json` to inspect the live booking UI and discover or confirm accessible locators before changing page objects.
- Prefer role-, label-, and accessible-name-based locators. Keep site-specific locator adjustments in `src/pages/`; do not put selectors in agents or tests.
- Keep origin and destination input query strings in environment configuration. Choose actual routes, dates, buses, boarding/drop points, and seats from the live UI and store every chosen value in `JourneyContext`.
- Do not add fixed itinerary, traveller, or contact data. Billing state and pincode are configurable with the requested values in `.env.example`.
- Do not perform a final purchase/payment action. The automation stops after review validation and billing-profile preference selection.
- Preserve failure-only screenshots, videos, traces, and Allure reporting.
