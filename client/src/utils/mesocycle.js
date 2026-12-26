/**
 * Pure ESM helpers for Mesocycle week-chain generation, Mon–Sun boundary detection,
 * subtle RIR/Deload Tailwind v3 badge classes, and WorkoutLog snapshot building.
 */

export function formatYYYYMMDD(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function parseLocalDate(dateInput) {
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
export function getMondayYYYYMMDD(dateInput = new Date()) {
  const date = parseLocalDate(dateInput);
  const day = date.getDay(); // 0 = Sun, 1 = Mon, ..., 6 = Sat
  const diffToMonday = day === 0 ? -6 : 1 - day;
  date.setDate(date.getDate() + diffToMonday);
  return formatYYYYMMDD(date);
}

/**
 * Auto-generates week chain from startRir down to 0 RIR + optional Deload.
 * Example: startRir=3, includeDeload=true -> 3 RIR -> 2 RIR -> 1 RIR -> 0 RIR -> Deload
 */
export function generateMesocycleWeeks(startRir = 3, includeDeload = true) {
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

export function createDefaultMesocycle() {
  return {
    enabled: false,
    cycleNumber: 1,
    name: 'Mesocycle 1',
    startRir: 3,
    includeDeload: true,
    currentWeekIndex: 0,
    weekStartedAt: getMondayYYYYMMDD(new Date()),
    weeks: generateMesocycleWeeks(3, true),
  };
}

/**
 * Safely returns the active week object from a split's mesocycle.
 */
export function getCurrentMesocycleWeek(mesocycle) {
  if (!mesocycle?.enabled || !Array.isArray(mesocycle?.weeks) || mesocycle.weeks.length === 0) {
    return null;
  }
  const idx = Math.max(
    0,
    Math.min(mesocycle.weeks.length - 1, Number(mesocycle.currentWeekIndex) || 0)
  );
  return mesocycle.weeks[idx] || null;
}

/**
 * Safely returns the next week object in the chain, or null if at the final week.
 */
export function getNextMesocycleWeek(mesocycle) {
  if (!mesocycle?.enabled || !Array.isArray(mesocycle?.weeks)) return null;
  const nextIdx = (Number(mesocycle.currentWeekIndex) || 0) + 1;
  if (nextIdx >= mesocycle.weeks.length) return null;
  return mesocycle.weeks[nextIdx] || null;
}

/**
 * Returns true if mesocycle is enabled and weekStartedAt falls in an earlier Mon–Sun week.
 */
export function isNewWeekPromptDue(mesocycle, referenceDate = new Date()) {
  if (!mesocycle?.enabled || !mesocycle?.weekStartedAt) return false;
  const startedMonday = getMondayYYYYMMDD(mesocycle.weekStartedAt);
  const currentMonday = getMondayYYYYMMDD(referenceDate);
  return startedMonday < currentMonday;
}

/**
 * Returns true when the current week is a 0 RIR accumulation week.
 */
export function isCurrentWeekZeroRir(mesocycle) {
  const current = getCurrentMesocycleWeek(mesocycle);
  if (!current) return false;
  return current.type === 'accumulation' && Number(current.targetRir) === 0;
}

/**
 * Returns subtle Tailwind v3 badge classes:
 * - 3–2 RIR (or >= 2): blue
 * - 1 RIR: amber
 * - 0 RIR: red
 * - Deload: emerald
 */
export function getRirBadgeClasses(weekOrSnapshot) {
  if (!weekOrSnapshot) {
    return 'bg-[#2A2A2A] text-neutral-300 border-[#3A3A3A]';
  }
  const phase = weekOrSnapshot?.phaseType || weekOrSnapshot?.type;
  const label = String(weekOrSnapshot?.label || '').toLowerCase();

  if (phase === 'deload' || label.includes('deload')) {
    return 'bg-emerald-500/15 text-emerald-400 border-emerald-500/30';
  }

  const rir = weekOrSnapshot?.targetRir;
  if (rir === 0 || label.startsWith('0 ')) {
    return 'bg-red-500/15 text-red-400 border-red-500/30';
  }
  if (rir === 1 || label.startsWith('1 ')) {
    return 'bg-amber-500/15 text-amber-400 border-amber-500/30';
  }
  return 'bg-[#007BFF]/15 text-[#4DA3FF] border-[#007BFF]/35';
}

/**
 * Builds the mesocycleSnapshot payload to attach to POST /api/workouts, or null if disabled.
 */
export function buildMesocycleSnapshot(split) {
  const meso = split?.mesocycle;
  if (!meso?.enabled) return null;
  const week = getCurrentMesocycleWeek(meso);
  if (!week) return null;

  return {
    cycleNumber: Number(meso.cycleNumber) || 1,
    mesocycleName: meso.name || `Mesocycle ${meso.cycleNumber || 1}`,
    weekNumber: Number(week.weekNumber) || (Number(meso.currentWeekIndex) || 0) + 1,
    phaseType: week.type === 'deload' ? 'deload' : 'accumulation',
    targetRir: week.targetRir !== undefined ? week.targetRir : null,
    label: week.label || (week.type === 'deload' ? 'Deload' : `${week.targetRir ?? 0} RIR`),
  };
}
