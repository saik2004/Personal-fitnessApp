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
    <div className="flex flex-col rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] overflow-hidden shadow-lg">
      {/* Subtle Top Muscle Color Accent Line */}
      <div className="h-1 w-full" style={{ backgroundColor: accentColor }} />

      {/* Card Header */}
      <div className="flex items-start justify-between gap-3 border-b border-[#2A2A2A] p-4">
        <div className="min-w-0 flex-1">
          <MuscleBadge
            muscleGroup={exercise.muscleGroup}
            exerciseName={exercise.name}
            name={exercise.name}
          />
          {exercise.wasSwapped && exercise.swappedFromName && (
            <div className="mt-2 inline-flex items-center gap-1.5 rounded-full bg-[#007BFF]/15 border border-[#007BFF]/30 px-2.5 py-0.5 text-[11px] font-medium text-[#60A5FA]">
              <RefreshCw className="h-3 w-3" />
              <span className="truncate">Swapped from {exercise.swappedFromName}</span>
            </div>
          )}
        </div>

        {/* Header Action Icons */}
        <div className="flex shrink-0 items-center gap-1.5">
          {hasVideo && (
            <button
              type="button"
              onClick={() => onOpenVideo(exercise)}
              className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#121212] border border-[#2A2A2A] text-[#007BFF] hover:border-[#007BFF] transition-colors"
              title="Watch form video"
              aria-label="Watch form video"
            >
              <Play className="h-4 w-4 fill-current" />
            </button>
          )}

          <button
            type="button"
            onClick={onOpenRestConfig}
            className={`flex h-9 items-center gap-1 rounded-xl border px-2.5 text-xs font-mono font-semibold transition-colors ${
              formattedRest
                ? 'border-[#007BFF]/50 bg-[#007BFF]/15 text-[#60A5FA]'
                : 'border-[#2A2A2A] bg-[#121212] text-[#9CA3AF] hover:text-white'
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
            className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#121212] border border-[#2A2A2A] text-[#9CA3AF] hover:text-white hover:border-[#3A3A3A] transition-colors"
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
                className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#121212] border border-[#2A2A2A] text-[#9CA3AF] hover:border-red-500/50 hover:bg-red-500/10 hover:text-red-400 transition-colors"
                title="Remove added exercise"
                aria-label="Remove added exercise"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            )}
        </div>
      </div>

      {/* Previous Session Block */}
      <div className="border-b border-[#2A2A2A] bg-[#121212]/60 px-4 py-3">
        <div className="flex items-center justify-between gap-2 mb-1.5">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#9CA3AF]">
            <History className="h-3.5 w-3.5 text-[#007BFF]" />
            <span>Previous Session</span>
          </div>
          {previousSession?.date && (
            <div className="flex items-center gap-1.5">
              <span className="text-[11px] tabular-nums text-[#9CA3AF]">
                {previousSession.date}
              </span>
              {prevSnapshot?.label && (
                <span
                  className={`inline-flex items-center rounded-full border px-1.5 py-0.5 text-[10px] font-medium ${getRirBadgeClasses(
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
          <p className="text-xs text-[#9CA3AF] animate-pulse">Loading last logged sets...</p>
        ) : !previousSession ? (
          <p className="text-xs text-[#9CA3AF]">No previous logs for this exercise yet.</p>
        ) : (
          <div className="space-y-1.5">
            {previousSession.wasSwapped && previousSession.swappedFromName && (
              <p className="text-[11px] text-[#60A5FA]">
                Previously swapped in for {previousSession.swappedFromName}
              </p>
            )}

            {previousSession.sets && previousSession.sets.length > 0 ? (
              <div className="flex flex-wrap gap-1.5">
                {previousSession.sets.map((s, idx) => (
                  <span
                    key={idx}
                    className="inline-flex items-center gap-1 rounded-lg bg-[#1E1E1E] border border-[#2A2A2A] px-2 py-1 text-xs text-white font-mono"
                  >
                    <span className="text-[#9CA3AF]">#{idx + 1}</span>
                    <span>
                      {s.weight ?? 0}kg × {s.reps ?? 0}
                    </span>
                  </span>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#9CA3AF]">No sets recorded last time.</p>
            )}

            {previousSession.note && (
              <p className="text-xs text-[#9CA3AF] italic">
                Note: &ldquo;{previousSession.note}&rdquo;
              </p>
            )}
          </div>
        )}
      </div>

      {/* Set Logging Table */}
      <div className="p-4 space-y-3">
        <div className="grid grid-cols-[36px_1fr_1fr_42px_32px] items-center gap-2 px-1 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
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
                    ? 'border-emerald-500/40 bg-emerald-500/10'
                    : 'border-[#2A2A2A] bg-[#121212]'
                }`}
              >
                <span className="text-center text-xs font-mono font-semibold text-[#9CA3AF]">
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
                  className="w-full rounded-lg bg-[#1E1E1E] border border-[#2A2A2A] px-2 py-2 text-center text-sm font-mono font-semibold text-white placeholder-[#4B5563] focus:border-[#007BFF] focus:outline-none"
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
                  className="w-full rounded-lg bg-[#1E1E1E] border border-[#2A2A2A] px-2 py-2 text-center text-sm font-mono font-semibold text-white placeholder-[#4B5563] focus:border-[#007BFF] focus:outline-none"
                  aria-label={`Set ${setIdx + 1} reps`}
                />

                <button
                  type="button"
                  onClick={() => onToggleSetDone(setIdx)}
                  className={`mx-auto flex h-9 w-9 items-center justify-center rounded-lg border transition-all active:scale-95 ${
                    isDone
                      ? 'border-emerald-500 bg-emerald-500 text-white'
                      : 'border-[#2A2A2A] bg-[#1E1E1E] text-[#9CA3AF] hover:border-[#007BFF] hover:text-white'
                  }`}
                  aria-label={isDone ? `Unmark set ${setIdx + 1}` : `Complete set ${setIdx + 1}`}
                >
                  <Check className="h-4 w-4 stroke-[2.5]" />
                </button>

                <button
                  type="button"
                  onClick={() => onDeleteSet(setIdx)}
                  disabled={(exercise.sets || []).length <= 1}
                  className="mx-auto flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-red-500/15 hover:text-red-400 disabled:opacity-30 disabled:pointer-events-none transition-colors"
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
          className="flex w-full items-center justify-center gap-1.5 rounded-xl border border-dashed border-[#2A2A2A] bg-[#121212] py-2.5 text-xs font-semibold text-[#007BFF] hover:border-[#007BFF] hover:bg-[#007BFF]/5 transition-colors"
        >
          <Plus className="h-4 w-4" />
          <span>Add Set</span>
        </button>

        {/* Per-Exercise Note */}
        <div className="pt-2 border-t border-[#2A2A2A]">
          <label className="flex items-center gap-1.5 text-xs font-medium text-[#9CA3AF] mb-1.5">
            <StickyNote className="h-3.5 w-3.5" />
            <span>Exercise Note</span>
          </label>
          <textarea
            rows={2}
            value={exercise.note || ''}
            onChange={(e) => onUpdateNote(e.target.value)}
            placeholder="Form cues, seat pin, tempo, or how it felt..."
            className="w-full resize-none rounded-xl bg-[#121212] border border-[#2A2A2A] px-3 py-2 text-xs text-white placeholder-[#6B7280] focus:border-[#007BFF] focus:outline-none"
          />
        </div>
      </div>
    </div>
  );
}
