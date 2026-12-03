import { BasePage } from './BasePage.js';
import { locatorText, randomItem } from '../utils/selection.js';

const CARD_SELECTORS = [
  '[data-testid*="bus-card" i]',
  '[class*="SrpCardMainBlock"] > [class*="SrpcardLayoutDiv"], [class*="SrpCardMainBlock"] > [class*="ActivecardLayoutDiv"]',
  'article',
  '[class*="BusCard"]',
  '[class*="bus-card" i]'
];

export class ResultsPage extends BasePage {
  async waitForResults() {
    const status = this.page.getByText(/^\d+\s+buses$|sorry,\s+no bus found/i).first();
    await status.waitFor({ state: 'visible' });
    const message = await locatorText(status);
    await this.page.locator(CARD_SELECTORS[1]).first().waitFor({ state: 'visible' });
  }

  async resultCards() {
    for (const selector of CARD_SELECTORS) {
      const cards = this.page.locator(selector);
      const visible = [];
      for (const card of await cards.all()) {
        if (await card.isVisible()) visible.push(card);
      }
      if (visible.length) return visible;
    }
    const emptyState = this.page.getByText(/sorry, no bus found|no buses found/i).first();
    if (await emptyState.count() && await emptyState.isVisible()) {
      throw new Error('Goibibo found no buses for the selected route and travel date.');
    }
    throw new Error('No visible bus result cards were found. Inspect the results page with Playwright MCP and update CARD_SELECTORS.');
  }

  async applySimpleFilter(name) {
    const pattern = new RegExp(`^${name}$`, 'i');
    const filterBlocks = this.page.locator('[class*="PopularBlockMainDiv"]');
    const popularBlock = filterBlocks.filter({ hasText: new RegExp(name, 'i') }).first();
    const popularChoice = popularBlock.locator('[class*="BusTypeFilterTab"]').filter({ hasText: pattern }).first();
    if (await popularChoice.count() && await popularChoice.isVisible()) {
      await popularChoice.click();
      return;
    }

    const checkbox = this.page.getByRole('checkbox', { name: pattern }).first();
    if (await checkbox.count() && await checkbox.isVisible()) {
      if (!(await checkbox.isChecked())) await checkbox.check();
      return;
    }
    const button = this.page.getByRole('button', { name: pattern }).first();
    if (await button.count() && await button.isVisible()) {
      await button.click();
      return;
    }
    const text = this.page.getByText(pattern, { exact: true }).first();
    if (await text.count() && await text.isVisible()) {
      await text.click();
      return;
    }
    throw new Error(`Could not find the ${name} bus filter.`);
  }

  async applyDepartureWindow() {
    const departureBlock = this.page
      .locator('[class*="PopularBlockMainDiv"]')
      .filter({ hasText: /Departure Time/ })
      .first();
    const eveningChoice = departureBlock
      .locator('[class*="BusTypeFilterTab"]')
      .filter({ hasText: /^6 PM\s*-\s*12 midnight$/i })
      .first();
    if (await eveningChoice.count() && await eveningChoice.isVisible()) {
      await eveningChoice.click();
      return;
    }

    const ranges = this.page.locator('input[type="range"]');
    const rangeCount = await ranges.count();
    if (rangeCount >= 2) {
      const controls = [];
      for (let index = 0; index < rangeCount; index += 1) {
        const control = ranges.nth(index);
        if (await control.isVisible() && await control.isEnabled()) controls.push(control);
      }
      if (controls.length >= 2) {
        const values = await Promise.all(controls.slice(0, 2).map(async (control) => ({
          min: Number(await control.getAttribute('min') || 0),
          max: Number(await control.getAttribute('max') || 24)
        })));
        const scale = Math.max(...values.map(({ max }) => max));
        const requested = scale <= 24
          ? [18, 24]
          : scale <= 1440
            ? [1080, 1440]
            : [
                values[0].min + (values[0].max - values[0].min) * 0.75,
                values[1].min + (values[1].max - values[1].min)
              ];
        if (requested.some((value, index) => value < values[index].min || value > values[index].max)) {
          throw new Error('The departure time range does not allow an exact 6 PM–12 midnight selection.');
        }
        for (const [index, value] of requested.entries()) {
          await controls[index].evaluate((element, nextValue) => {
            const setter = Object.getOwnPropertyDescriptor(HTMLInputElement.prototype, 'value').set;
            setter.call(element, String(nextValue));
            element.dispatchEvent(new Event('input', { bubbles: true }));
            element.dispatchEvent(new Event('change', { bubbles: true }));
          }, value);
        }
        return;
      }
    }

    const exactWindow = this.page.getByRole('checkbox', {
      name: /6\s*(?:pm|p\.m\.)\s*(?:-|to|–).*?(?:12\s*(?:am|midnight)|midnight)/i
    }).first();
    if (await exactWindow.count() && await exactWindow.isVisible()) {
      if (!(await exactWindow.isChecked())) await exactWindow.check();
      return;
    }
    throw new Error('Could not find an exact 6 PM–12 midnight departure filter or adjustable time range.');
  }

  async countVisibleBusCards() {
    return (await this.resultCards()).length;
  }

  async chooseRandomBus() {
    let cards = await this.resultCards();
    let selectable = [];
    for (const card of cards) {
      const selectSeat = card.getByRole('button', { name: /select seat/i }).first();
      if (await selectSeat.count() && await selectSeat.isVisible() && await selectSeat.isEnabled()) {
        selectable.push({ card, selectSeat });
      }
    }

    if (!selectable.length) {
      const expandable = [];
      for (const card of cards) {
        const showBuses = card.getByRole('button', { name: /show buses/i }).first();
        if (await showBuses.count() && await showBuses.isVisible() && await showBuses.isEnabled()) {
          expandable.push(showBuses);
        }
      }
      const showBuses = randomItem(expandable, 'expandable bus result groups');
      await showBuses.click();
      cards = await this.resultCards();
      for (const card of cards) {
        const selectSeat = card.getByRole('button', { name: /select seat/i }).first();
        if (await selectSeat.count() && await selectSeat.isVisible() && await selectSeat.isEnabled()) {
          selectable.push({ card, selectSeat });
        }
      }
    }

    const { card, selectSeat } = randomItem(selectable, 'buses with selectable seats');
    const summary = await locatorText(card);
    const heading = card.locator('h1, h2, h3, [role="heading"]').first();
    const paragraphs = (await card.locator('p').allInnerTexts())
      .map((text) => text.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    const name = await heading.count()
      ? await locatorText(heading)
      : paragraphs.slice(0, 2).join(' ').trim();
    if (!name) throw new Error('The randomly selected bus card does not expose a bus name.');
    const fareMatch = summary.match(/(?:₹|Rs\.?\s*)\s*[\d,]+(?:\.\d{1,2})?/i);
    if (!fareMatch) throw new Error('The randomly selected bus card does not expose a fare.');

    await selectSeat.click();
    return {
      name,
      fare: fareMatch[0].replace(/\s+/g, ' ').trim()
    };
  }
}
