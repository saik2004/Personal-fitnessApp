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
    <div className="flex flex-col rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] overflow-hidden shadow-lg">
      <div className="h-1 w-full bg-[#007BFF]" />

      <div className="p-5 space-y-5">
        {/* Header */}
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 items-center justify-center rounded-2xl bg-[#007BFF]/15 text-[#007BFF]">
            <Flag className="h-5 w-5" />
          </div>
          <div>
            <h2 className="text-lg font-bold text-white">Finish Workout</h2>
            <p className="text-xs text-[#9CA3AF]">{splitDayLabel || 'Active Session'}</p>
          </div>
        </div>

        {/* Mini Recap Stats */}
        <div className="grid grid-cols-3 gap-2.5">
          <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] p-3 text-center">
            <p className="text-xl font-bold text-white">{totalExercises}</p>
            <p className="text-[11px] text-[#9CA3AF] mt-0.5">Exercises</p>
          </div>
          <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] p-3 text-center">
            <p className="text-xl font-bold text-emerald-400">
              {completedSets}
              <span className="text-xs font-normal text-[#9CA3AF]">/{totalSets}</span>
            </p>
            <p className="text-[11px] text-[#9CA3AF] mt-0.5">Sets Done</p>
          </div>
          <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] p-3 text-center">
            <p className="text-xl font-bold text-[#60A5FA]">{swappedCount}</p>
            <p className="text-[11px] text-[#9CA3AF] mt-0.5">Swapped</p>
          </div>
        </div>

        {/* Exercise Breakdown */}
        <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] divide-y divide-[#2A2A2A] max-h-60 overflow-y-auto">
          {exercises.length === 0 ? (
            <p className="p-4 text-center text-xs text-[#9CA3AF]">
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
                      className="h-3.5 w-1 shrink-0 rounded-full"
                      style={{ backgroundColor: color }}
                    />
                    <div className="min-w-0">
                      <p className="truncate text-xs font-medium text-white">{ex.name}</p>
                      {ex.wasSwapped && (
                        <p className="flex items-center gap-1 text-[10px] text-[#60A5FA]">
                          <RefreshCw className="h-2.5 w-2.5" />
                          <span>Swapped</span>
                        </p>
                      )}
                    </div>
                  </div>
                  <span
                    className={`shrink-0 text-xs font-mono font-semibold ${
                      done > 0 ? 'text-emerald-400' : 'text-[#9CA3AF]'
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
          <div className="flex items-start gap-2 rounded-xl border border-red-500/30 bg-red-500/10 p-3 text-xs text-red-300">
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
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-[#2A2A2A] bg-[#121212] py-3 text-xs font-semibold text-white hover:border-[#007BFF] transition-colors disabled:opacity-50"
          >
            <Plus className="h-4 w-4 text-[#007BFF]" />
            <span>Add Another Exercise</span>
          </button>

          <button
            type="button"
            onClick={onFinishWorkout}
            disabled={isSaving || exercises.length === 0}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#007BFF] py-3.5 text-sm font-bold text-white shadow-lg shadow-[#007BFF]/25 hover:bg-[#0069D9] active:scale-[0.99] transition-all disabled:opacity-50"
          >
            <CheckCircle2 className="h-5 w-5" />
            <span>{isSaving ? 'Saving Workout...' : 'Finish & Save Workout'}</span>
          </button>
        </div>
      </div>
    </div>
  );
}
