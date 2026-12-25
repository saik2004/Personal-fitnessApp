export const MUSCLE_COLORS = {
  Chest: '#EC4899',
  Back: '#38BDF8',
  Legs: '#10B981',
  Shoulders: '#F59E0B',
  Arms: '#A855F7',
  Core: '#EF4444',
};

export const MUSCLE_GROUPS = Object.keys(MUSCLE_COLORS);

export const DEFAULT_MUSCLE_COLOR = '#9CA3AF';

export function getMuscleColor(muscleGroup) {
  if (!muscleGroup || typeof muscleGroup !== 'string') {
    return DEFAULT_MUSCLE_COLOR;
  }

  const exactMatch = MUSCLE_COLORS[muscleGroup];
  if (exactMatch) return exactMatch;

  const normalized = muscleGroup.trim().toLowerCase();
  const matchedKey = MUSCLE_GROUPS.find(
    (group) => group.toLowerCase() === normalized
  );

  return matchedKey ? MUSCLE_COLORS[matchedKey] : DEFAULT_MUSCLE_COLOR;
}
