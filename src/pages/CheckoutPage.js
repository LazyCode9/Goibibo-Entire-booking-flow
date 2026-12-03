import { BasePage } from './BasePage.js';
import { locatorText, randomItem, randomVisibleLocator } from '../utils/selection.js';

const UNAVAILABLE_SEAT = /booked|occupied|unavailable|reserved|sold|blocked/i;

export class CheckoutPage extends BasePage {
  async selectPoint(kind) {
    const heading = this.page.getByText(new RegExp(`^${kind}\\s+Point$`, 'i'), { exact: true }).last();
    await heading.waitFor({ state: 'visible' });
    const pointSection = heading.locator('xpath=..');
    const radioOptions = pointSection.getByRole('radio');
    await radioOptions.first().locator('xpath=../..').waitFor({ state: 'visible' });
    const radios = await radioOptions.all();
    const choices = [];
    for (const radio of radios) {
      const row = radio.locator('xpath=../..');
      if (await row.isVisible() && await row.isEnabled()) choices.push({ radio, row });
    }
    const { radio, row } = randomItem(choices, `${kind.toLowerCase()} point`);
    const details = (await row.locator('p').allInnerTexts())
      .map((text) => text.replace(/\s+/g, ' ').trim())
      .filter(Boolean);
    const point = {
      time: details[0] || '',
      name: details[1] || details[0] || '',
      details: details[2] || details[1] || ''
    };
    if (!point.name) throw new Error(`The selected ${kind.toLowerCase()} point has no readable name.`);
    await row.click();
    if (!(await radio.isChecked())) {
      throw new Error(`The selected ${kind.toLowerCase()} point did not become selected.`);
    }
    return point;
  }

  async availableSeats() {
    const heading = this.page.getByText('Select your seat', { exact: true }).last();
    await heading.waitFor({ state: 'visible' });
    const candidates = heading
      .locator('xpath=../..')
      .locator('div[class*="SeatWithTooltipstyles__Bus"]');
    const seats = [];
    for (const candidate of await candidates.all()) {
      if (!(await candidate.isVisible()) || !(await candidate.isEnabled())) continue;
      const iconClass = await candidate.locator('svg').getAttribute('class') || '';
      if (!iconClass || /BookedIcon|LadiesIcon|MenIcon/i.test(iconClass)) continue;
      const number = (await candidate.locator('.seatNum').textContent() || '').trim();
      const price = (await candidate.locator('.seatPrice').textContent() || '').trim();
      if (!number || !price || UNAVAILABLE_SEAT.test(iconClass)) continue;
      seats.push({ candidate, number, price });
    }
    return seats;
  }

  async chooseRandomSeat() {
    const seats = await this.availableSeats();
    const seat = randomItem(seats, 'available seats');
    await seat.candidate.click();
    return { number: seat.number, price: seat.price };
  }

  async continueToReview() {
    const button = this.page.getByRole('button', { name: /continue|review booking|proceed/i }).last();
    if (!(await button.count()) || !(await button.isVisible()) || !(await button.isEnabled())) {
      throw new Error('Could not find an enabled control to continue to Review Booking.');
    }
    await button.click();
  }

  async pageText(expectedFare) {
    await this.page.getByText(/review your booking/i).waitFor({ state: 'visible' });
    const fareDigits = String(expectedFare).match(/\d[\d,]*(?:\.\d+)?/)?.[0]
      ?.replace(/[^\d]/g, '');
    if (!fareDigits) throw new Error('The selected fare does not contain a readable amount.');
    const farePattern = fareDigits.split('').join('[,\\s]*');
    const payButton = this.page.getByRole('button', {
      name: new RegExp(`^Pay\\s*₹\\s*${farePattern}(?:\\.\\d+)?$`, 'i')
    });
    await payButton.waitFor({ state: 'visible' });
    return this.page.locator('body').innerText();
  }

  async chooseNoInsurance() {
    const noText = this.page.getByText(/^No,\s+(?:I don't need it|I'll risk it)$/i, { exact: true }).last();
    await noText.waitFor({ state: 'visible' });
    const choice = noText.locator('xpath=..');
    const radio = choice.getByRole('radio');
    await choice.click();
    if (!(await radio.isChecked())) {
      throw new Error('The No insurance option did not become selected.');
    }
    return 'No';
  }

