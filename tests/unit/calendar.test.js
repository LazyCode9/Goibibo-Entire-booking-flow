import assert from 'node:assert/strict';
import test from 'node:test';
import { randomizedTravelDateCandidates } from '../../src/utils/calendar.js';

test('generates only dates 3 through 7 days ahead and rolls into the next month', () => {
  const today = new Date(2026, 10, 26);
  const candidates = randomizedTravelDateCandidates(today, () => 0.999);
  const byOffset = new Map(candidates.map(({ daysFromToday, date }) => [daysFromToday, date]));

  assert.deepEqual([...byOffset.keys()].sort(), [3, 4, 5, 6, 7]);
  assert.equal(byOffset.get(3).getDate(), 29);
  assert.equal(byOffset.get(4).getDate(), 30);
  assert.equal(byOffset.get(5).getMonth(), 11);
  assert.equal(byOffset.get(5).getDate(), 1);
  assert.equal(byOffset.get(7).getMonth(), 11);
  assert.equal(byOffset.get(7).getDate(), 3);
  assert.equal(today.getDate(), 26);
});

test('randomizes the order used to choose an available date', () => {
  const candidates = randomizedTravelDateCandidates(new Date(2026, 10, 26), () => 0);

  assert.deepEqual(candidates.map(({ daysFromToday }) => daysFromToday), [4, 5, 6, 7, 3]);
});
