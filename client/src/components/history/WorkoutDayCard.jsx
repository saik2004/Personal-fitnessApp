import { useState, useEffect } from 'react';
import {
  ChevronDown,
  ChevronRight,
  StickyNote,
  ArrowLeftRight,
  Clock,
  Dumbbell,
} from 'lucide-react';
import MuscleBadge from '../MuscleBadge';
import { getMuscleColor } from '../../config/muscleColors';
import { getRirBadgeClasses } from '../../utils/mesocycle';

function formatCardDate(dateStr, todayStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  const dateObj = new Date(y, m - 1, d);

  const formatted = dateObj.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
  });

  if (dateStr === todayStr) {
    return `Today · ${formatted}`;
  }

  const [ty, tm, td] = todayStr.split('-').map(Number);
  const yesterdayObj = new Date(ty, tm - 1, td - 1);
  const yesterdayStr = `${yesterdayObj.getFullYear()}-${String(
    yesterdayObj.getMonth() + 1
  ).padStart(2, '0')}-${String(yesterdayObj.getDate()).padStart(2, '0')}`;

  if (dateStr === yesterdayStr) {
    return `Yesterday · ${formatted}`;
  }

  const currentYear = Number(todayStr.split('-')[0]);
  if (y !== currentYear) {
    return `${formatted}, ${y}`;
  }

  return formatted;
}

function formatCompletedTime(completedAt) {
  if (!completedAt) return null;
  const parsed = new Date(completedAt);
  if (Number.isNaN(parsed.getTime())) return null;
  return parsed.toLocaleTimeString('en-US', {
    hour: 'numeric',
    minute: '2-digit',
  });
}

function formatSnapshotPill(snapshot) {
  if (!snapshot) return null;
  const isDeload =
    snapshot.phaseType === 'deload' ||
    String(snapshot.label || '').toLowerCase().includes('deload');

  if (isDeload) {
    return snapshot.cycleNumber ? `Meso ${snapshot.cycleNumber} · Deload` : 'Deload';
  }

  const rirText =
    snapshot.label ||
    (snapshot.targetRir !== undefined && snapshot.targetRir !== null
      ? `${snapshot.targetRir} RIR`
      : null);

  if (!rirText) return null;
  return snapshot.cycleNumber ? `Meso ${snapshot.cycleNumber} · ${rirText}` : rirText;
}

