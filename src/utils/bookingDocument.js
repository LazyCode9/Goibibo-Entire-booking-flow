import { mkdir, writeFile } from 'node:fs/promises';
import path from 'node:path';
import { Document, HeadingLevel, Packer, Paragraph, TextRun } from 'docx';

function display(value) {
  if (value === undefined || value === null || value === '') return 'Not provided';
  return String(value);
}

function detail(label, value) {
  return new Paragraph({
    children: [
      new TextRun({ text: `${label}: `, bold: true }),
      new TextRun(display(value))
    ]
  });
}

function section(title, rows) {
  return [
    new Paragraph({ text: title, heading: HeadingLevel.HEADING_2 }),
    ...rows.map(([label, value]) => detail(label, value))
  ];
}

export async function saveBookingDocument(journey, outputDirectory = 'booking-documents') {
  const generatedAt = new Date();
  const fileName = `bus-booking-${generatedAt.toISOString().replace(/[:.]/g, '-')}.docx`;
  const filePath = path.resolve(outputDirectory, fileName);
  const date = journey.travelDate;
  const filters = journey.filters;

  const document = new Document({
    sections: [{
      children: [
        new Paragraph({ text: 'Goibibo Bus Booking Summary', heading: HeadingLevel.TITLE }),
        new Paragraph('Pre-payment record only. No purchase or payment was completed.'),
        detail('Document generated', generatedAt.toLocaleString()),
        ...section('Journey', [
          ['Origin', journey.route.origin],
          ['Destination', journey.route.destination],
          ['Travel date', date.display],
          ['Travel date (ISO)', date.iso],
          ['Days from today', date.daysFromToday],
          ['Visible buses after filters', journey.visibleBusCount],
          ['AC filter', filters.ac ? 'Yes' : 'No'],
          ['Sleeper filter', filters.sleeper ? 'Yes' : 'No'],
          ['Departure window', `${filters.departure.from}–${filters.departure.to}`]
        ]),
        ...section('Selected bus and seats', [
          ['Bus', journey.selectedBus.name],
          ['Listed fare', journey.selectedBus.fare],
          ['Selected seat', journey.seat.number],
          ['Seat fare', journey.seat.price],
          ['Journey fare', journey.fare],
          ['Boarding point', journey.boardingPoint.name],
          ['Boarding time', journey.boardingPoint.time],
          ['Boarding details', journey.boardingPoint.details],
          ['Dropping point', journey.droppingPoint.name],
          ['Dropping time', journey.droppingPoint.time],
          ['Dropping details', journey.droppingPoint.details],
          ['Insurance selected', journey.insurance]
        ]),
        ...section('Traveller and contact', [
          ['Traveller name', journey.traveller.name],
          ['Age', journey.traveller.age],
          ['Gender', journey.traveller.gender],
          ['Email', journey.contact.email],
          ['Phone', journey.contact.phone]
        ]),
        ...section('Billing details', [
          ['Address', journey.billing.address],
          ['State', journey.billing.state],
          ['Pincode', journey.billing.pincode],
          ['Save billing details to profile', journey.saveBillingDetails ? 'Yes' : 'No']
        ])
      ]
    }]
  });

  await mkdir(outputDirectory, { recursive: true });
  await writeFile(filePath, await Packer.toBuffer(document));
  return filePath;
}
