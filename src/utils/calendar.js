export function randomizedTravelDateCandidates(today = new Date(), random = Math.random) {
  const candidates = Array.from({ length: 5 }, (_, index) => {
    const daysFromToday = index + 3;
    const date = new Date(today.getFullYear(), today.getMonth(), today.getDate());
    date.setDate(date.getDate() + daysFromToday);
    return { date, daysFromToday };
  });

  for (let index = candidates.length - 1; index > 0; index -= 1) {
    const swapIndex = Math.floor(random() * (index + 1));
    [candidates[index], candidates[swapIndex]] = [candidates[swapIndex], candidates[index]];
  }

  return candidates;
}
