const JOURNEY_KEYS = new Set([
  'route',
  'travelDate',
  'visibleBusCount',
  'selectedBus',
  'boardingPoint',
  'droppingPoint',
  'seat',
  'fare',
  'filters',
  'insurance',
  'saveBillingDetails',
  'traveller',
  'contact',
  'billing',
  'bookingDocument'
]);

export class JourneyContext {
  #state = Object.create(null);

  set(key, value) {
    if (!JOURNEY_KEYS.has(key)) {
      throw new Error(`Unknown JourneyContext field: ${key}`);
    }
    if (value === undefined || value === null) {
      throw new TypeError(`JourneyContext.${key} cannot be empty.`);
    }
    if (typeof value === 'string' && !value.trim()) {
      throw new TypeError(`JourneyContext.${key} cannot be empty.`);
    }
    this.#state[key] = structuredClone(value);
  }

  get(key) {
    if (!JOURNEY_KEYS.has(key)) {
      throw new Error(`Unknown JourneyContext field: ${key}`);
    }
    if (!(key in this.#state)) {
      throw new Error(`JourneyContext.${key} has not been selected yet.`);
    }
    return structuredClone(this.#state[key]);
  }

  snapshot() {
    return structuredClone(this.#state);
  }
}