  async fillField(labelPattern, value, description) {
    const label = new RegExp(labelPattern, 'i');
    const byLabel = this.page.getByLabel(label).first();
    if (await byLabel.count() && await byLabel.isVisible()) {
      await byLabel.fill(value);
      return;
    }
    const textbox = this.page.getByRole('textbox', { name: label }).first();
    if (await textbox.count() && await textbox.isVisible()) {
      await textbox.fill(value);
      return;
    }
    throw new Error(`Could not find the ${description} field.`);
  }

  async selectTravellerGender() {
    const select = this.page.getByLabel(/gender/i).first();
    if (await select.count() && await select.isVisible()) {
      const options = await select.locator('option').evaluateAll((items) =>
        items
          .filter((option) => !option.disabled && option.value)
          .map((option) => ({ value: option.value, label: option.label.trim() }))
          .filter((option) => option.label)
      );
      const selected = randomItem(options, 'traveller gender options');
      await select.selectOption(selected.value);
      return selected.label;
    }
    const group = this.page.getByRole('group', { name: /gender/i }).first();
    if (await group.count() && await group.isVisible()) {
      const radios = await group.getByRole('radio').all();
      const available = [];
      for (const radio of radios) {
        if (await radio.isVisible() && await radio.isEnabled()) available.push(radio);
      }
      const selected = randomItem(available, 'traveller gender options');
      const label = await selected.getAttribute('aria-label') || await locatorText(selected);
      await selected.check();
      return label;
    }

    const genderHeading = this.page.getByText(/^gender$/i, { exact: true }).last();
    if (await genderHeading.count() && await genderHeading.isVisible()) {
      const options = genderHeading.locator('xpath=..').locator('ul.genderTabs > li');
      const option = await randomVisibleLocator(options, 'traveller gender options');
      const label = await locatorText(option);
      await option.click();
      return label;
    }

    throw new Error('Could not find a labelled traveller gender control.');
  }

  async selectState(state) {
    const stateSection = this.page
      .getByRole('heading', { name: /your pincode and state/i })
      .locator('xpath=..');
    const currentState = stateSection.getByText(state, { exact: true }).last();
    if (await currentState.count() && await currentState.isVisible()) return;

    const labelled = this.page.getByLabel(/state/i).first();
    if (await labelled.count() && await labelled.isVisible()) {
      const tagName = await labelled.evaluate((element) => element.tagName.toLowerCase());
      if (tagName === 'select') {
        await labelled.selectOption({ label: state });
        return;
      }
      await labelled.fill(state);
      const option = this.page.getByRole('option', { name: new RegExp(state, 'i') }).first();
      if (!(await option.count()) || !(await option.isVisible())) {
        throw new Error(`The billing state "${state}" was not available in the state suggestions.`);
      }
      await option.click();
      return;
    }
    const stateInput = this.page.getByRole('textbox', { name: /state/i }).first();
    if (await stateInput.count() && await stateInput.isVisible()) {
      await stateInput.fill(state);
      const option = this.page.getByRole('option', { name: new RegExp(state, 'i') }).first();
      if (!(await option.count()) || !(await option.isVisible())) {
        throw new Error(`The billing state "${state}" was not available in the state suggestions.`);
      }
      await option.click();
      return;
    }
    const stateLabel = stateSection.getByText(/^state$/i, { exact: true }).last();
    if (await stateLabel.count() && await stateLabel.isVisible()) {
      await stateLabel.locator('xpath=..').click();
      const option = this.page.getByRole('option', {
        name: new RegExp(`^${state.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i')
      }).first();
      await option.waitFor({ state: 'visible' });
      await option.click();
      return;
    }
    throw new Error('Could not find the billing state control.');
  }

  async selectProfileSavePreference() {
    const pattern = /confirm and save billing details to your profile/i;
    const checkbox = this.page.getByRole('checkbox', { name: pattern }).first();
    if (await checkbox.count() && await checkbox.isVisible()) {
      if (!(await checkbox.isChecked())) await checkbox.check();
      return true;
    }
    const text = this.page.getByText(pattern).first();
    if (await text.count() && await text.isVisible()) {
      await text.click();
      return true;
    }
    throw new Error('Could not find “Confirm and save billing details to your profile”.');
  }
}
