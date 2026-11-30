// TIDEFALL's three-tide run: which tide we are on, and what carries from one to the next.
// Pearls, score and hearts all survive the climb from one fresh island to the next.
import { LEVELS, levelAt } from './levels.js';

const KEY = 'tidefall.progress';

let currentIndex = 0;
let state = {
  baseSeed: 20261128,
  level: 1,
  totalPearls: 0,
  scoreSeconds: 0,
  scorePearls: 0,
  scorePearlPoints: 0,
  scoreCoral: 0,
  scoreDamPoints: 0,
  scoreDamBlocks: 0,
  hearts: 3,
};

function safeParse(raw) {
  try {
    return raw ? JSON.parse(raw) : null;
  } catch {
    return null;
  }
}

export function loadProgress() {
  try {
    const parsed = safeParse(window.localStorage.getItem(KEY));
    if (parsed && typeof parsed === 'object') {
      state = { ...state, ...parsed };
      currentIndex = Math.max(0, Math.min(LEVELS.length - 1, (state.level || 1) - 1));
      return state;
    }
  } catch {
    // storage may be blocked; fall back to defaults
  }
  return null;
}

export function saveProgress(next) {
  if (next) state = { ...state, ...next };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(state));
  } catch {
    // best effort
  }
  return state;
}

export function resetProgress(baseSeed = 20261128) {
  state = {
    baseSeed,
    level: 1,
    totalPearls: 0,
    scoreSeconds: 0,
    scorePearls: 0,
    scorePearlPoints: 0,
    scoreCoral: 0,
    scoreDamPoints: 0,
    scoreDamBlocks: 0,
    hearts: 3,
  };
  currentIndex = 0;
  saveProgress(state);
  return state;
}

export function startLevel(n, baseSeed) {
  const index = Math.max(1, Math.min(LEVELS.length, n || 1)) - 1;
  currentIndex = index;
  if (baseSeed != null) state.baseSeed = baseSeed;
  state.level = index + 1;
  return LEVELS[index];
}

export function advanceLevel() {
  if (currentIndex < LEVELS.length - 1) {
    currentIndex += 1;
    state.level = currentIndex + 1;
    return LEVELS[currentIndex];
  }
  state.level = LEVELS.length;
  return null;
}

export function currentLevel() {
  return levelAt(currentIndex);
}

export function currentLevelIndex() {
  return currentIndex;
}

export function getState() {
  return state;
}

export function setState(patch) {
  state = { ...state, ...patch };
  return state;
}