import { CheckCircle2, Flag, Plus, RefreshCw, AlertCircle } from 'lucide-react';
import { getMuscleColor } from '../../config/muscleColors';

export default function FinishWorkoutCard({
  splitDayLabel,
  exercises = [],
  isSaving,
  saveError,
  onAddExercise,
  onFinishWorkout,
}) {
  const totalExercises = exercises.length;
  const totalSets = exercises.reduce((acc, ex) => acc + (ex.sets?.length || 0), 0);
  const completedSets = exercises.reduce(
    (acc, ex) => acc + (ex.sets?.filter((s) => s.done).length || 0),
    0
  );
  const swappedCount = exercises.filter((ex) => ex.wasSwapped).length;

  return (
    <div className="relative flex flex-col rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen overflow-hidden shadow-[0_14px_36px_rgba(0,0,0,0.5)]">
      {/* Top Accent Telemetry Rail */}
      <div
        className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
        style={{
          background:
            'linear-gradient(90deg, transparent 0%, var(--pxs-accent) 50%, transparent 100%)',
          boxShadow: '0 0 14px rgba(var(--pxs-accent-rgb), 0.6)',
        }}
      />

      {/* Subtle Dot-Matrix & Accent Spread */}
      <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
      <div
        className="pointer-events-none absolute -top-14 -left-10 h-36 w-36 rounded-full opacity-[0.22] blur-3xl"
        style={{ backgroundColor: 'var(--pxs-accent)' }}
      />
      <div
        className="pointer-events-none absolute inset-x-0 top-0 h-24"
        style={{
          background:
            'linear-gradient(180deg, rgba(var(--pxs-accent-rgb), 0.1) 0%, transparent 100%)',
        }}
      />

      <div className="relative z-[1] p-5 space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3.5">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-pxs-accent/15 border border-pxs-accent/35 pxs-sheen text-pxs-accent shadow-[0_0_18px_rgba(var(--pxs-accent-rgb),0.18)]">
            <Flag className="h-5 w-5" />
          </div>
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-pxs-accent">
              Session Recap
            </p>
            <h2 className="text-lg font-extrabold tracking-tight text-white leading-tight">
              Finish Workout
            </h2>
            <p className="truncate text-xs text-[#9CA3AF]">
              {splitDayLabel || 'Active Session'}
            </p>
          </div>
        </div>

        {/* Mini Recap Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#0F1015] border border-[#252833] p-3 text-center">
            <p className="text-xl font-extrabold tracking-tight tabular-nums text-white">
              {totalExercises}
            </p>
            <p className="mt-1 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF]">
              Exercises
            </p>
          </div>
          <div className="rounded-xl bg-[#0F1015] border border-[#252833] p-3 text-center">
            <p className="text-xl font-extrabold tracking-tight tabular-nums text-[#34D399]">
              {completedSets}
              <span className="text-xs font-semibold text-[#6B7280]">
                /{totalSets}
              </span>
            </p>
            <p className="mt-1 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF]">
              Sets Done
            </p>
          </div>
          <div className="rounded-xl bg-[#0F1015] border border-[#252833] p-3 text-center">
            <p className="text-xl font-extrabold tracking-tight tabular-nums text-pxs-accent">
              {swappedCount}
            </p>
            <p className="mt-1 font-mono text-[9px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF]">
              Swapped
            </p>
          </div>
        </div>

        {/* Exercise Breakdown */}
        <div className="rounded-xl bg-[#0F1015] border border-[#252833] divide-y divide-[#22252F] max-h-60 overflow-y-auto no-scrollbar">
          {exercises.length === 0 ? (
            <p className="p-4 text-center text-xs text-[#6B7280]">
              No exercises logged yet. Add an exercise before finishing.
            </p>
          ) : (
            exercises.map((ex, idx) => {
              const done = ex.sets?.filter((s) => s.done).length || 0;
              const total = ex.sets?.length || 0;
              const color = getMuscleColor(ex.muscleGroup);
              return (
                <div
                  key={ex.uid || idx}
                  className="flex items-center justify-between gap-3 px-3.5 py-2.5"
                >
                  <div className="flex items-center gap-2.5 min-w-0">
                    <span
                      className="h-3.5 w-[3px] shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-semibold text-white">
                        {ex.name}
                      </p>
                      {ex.wasSwapped && (
                        <p className="flex items-center gap-1 font-mono text-[10px] uppercase tracking-[0.08em] text-pxs-accent">
                          <RefreshCw className="h-2.5 w-2.5" />
                          <span>Swapped</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 rounded-md border px-2 py-0.5 font-mono text-[11px] font-semibold tabular-nums ${
                      done > 0
                        ? 'bg-[#34D399]/12 border-[#34D399]/30 text-[#34D399]'
                        : 'bg-[#1A1C23] border-[#2A2D39] text-[#9CA3AF]'
                    }`}
                  >
                    {done}/{total} sets
                  </span>
                </div>
              );
            })
          )}
        </div>

        {saveError && (
          <div className="flex items-start gap-2 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-3 text-xs text-[#EF4444]">
            <AlertCircle className="h-4 w-4 shrink-0 mt-0.5" />
            <span>{saveError}</span>
          </div>
        )}

        {/* Actions */}
        <div className="space-y-2.5">
          <button
            type="button"
            onClick={onAddExercise}
            disabled={isSaving}
            className="flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl border border-[#2C303D] bg-[#1E2028] hover:border-[#3A3F50] hover:bg-[#242732] pxs-sheen text-xs font-semibold text-white active:scale-[0.98] transition disabled:opacity-50"
          >
            <Plus className="h-4 w-4 text-pxs-accent" />
            <span>Add Another Exercise</span>
          </button>

          <button
            type="button"
            onClick={onFinishWorkout}
            disabled={isSaving || exercises.length === 0}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-pxs-accent hover:brightness-110 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.32),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-50"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>{isSaving ? 'Saving Workout...' : 'Finish & Save Workout'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
