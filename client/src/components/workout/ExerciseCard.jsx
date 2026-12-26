import {
  Play,
  Timer,
  RefreshCw,
  Plus,
  Trash2,
  Check,
  History,
  StickyNote,
} from 'lucide-react';
import MuscleBadge from '../MuscleBadge';
import { getMuscleColor } from '../../config/muscleColors';
import { getRirBadgeClasses } from '../../utils/mesocycle';

const formatDuration = (totalSeconds) => {
  if (!totalSeconds || totalSeconds <= 0) return null;
  const mins = Math.floor(totalSeconds / 60);
  const secs = totalSeconds % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

export default function ExerciseCard({
  exercise,
  previousSession,
  isLoadingPrevious,
  onOpenVideo,
  onOpenRestConfig,
  onOpenSwap,
  onDeleteExercise,
  onUpdateSet,
  onToggleSetDone,
  onAddSet,
  onDeleteSet,
  onUpdateNote,
}) {
  const hasVideo =
    exercise.videoType &&
    exercise.videoType !== 'none' &&
    Boolean(exercise.videoUrl);

  const formattedRest = formatDuration(exercise.defaultRestSeconds);
  const accentColor = getMuscleColor(exercise.muscleGroup);
  const prevSnapshot = previousSession?.mesocycleSnapshot || null;

  return (
    <div className="relative flex flex-col rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen overflow-hidden shadow-[0_14px_36px_rgba(0,0,0,0.5)]">
      {/* Crisp Top Muscle Telemetry Rail */}
       <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
        style={{
          background: `linear-gradient(90deg, transparent 0%, ${accentColor} 50%, transparent 100%)`,
          boxShadow: `0 0 14px ${accentColor}99`,
        }}
      />

      {/* Subtle Dot-Matrix & Muscle Color Spread */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div
        className="pointer-events-none absolute -top-14 -left-10 h-36 w-36 rounded-full opacity-[0.22] blur-3xl"
        style={{ backgroundColor: accentColor }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-24"
        style={{
          background: `linear-gradient(180deg, ${accentColor}16 0%, transparent 100%)`,
        }}
      />

      {/* Card Header */}
      <div className="relative z-[1] flex items-start justify-between gap-3 border-b border-[#252833] p-4">
        <div className="min-w-0 flex-1">
          <MuscleBadge
            muscleGroup={exercise.muscleGroup}
            exerciseName={exercise.name}
            name={exercise.name}
          />
          {exercise.wasSwapped && exercise.swappedFromName && (
            <div className="mt-2 inline-flex max-w-full items-center gap-1.5 rounded-full bg-pxs-accent/12 border border-pxs-accent/30 px-2.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-[0.08em] text-pxs-accent">
              <RefreshCw className="h-3 w-3 shrink-0" />
              <span className="truncate">
                Swapped from {exercise.swappedFromName}
              </span>
            </div>
          )}
        </div>

        {/* Header Action Icons */}
        <div className="flex shrink-0 items-center gap-1.5">
          {hasVideo && (
            <button
              type="button"
              onClick={() => onOpenVideo(exercise)}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-pxs-accent/15 border border-pxs-accent/40 pxs-sheen text-pxs-accent hover:bg-pxs-accent/22 active:scale-[0.96] transition"
              title="Watch form video"
              aria-label="Watch form video"
            >
              <Play className="h-4 w-4 fill-current" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenRestConfig}
            className={`flex h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-mono font-semibold tabular-nums pxs-sheen active:scale-[0.96] transition ${
              formattedRest
                ? 'border-pxs-accent/40 bg-pxs-accent/14 text-pxs-accent hover:bg-pxs-accent/20'
                : 'border-[#2C303D] bg-[#1E2028] text-[#9CA3AF] hover:border-[#3A3F50] hover:text-white'
            }`}
            title="Set per-exercise rest timer"
            aria-label="Set per-exercise rest timer"
          >
            <Timer className="h-4 w-4" />
            {formattedRest && <span>{formattedRest}</span>}
          </button>

          <button
            type="button"
            onClick={onOpenSwap}
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E2028] border border-[#2C303D] hover:border-[#3A3F50] hover:bg-[#242732] pxs-sheen text-[#9CA3AF] hover:text-white active:scale-[0.96] transition"
            title="Swap exercise for today"
            aria-label="Swap exercise for today"
          >
            <RefreshCw className="h-4 w-4" />
          </button>

          {exercise.isAddedMidSession === true &&
            typeof onDeleteExercise === 'function' && (
              <button
                type="button"
                onClick={onDeleteExercise}
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#1E2028] border border-[#2C303D] hover:border-[#EF4444]/45 hover:bg-[#EF4444]/12 pxs-sheen text-[#9CA3AF] hover:text-[#EF4444] active:scale-[0.96] transition"
                title="Remove added exercise"
                aria-label="Remove added exercise"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
        </div>
      </div>

      {/* Previous Session Block */}
      <div className="relative z-[1] border-b border-[#252833] bg-[#0F1015] px-4 py-3">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF]">
            <History className="h-3.5 w-3.5 text-pxs-accent" />
            <span>Previous Session</span>
          </div>
          {previousSession?.date && (
            <div className="flex items-center gap-1.5">
              <span className="font-mono text-[10px] tabular-nums text-[#9CA3AF]">
                {previousSession.date}
              </span>
              {prevSnapshot?.label && (
                <span
                  className={`inline-flex items-center rounded-full border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] tabular-nums ${getRirBadgeClasses(
                    prevSnapshot
                  )}`}
                >
                  {prevSnapshot.label}
                </span>
              )}
            </div>
          )}
        </div>

        {isLoadingPrevious ? (
          <p className="font-mono text-[11px] text-[#6B7280] animate-pulse">
            Loading last logged sets...
          </p>
        ) : !previousSession ? (
          <p className="text-xs text-[#6B7280]">
            No previous logs for this exercise yet.
          </p>
        ) : (
          <div className="space-y-1.5">
            {previousSession.wasSwapped && previousSession.swappedFromName && (
              <p className="font-mono text-[10px] uppercase tracking-[0.08em] text-pxs-accent">
                Previously swapped in for {previousSession.swappedFromName}
              </p>
            )}

            {previousSession.sets && previousSession.sets.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {previousSession.sets.map((s, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1A1C23] border border-[#2A2D39] px-2 py-1 text-xs font-mono tabular-nums"
                  >
                    <span className="text-[#6B7280]">#{idx + 1}</span>
                    <span className="font-semibold text-white">
                      {s.weight ?? 0}
                      <span className="font-normal text-[#9CA3AF]">kg</span>
                    </span>
                    <span className="text-[#4B5563]">×</span>
                    <span className="font-semibold text-white">
                      {s.reps ?? 0}
                    </span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#6B7280]">
                No sets recorded last time.
              </p>
            )}

                        {previousSession.note && (
              <p className="border-l-2 border-[#2E3240] pl-2.5 text-xs text-[#9CA3AF]">
                Note: {previousSession.note}
              </p>
            )}

          </div>
        )}
      </div>

      {/* Set Logging Table */}
      <div className="relative z-[1] p-4 space-y-3">
        <div className="grid grid-cols-[36px_1fr_1fr_42px_32px] items-center gap-2 px-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF]">
          <span className="text-center">Set</span>
          <span className="text-center">Weight (kg)</span>
          <span className="text-center">Reps</span>
          <span className="text-center">✓</span>
          <span className="sr-only">Delete</span>
        </div>

        <div className="space-y-2">
          {(exercise.sets || []).map((setItem, setIdx) => {
            const isDone = Boolean(setItem.done);
            return (
              <div
                key={setItem.id || setIdx}
                className={`grid grid-cols-[36px_1fr_1fr_42px_32px] items-center gap-2 rounded-xl border px-1.5 py-1.5 transition-colors ${
                  isDone
                    ? 'border-[#34D399]/35 bg-[#34D399]/[0.09]'
                    : 'border-[#252833] bg-[#0F1015] focus-within:border-pxs-accent/40'
                }`}
              >
                <span
                  className={`text-center text-xs font-mono font-bold tabular-nums ${
                    isDone ? 'text-[#34D399]' : 'text-[#9CA3AF]'
                  }`}
                >
                  {setIdx + 1}
                </span>

                <input
                  type="text"
                  inputMode="decimal"
                  placeholder="0"
                  value={setItem.weight}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/[^0-9.]/g, '');
                    onUpdateSet(setIdx, 'weight', cleaned);
                  }}
                  className={`w-full rounded-lg border px-2 py-2 text-center text-sm font-mono font-bold tabular-nums placeholder-[#4B5563] focus:outline-none transition ${
                    isDone
                      ? 'bg-[#121D1A] border-[#34D399]/25 text-[#ECFDF5] focus:border-[#34D399]/60'
                      : 'bg-[#1E2028] border-[#2E3240] text-white hover:border-[#3B4052] focus:border-pxs-accent focus:bg-[#22252F]'
                  }`}
                  aria-label={`Set ${setIdx + 1} weight`}
                />

                <input
                  type="text"
                  inputMode="numeric"
                  placeholder="0"
                  value={setItem.reps}
                  onChange={(e) => {
                    const cleaned = e.target.value.replace(/\D/g, '');
                    onUpdateSet(setIdx, 'reps', cleaned);
                  }}
                  className={`w-full rounded-lg border px-2 py-2 text-center text-sm font-mono font-bold tabular-nums placeholder-[#4B5563] focus:outline-none transition ${
                    isDone
                      ? 'bg-[#121D1A] border-[#34D399]/25 text-[#ECFDF5] focus:border-[#34D399]/60'
                      : 'bg-[#1E2028] border-[#2E3240] text-white hover:border-[#3B4052] focus:border-pxs-accent focus:bg-[#22252F]'
                  }`}
                  aria-label={`Set ${setIdx + 1} reps`}
                />

                <button
                  type="button"
                  onClick={() => onToggleSetDone(setIdx)}
                  className={`mx-auto flex h-9 w-9 items-center justify-center rounded-lg border transition-all active:scale-95 ${
                    isDone
                      ? 'border-[#34D399] bg-[#34D399] text-[#060608] shadow-[0_4px_14px_rgba(52,211,153,0.3)]'
                      : 'border-[#2E3240] bg-[#1E2028] pxs-sheen text-[#9CA3AF] hover:border-[#34D399]/50 hover:text-[#34D399]'
                  }`}
                  aria-label={
                    isDone
                      ? `Unmark set ${setIdx + 1}`
                      : `Complete set ${setIdx + 1}`
                  }
                >
                  <Check className="h-4 w-4 stroke-[2.75]" />
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteSet(setIdx)}
                  disabled={(exercise.sets || []).length <= 1}
                  className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-[#6B7280] hover:bg-[#EF4444]/12 hover:text-[#EF4444] disabled:opacity-25 disabled:pointer-events-none transition-colors"
                  aria-label={`Delete set ${setIdx + 1}`}
                >
                  <Trash2 className="h-4 w-4" />
                </button>
              </div>
            );
          })}
        </div>

        <button
          type="button"
          onClick={onAddSet}
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#2E3240] bg-[#16181F] py-2.5 font-mono text-[11px] font-semibold uppercase tracking-[0.12em] text-[#D1D5DB] hover:border-pxs-accent/50 hover:bg-pxs-accent/10 hover:text-pxs-accent active:scale-[0.98] transition"
        >
          <Plus className="h-4 w-4" />
          <span>Add Set</span>
        </button>

        {/* Per-Exercise Note */}
        <div className="pt-2 border-t border-[#252833]">
          <label className="flex items-center gap-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF] mb-1.5">
            <StickyNote className="h-3.5 w-3.5 text-[#6B7280]" />
            <span>Exercise Note</span>
          </label>
          <textarea
            rows={2}
            value={exercise.note || ''}
            onChange={(e) => onUpdateNote(e.target.value)}
            placeholder="Form cues, seat pin, tempo, or how it felt..."
            className="w-full resize-none rounded-xl bg-[#0F1015] border border-[#262934] px-3 py-2 text-xs text-white placeholder-[#6B7280] focus:border-pxs-accent/60 focus:outline-none transition"
          />
        </div>
      </div>
    </div>
  );
}
