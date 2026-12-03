import assert from 'node:assert/strict';
import test from 'node:test';
import { JourneyContext } from '../../src/context/JourneyContext.js';
import { preferExactCitySuggestions } from '../../src/utils/selection.js';

test('stores and returns isolated snapshots of selected journey values', () => {
  const context = new JourneyContext();
  const route = { origin: 'Origin', destination: 'Destination' };
  context.set('route', route);
  route.origin = 'Changed outside context';

  assert.deepEqual(context.get('route'), { origin: 'Origin', destination: 'Destination' });
  const snapshot = context.snapshot();
  snapshot.route.destination = 'Changed snapshot';
  assert.equal(context.get('route').destination, 'Destination');
});

test('rejects unknown and unset journey fields', () => {
  const context = new JourneyContext();
  assert.throws(() => context.set('unexpected', 'value'), /Unknown JourneyContext field/);
  assert.throws(() => context.get('seat'), /has not been selected yet/);
  assert.throws(() => context.set('seat', null), /cannot be empty/);
});

test('prefers an exact city autocomplete suggestion over matching suburbs', () => {
  const suggestions = [
    { label: 'Hyderabad, Telangana' },
    { label: 'Secunderabad, Hyderabad' },
    { label: 'Wonderla amusement park (hyderabad), Telangana' }
  ];

  assert.deepEqual(preferExactCitySuggestions(suggestions, 'hyderabad'), [
    { label: 'Hyderabad, Telangana' }
  ]);
});

test('keeps live suggestions when the query is not an exact city name', () => {
  const suggestions = [
    { label: 'Kukatpally, Hyderabad' },
    { label: 'Miyapur, Hyderabad' }
  ];

  assert.deepEqual(preferExactCitySuggestions(suggestions, 'Hyd'), suggestions);
});
