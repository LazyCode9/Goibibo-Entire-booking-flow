import { access, mkdtemp, readFile, rm } from 'node:fs/promises';
import os from 'node:os';
import path from 'node:path';
import test from 'node:test';
import assert from 'node:assert/strict';
import { saveBookingDocument } from '../../src/utils/bookingDocument.js';

test('writes a Word document containing the captured journey summary', async () => {
  const outputDirectory = await mkdtemp(path.join(os.tmpdir(), 'goibibo-booking-'));
  const journey = {
    route: { origin: 'Hyderabad', destination: 'Vijayawada' },
    travelDate: { display: 'Dec 6, 2026', iso: '2026-12-06', daysFromToday: 5 },
    visibleBusCount: 3,
    filters: { ac: true, sleeper: true, departure: { from: '18:00', to: '24:00' } },
    selectedBus: { name: 'Sample Travels', fare: '₹1,200' },
    seat: { number: 'U3', price: '₹1,200' },
    fare: '₹1,200',
    boardingPoint: { name: 'Central Station', time: '20:00', details: 'Main entrance' },
    droppingPoint: { name: 'City Terminal', time: '23:00', details: 'Platform 2' },
    insurance: 'No',
    traveller: { name: 'Taylor Example', age: 30, gender: 'Female' },
    contact: { email: 'taylor@example.test', phone: '9876543210' },
    billing: { address: '1 Example Road', state: 'Telangana', pincode: '500081' },
    saveBillingDetails: true
  };

  try {
    const filePath = await saveBookingDocument(journey, outputDirectory);
    await access(filePath);
    const document = await readFile(filePath);

    assert.match(path.basename(filePath), /^bus-booking-.*\.docx$/);
    assert.equal(document.subarray(0, 2).toString(), 'PK');
    assert.ok(document.length > 1000);
  } finally {
    await rm(outputDirectory, { recursive: true, force: true });
  }
});
