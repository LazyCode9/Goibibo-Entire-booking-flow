import { test, expect } from '@playwright/test';
import { getBookingConfig } from '../src/config.js';
import { BookingFlow } from '../src/BookingFlow.js';
import { access } from 'node:fs/promises';

test('Bus Booking Flow', async ({ page, baseURL }) => {
  const config = getBookingConfig();
  const today = new Date();
      today.setHours(0, 0, 0, 0);
  const flow = new BookingFlow(page, config, baseURL);
  const journey = await flow.run();

  expect(journey.route.origin).toBeTruthy();
    expect(journey.route.destination).toBeTruthy();

  expect(journey.travelDate.iso).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  expect(journey.travelDate.daysFromToday).toBeGreaterThanOrEqual(3);


    expect(journey.travelDate.daysFromToday).toBeLessThanOrEqual(7);



  const expectedDate = new Date(today);
  expectedDate.setDate(expectedDate.getDate() + journey.travelDate.daysFromToday);

  const expectedIso = [
    expectedDate.getFullYear(),

    String(expectedDate.getMonth() + 1).padStart(2, '0'),

    String(expectedDate.getDate()).padStart(2, '0')
  ].join('-');
  expect(journey.travelDate.iso).toBe(expectedIso);
  expect(journey.visibleBusCount).toBeGreaterThan(0);
  expect(journey.selectedBus.name).toBeTruthy();

  expect(journey.seat).toBeTruthy();


  expect(journey.insurance).toBe('No');

  expect(journey.saveBillingDetails).toBe(true);
  expect(journey.bookingDocument).toMatch(/bus-booking-.*\.docx$/);
  await access(journey.bookingDocument);
  await page.pause();
});
