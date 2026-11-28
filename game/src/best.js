// Best score, remembered between runs. Storage can be missing, blocked or full (private windows,
// file:// pages), so every read and write is a guess that may fail: the run is worth more than the
// record of it.

const KEY = 'tidefall.best';

export function loadBest() {
  try {
    const stored = Number.parseInt(window.localStorage.getItem(KEY) ?? '', 10);
    return Number.isFinite(stored) && stored > 0 ? stored : 0;
  } catch {
    return 0;
  }
}

/** Record a finished run. Returns the best score after the write, whatever happened to it. */
export function saveBest(total) {
  const previous = loadBest();
  if (total <= previous) return previous;
  try {
    window.localStorage.setItem(KEY, String(total));
  } catch {
    // No storage: the session still remembers the best it saw.
  }
  return total;
}
