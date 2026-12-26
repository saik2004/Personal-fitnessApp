/**
 * Pure CommonJS helpers for Mon–Sun week math and Mesocycle week-chain generation.
 */

function formatYYYYMMDD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function parseLocalDate(dateInput) {
  if (!dateInput) return new Date();
  if (dateInput instanceof Date) {
    return new Date(dateInput.getFullYear(), dateInput.getMonth(), dateInput.getDate());
  }
  if (typeof dateInput === 'string') {
    const match = dateInput.match(/^(\d{4})-(\d{2})-(\d{2})/);
    if (match) {
      return new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]));
    }
    const parsed = new Date(dateInput);
    if (!Number.isNaN(parsed.getTime())) {
      return new Date(parsed.getFullYear(), parsed.getMonth(), parsed.getDate());
    }
  }
  const now = new Date();
  return new Date(now.getFullYear(), now.getMonth(), now.getDate());
}

/**
 * Returns the Monday (YYYY-MM-DD) of the Mon–Sun week containing dateInput.
 */
function getMondayYYYYMMDD(dateInput = new Date()) {
  const date = parseLocalDate(dateInput);
  const day = date.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diffToMonday);
  return formatYYYYMMDD(date);
}

/**
 * Adds a number of days to a YYYY-MM-DD string and returns YYYY-MM-DD.
 */
function addDaysYYYYMMDD(dateStr, days) {
  const date = parseLocalDate(dateStr);
  date.setDate(date.getDate() + days);
  return formatYYYYMMDD(date);
}

/**
 * Returns the integer number of weeks between two Monday YYYY-MM-DD strings.
 */
function diffWeeksBetweenMondays(startMondayStr, endMondayStr) {
  const start = parseLocalDate(startMondayStr);
  const end = parseLocalDate(endMondayStr);
  const utcStart = Date.UTC(start.getFullYear(), start.getMonth(), start.getDate());
  const utcEnd = Date.UTC(end.getFullYear(), end.getMonth(), end.getDate());
  const msPerWeek = 7 * 24 * 60 * 60 * 1000;
  return Math.floor((utcEnd - utcStart) / msPerWeek);
}

/**
 * Auto-generates a week chain from startRir down to 0 RIR, plus optional Deload week.
 */
function buildWeekChain(startRir = 3, includeDeload = true) {
  const clampedStart = Math.max(
    0,
    Math.min(10, Number.isFinite(Number(startRir)) ? Math.floor(Number(startRir)) : 3)
  );
  const weeks = [];
  let weekNumber = 1;

  for (let rir = clampedStart; rir >= 0; rir -= 1) {
    weeks.push({
      weekNumber,
      type: 'accumulation',
      targetRir: rir,
      label: `${rir} RIR`,
    });
    weekNumber += 1;
  }

  if (includeDeload) {
    weeks.push({
      weekNumber,
      type: 'deload',
      targetRir: null,
      label: 'Deload',
    });
  }

  return weeks;
}

/**
 * Normalizes an incoming mesocycle object with safe backward-compatible defaults.
 */
function normalizeMesocycle(input, existing = null) {
  if (!input && !existing) {
    return {
      enabled: false,
      cycleNumber: 1,
      name: 'Mesocycle 1',
      startRir: 3,
      includeDeload: true,
      currentWeekIndex: 0,
      weekStartedAt: null,
      weeks: [],
    };
  }

  const base = existing || {};
  const merged = { ...base, ...(input || {}) };
  const enabled = Boolean(merged.enabled);
  const cycleNumber = Math.max(1, Number(merged.cycleNumber) || 1);
  const startRir = Math.max(
    0,
    Math.min(10, Number.isFinite(Number(merged.startRir)) ? Number(merged.startRir) : 3)
  );
  const includeDeload = merged.includeDeload !== undefined ? Boolean(merged.includeDeload) : true;
  const name =
    typeof merged.name === 'string' && merged.name.trim()
      ? merged.name.trim()
      : `Mesocycle ${cycleNumber}`;

  let weeks = Array.isArray(merged.weeks)
    ? merged.weeks.map((w, idx) => {
        const type = w?.type === 'deload' ? 'deload' : 'accumulation';
        const hasRir =
          w?.targetRir !== undefined && w?.targetRir !== null && w?.targetRir !== '';
        const targetRir =
          type === 'deload' ? (hasRir ? Number(w.targetRir) : null) : hasRir ? Number(w.targetRir) : 0;
        const defaultLabel = type === 'deload' ? 'Deload' : `${targetRir} RIR`;
        return {
          weekNumber: Number(w?.weekNumber) || idx + 1,
          type,
          targetRir,
          label: typeof w?.label === 'string' && w.label.trim() ? w.label.trim() : defaultLabel,
        };
      })
    : [];

  if (enabled && weeks.length === 0) {
    weeks = buildWeekChain(startRir, includeDeload);
  }

  const maxIndex = Math.max(0, weeks.length - 1);
  const currentWeekIndex = Math.max(0, Math.min(maxIndex, Number(merged.currentWeekIndex) || 0));
  const weekStartedAt = enabled
    ? merged.weekStartedAt
      ? getMondayYYYYMMDD(merged.weekStartedAt)
      : getMondayYYYYMMDD(new Date())
    : merged.weekStartedAt || null;

  return {
    enabled,
    cycleNumber,
    name,
    startRir,
    includeDeload,
    currentWeekIndex,
    weekStartedAt,
    weeks,
  };
}

module.exports = {
  formatYYYYMMDD,
  parseLocalDate,
  getMondayYYYYMMDD,
  addDaysYYYYMMDD,
  diffWeeksBetweenMondays,
  buildWeekChain,
  normalizeMesocycle,
};