export default function WorkoutDayCard({
  workout,
  todayStr,
  defaultExpanded = false,
  onSelectExercise,
}) {
  const [isExpanded, setIsExpanded] = useState(defaultExpanded);

  useEffect(() => {
    setIsExpanded(defaultExpanded);
  }, [defaultExpanded, workout._id]);

  const exercises = Array.isArray(workout.exercises) ? workout.exercises : [];
  const totalExercises = exercises.length;
  const totalSets = exercises.reduce(
    (sum, ex) => sum + (Array.isArray(ex.sets) ? ex.sets.length : 0),
    0
  );

  // Unique muscle group color pips for quick Level 1 scan
  const uniqueMuscles = Array.from(
    new Set(exercises.map((ex) => ex.muscleGroup).filter(Boolean))
  ).slice(0, 5);

  const completedTime = formatCompletedTime(workout.completedAt);
  const snapshot = workout?.mesocycleSnapshot || null;
  const snapshotText = formatSnapshotPill(snapshot);

  return (
    <article className="overflow-hidden rounded-2xl border border-[#2A2A2A] bg-[#1E1E1E] transition-colors">
      {/* Level 1 — Split Day Card Header */}
      <button
        type="button"
        onClick={() => setIsExpanded((prev) => !prev)}
        className="flex w-full items-center justify-between gap-3 px-4 py-3.5 text-left transition-colors hover:bg-[#2A2A2A]/35 active:bg-[#2A2A2A]/50"
      >
        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <span className="text-xs font-medium text-[#9CA3AF]">
              {formatCardDate(workout.date, todayStr)}
            </span>
            {completedTime && (
              <span className="inline-flex items-center gap-1 text-[11px] text-[#9CA3AF]/80">
                <Clock className="h-3 w-3" />
                {completedTime}
              </span>
            )}
            {snapshot && snapshotText && (
              <span
                className={`inline-flex items-center rounded-full border px-2 py-0.5 text-[10px] font-medium tabular-nums ${getRirBadgeClasses(
                  snapshot
                )}`}
              >
                {snapshotText}
              </span>
            )}
          </div>

          <h3 className="mt-0.5 truncate text-base font-semibold text-white">
            {workout.splitDayLabel || 'Workout Session'}
          </h3>

          <div className="mt-1.5 flex flex-wrap items-center gap-2.5 text-xs text-[#9CA3AF]">
            <span className="inline-flex items-center gap-1">
              <Dumbbell className="h-3.5 w-3.5 text-[#007BFF]" />
              {totalExercises} {totalExercises === 1 ? 'exercise' : 'exercises'} ·{' '}
              {totalSets} {totalSets === 1 ? 'set' : 'sets'}
            </span>

            {uniqueMuscles.length > 0 && (
              <span className="inline-flex items-center gap-1">
                {uniqueMuscles.map((muscle) => (
                  <span
                    key={muscle}
                    title={muscle}
                    className="h-2 w-2 rounded-full"
                    style={{ backgroundColor: getMuscleColor(muscle) }}
                  />
                ))}
              </span>
            )}
          </div>
        </div>

        <div
          className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-[#121212] text-[#9CA3AF] transition-transform duration-200 ${
            isExpanded ? 'rotate-180 text-white' : ''
          }`}
        >
          <ChevronDown className="h-4 w-4" />
        </div>
      </button>

      {/* Level 2 — Exercise List */}
      {isExpanded && (
        <div className="border-t border-[#2A2A2A] bg-[#181818]">
          {exercises.length === 0 ? (
            <div className="px-4 py-5 text-center text-xs text-[#9CA3AF]">
              No exercises recorded in this session.
            </div>
          ) : (
            <ul className="divide-y divide-[#2A2A2A]">
              {exercises.map((exercise, index) => {
                const setCount = Array.isArray(exercise.sets)
                  ? exercise.sets.length
                  : 0;
                const hasNote = Boolean(exercise.note && exercise.note.trim());
                const wasSwapped = Boolean(exercise.wasSwapped);

                return (
                  <li key={`${exercise.exerciseId || exercise.name}-${index}`}>
                    <button
                      type="button"
                      onClick={() => onSelectExercise(workout, index)}
                      className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-[#2A2A2A]/40 active:bg-[#2A2A2A]/60"
                    >
                      <div className="min-w-0 flex-1">
                        <MuscleBadge
                          muscleGroup={exercise.muscleGroup}
                          exerciseName={exercise.name}
                        />
                      </div>

                      <div className="flex shrink-0 items-center gap-1.5">
                        {wasSwapped && (
                          <span
                            title={`Swapped from ${
                              exercise.swappedFromName || 'original exercise'
                            }`}
                            className="inline-flex items-center gap-1 rounded-md border border-amber-500/30 bg-amber-500/10 px-1.5 py-0.5 text-[10px] font-medium text-amber-400"
                          >
                            <ArrowLeftRight className="h-3 w-3" />
                            Swap
                          </span>
                        )}

                        {hasNote && (
                          <span
                            title="Has exercise note"
                            className="inline-flex items-center gap-1 rounded-md border border-[#007BFF]/30 bg-[#007BFF]/10 px-1.5 py-0.5 text-[10px] font-medium text-[#38BDF8]"
                          >
                            <StickyNote className="h-3 w-3" />
                            Note
                          </span>
                        )}

                        <span className="rounded-md bg-[#121212] px-2 py-0.5 text-[11px] font-medium text-[#9CA3AF]">
                          {setCount} {setCount === 1 ? 'set' : 'sets'}
                        </span>

                        <ChevronRight className="h-4 w-4 text-[#9CA3AF]/70" />
                      </div>
                    </button>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      )}
    </article>
  );
}
