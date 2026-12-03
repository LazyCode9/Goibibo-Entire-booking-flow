import { BasePage } from './BasePage.js';
import {
  locatorText,
  normalizeText,
  preferExactCitySuggestions,
  randomItem,
  visibleEnabledLocators
} from '../utils/selection.js';
import { randomizedTravelDateCandidates } from '../utils/calendar.js';

function parseCalendarDate(value, monthYear) {
  const iso = value.match(/\b\d{4}-\d{2}-\d{2}\b/);
  if (iso) {
    const date = new Date(`${iso[0]}T00:00:00`);
    return Number.isNaN(date.valueOf()) ? null : date;
  }
  const parsed = Date.parse(value);
  if (/\b\d{4}\b/.test(value) && !Number.isNaN(parsed) && /[a-z]/i.test(value)) {
    const date = new Date(parsed);
    date.setHours(0, 0, 0, 0);
    return date;
  }
  if (monthYear) {
    const [month, year] = monthYear;
    const day = value.match(/\b(\d{1,2})(?:st|nd|rd|th)?\b/i);
    if (day && Number(day[1]) <= 31) return new Date(year, month, Number(day[1]));
  }
  return null;
}

function findMonthYear(headings) {
  const monthNames = [
    'january', 'february', 'march', 'april', 'may', 'june',
    'july', 'august', 'september', 'october', 'november', 'december'
  ];
  for (const heading of headings) {
    const match = heading.match(/([a-z]+)\s+(\d{4})/i);
    if (match) {
      const month = monthNames.indexOf(match[1].toLowerCase());
      if (month >= 0) return [month, Number(match[2])];
    }
  }
  return null;
}

function formatLocalDate(date) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export class SearchPage extends BasePage {
  async open(url) {
    await this.page.goto(url, { waitUntil: 'domcontentloaded' });
  }

  async chooseCity(query, index, description) {
    const accessibleName = description === 'origin' ? /enter source/i : /enter destination/i;
    const namedField = this.page.getByRole('textbox', { name: accessibleName }).first();
    const textboxes = await visibleEnabledLocators(this.page.getByRole('textbox'));
    const field = await namedField.count() && await namedField.isVisible()
      ? namedField
      : textboxes[index];
    if (!field) {
      throw new Error(`Could not find the ${description} search field.`);
    }
    await field.fill(query);
    const options = this.page.getByRole('option');
    await options.first().waitFor({ state: 'visible' });
    const availableOptions = await visibleEnabledLocators(options);
    const suggestions = await Promise.all(availableOptions.map(async (option) => ({
      option,
      label: await locatorText(option)
    })));
    const preferred = preferExactCitySuggestions(
      suggestions.map(({ label }) => ({ label })),
      query
    );
    const matchingLabels = new Set(preferred.map(({ label }) => normalizeText(label)));
    const candidates = suggestions.filter(({ label }) => matchingLabels.has(normalizeText(label)));
    const selected = randomItem(candidates, `${description} suggestions`);
    await selected.option.click();
    return selected.label;
  }

  async chooseFutureDate() {
    const datePicker = this.page.getByRole('button', { name: /date|departure|depart/i }).first();
    if (await datePicker.count()) {
      await datePicker.click();
    } else {
      const dateField = this.page.getByRole('textbox', { name: /date|departure|depart/i }).first();
      if (!(await dateField.count())) throw new Error('Could not find the journey date control.');
      await dateField.click();
    }

    const candidates = randomizedTravelDateCandidates();
    for (const candidate of candidates) {
      await this.showCalendarMonth(candidate.date);
      const monthYear = await this.calendarMonthYear();
      const dayCell = await this.selectableCalendarDate(candidate.date, monthYear);
      if (!dayCell) continue;

      await dayCell.click();
      return {
        iso: formatLocalDate(candidate.date),
        display: String(candidate.date.getDate()),
        daysFromToday: candidate.daysFromToday
      };
    }
    throw new Error('No selectable journey date was found between 3 and 7 days from today.');
  }

  async calendarMonthYear() {
    const monthLabels = await Promise.all(
      (await this.page.locator('[class*="MonthNamePara"]').all()).map(locatorText)
    );
    const monthYear = findMonthYear(monthLabels);
    if (!monthYear) throw new Error('Could not read the month and year shown in the journey calendar.');
    return monthYear;
  }

  async showCalendarMonth(date) {
    const targetMonth = date.getFullYear() * 12 + date.getMonth();
    const expectedLabel = date.toLocaleString('en-IN', { month: 'long', year: 'numeric' });

    for (let attempt = 0; attempt < 2; attempt += 1) {
      const [month, year] = await this.calendarMonthYear();
      const visibleMonth = year * 12 + month;
      if (visibleMonth === targetMonth) return;

      const selector = visibleMonth < targetMonth
        ? '[class*="MonthChangeRightArrowDiv"]'
        : '[class*="MonthChangeLeftArrowDiv"]';
      const arrow = this.page.locator(selector).last();
      if (!(await arrow.count()) || !(await arrow.isVisible()) || !(await arrow.isEnabled())) {
        throw new Error(`Could not navigate the calendar to ${expectedLabel}.`);
      }
      await arrow.click();
      await this.page.locator('[class*="MonthNamePara"]')
        .filter({ hasText: expectedLabel })
        .waitFor({ state: 'visible' });
    }

    const [month, year] = await this.calendarMonthYear();
    if (year * 12 + month !== targetMonth) {
      throw new Error(`The calendar did not display ${expectedLabel} after navigating months.`);
    }
  }

  async selectableCalendarDate(date, monthYear) {
    const calendarDays = this.page.locator('[class*="DateWrapDiv"] li');
    for (const day of await calendarDays.all()) {
      if (!(await day.isVisible()) || await locatorText(day) !== String(date.getDate())) continue;
      const calendarDate = parseCalendarDate(await locatorText(day), monthYear);
      if (!calendarDate || formatLocalDate(calendarDate) !== formatLocalDate(date)) continue;

      const isUnavailable = await day.evaluate((element) => (
        Number(getComputedStyle(element).opacity) < 1 ||
        element.getAttribute('aria-disabled') === 'true' ||
        element.classList.contains('disabled')
      ));
      if (!isUnavailable) return day.locator('span');
    }
    return null;
  }

  async search() {
    const searchButton = this.page.getByRole('button', { name: /search buses|search bus|search/i }).last();
    if (!(await searchButton.count())) throw new Error('Could not find the bus search button.');
    await searchButton.click();
  }
}
