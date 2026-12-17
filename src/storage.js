const STORAGE_KEY = 'g0554_luthier_records_v1';

function defaultRecords() {
  return {
    level1: { bestScore: 0, bestTimeLeft: 0 },
    level2: { bestScore: 0, bestTimeLeft: 0 },
  };
}

/**
 * Loads per-level best score and best remaining time from localStorage.
 */
export function loadRecords() {
  try {
    const raw = window.localStorage.getItem(STORAGE_KEY);
    if (!raw) return defaultRecords();
    const parsed = JSON.parse(raw);
    return {
      level1: {
        bestScore: Number(parsed?.level1?.bestScore) || 0,
        bestTimeLeft: Number(parsed?.level1?.bestTimeLeft) || 0,
      },
      level2: {
        bestScore: Number(parsed?.level2?.bestScore) || 0,
        bestTimeLeft: Number(parsed?.level2?.bestTimeLeft) || 0,
      },
    };
  } catch {
    return defaultRecords();
  }
}

/**
 * Updates and persists best score and best remaining time for a cleared level.
 * @param {1 | 2} level
 * @param {number} score
 * @param {number} timeLeft
 */
export function saveLevelRecord(level, score, timeLeft) {
  const records = loadRecords();
  const key = level === 2 ? 'level2' : 'level1';
  records[key].bestScore = Math.max(records[key].bestScore, Math.round(score));
  records[key].bestTimeLeft = Math.max(records[key].bestTimeLeft, Number(timeLeft.toFixed(1)));

  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(records));
  } catch {
    // Ignore storage quota or private mode errors
  }
  return records;
}
