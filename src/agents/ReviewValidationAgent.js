import assert from 'node:assert/strict';
import { normalizeText } from '../utils/selection.js';

function formatOrdinalDate(date) {
  const day = date.getDate();
  const lastTwoDigits = day % 100;
  const suffix = lastTwoDigits >= 11 && lastTwoDigits <= 13
    ? 'th'
    : ({ 1: 'st', 2: 'nd', 3: 'rd' }[day % 10] || 'th');
  const month = date.toLocaleString('en-IN', { month: 'long' });
  const year = String(date.getFullYear()).slice(-2);
  return `${day}${suffix} ${month} ${year}`;
}

export class ReviewValidationAgent {
  constructor({ pageObject, context }) {
    this.pageObject = pageObject;
    this.context = context;
  }

  async run() {
    const expectedFare = this.context.get('fare');
    const review = normalizeText(await this.pageObject.pageText(expectedFare));
    const route = this.context.get('route');
    const date = this.context.get('travelDate');
    const bus = this.context.get('selectedBus');
    const boardingPoint = this.context.get('boardingPoint');
    const droppingPoint = this.context.get('droppingPoint');
    const valuesToValidate = [
      ['origin', route.origin.split(',')[0].trim()],
      ['destination', route.destination.split(',')[0].trim()],
      ['bus', bus.name],
      ['seat', this.context.get('seat').number],
      ['boarding point', boardingPoint.name],
      ['boarding point details', boardingPoint.details],
      ['dropping point', droppingPoint.name],
      ['dropping point details', droppingPoint.details]
    ];

    for (const [description, expected] of valuesToValidate) {
      assert.ok(
        review.includes(normalizeText(expected)),
        `Review Booking does not show the selected ${description}: "${expected}".`
      );
    }
    const fare = normalizeText(expectedFare).replace(/\s+/g, '');
    assert.ok(
      review.replace(/\s+/g, '').includes(fare),
      `Review Booking does not show the selected fare: "${expectedFare}".`
    );

    const dateLabels = [
      ...(date.display.length > 2 ? [date.display] : []),
      date.iso,
      formatOrdinalDate(new Date(`${date.iso}T00:00:00`)),
      new Date(`${date.iso}T00:00:00`).toLocaleDateString('en-IN'),
      new Date(`${date.iso}T00:00:00`).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short',
        year: 'numeric'
      }),
      new Date(`${date.iso}T00:00:00`).toLocaleDateString('en-IN', {
        day: 'numeric',
        month: 'short'
      }),
      new Date(`${date.iso}T00:00:00`).toLocaleDateString('en-IN', {
        weekday: 'short',
        day: 'numeric',
        month: 'short'
      })
    ];
    assert.ok(
      dateLabels.some((label) => review.includes(normalizeText(label))),
      `Review Booking does not show the selected journey date: "${date.iso}".`
    );

    this.context.set('insurance', await this.pageObject.chooseNoInsurance());
  }
}
