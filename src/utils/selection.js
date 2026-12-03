export function randomItem(items, description) {
  if (!items.length) {
    throw new Error(`No selectable ${description} were found.`);
  }
  return items[Math.floor(Math.random() * items.length)];
}

export async function visibleEnabledLocators(locator) {
  const all = await locator.all();
  const available = [];
  for (const candidate of all) {
    if (await candidate.isVisible() && await candidate.isEnabled()) {
      available.push(candidate);
    }
  }
  return available;
}

export async function randomVisibleLocator(locator, description) {
  return randomItem(await visibleEnabledLocators(locator), description);
}

export async function locatorText(locator) {
  return (await locator.innerText()).replace(/\s+/g, ' ').trim();
}

export function normalizeText(value) {
  return value.replace(/\s+/g, ' ').trim().toLocaleLowerCase();
}

export function preferExactCitySuggestions(suggestions, query) {
  const normalizedQuery = normalizeText(query).replace(/[.,]/g, '');
  const exactMatches = suggestions.filter(({ label }) =>
    normalizeText(label.split(',')[0]).replace(/[.,]/g, '') === normalizedQuery
  );
  return exactMatches.length ? exactMatches : suggestions;
}
