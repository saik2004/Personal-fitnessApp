import { AlertTriangle, CheckCircle2, Trash2, X } from 'lucide-react';

export default function EndSessionModal({
  isOpen,
  onClose,
  exercises = [],
  isSaving = false,
  saveError = '',
  onSaveCompleted,
  onDiscardSession,
}) {
  if (!isOpen) return null;

  const completedExercises = exercises.filter((ex) =>
    (ex.sets || []).some((s) => s.done)
  );
  const completedSetsCount = exercises.reduce(
    (acc, ex) => acc + (ex.sets || []).filter((s) => s.done).length,
    0
  );
  const hasCompletedSets = completedSetsCount > 0;

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={!isSaving ? onClose : undefined}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-5 shadow-2xl space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3">
          <div className="flex items-center gap-2.5">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-amber-500/15 text-amber-400">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-bold text-white">End Workout Early?</h3>
              <p className="text-xs text-[#9CA3AF]">
                Choose whether to save your progress so far or discard today&apos;s session.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#2A2A2A] hover:text-white transition-colors disabled:opacity-40"
            aria-label="Close end session dialog"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Progress Summary */}
        <div className="grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] p-3 text-center">
            <p className="text-lg font-bold text-white">{completedExercises.length}</p>
            <p className="text-[11px] text-[#9CA3AF]">Completed Exercises</p>
          </div>
          <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] p-3 text-center">
            <p className="text-lg font-bold text-emerald-400">{completedSetsCount}</p>
            <p className="text-[11px] text-[#9CA3AF]">Completed Sets</p>
          </div>
        </div>

        {!hasCompletedSets && (
          <p className="rounded-xl bg-[#121212] border border-[#2A2A2A] px-3 py-2 text-center text-xs text-[#9CA3AF]">
            No sets have been ticked (✓) yet, so there is nothing completed to save.
          </p>
        )}

        {saveError && (
          <p className="rounded-xl border border-red-500/30 bg-red-500/10 px-3 py-2 text-xs text-red-300">
            {saveError}
          </p>
        )}

        {/* Action Buttons */}
        <div className="space-y-2.5 pt-1">
          <button
            type="button"
            onClick={onSaveCompleted}
            disabled={!hasCompletedSets || isSaving}
            className="flex w-full items-center justify-center gap-2 rounded-xl bg-[#007BFF] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0069D9] active:scale-[0.99] transition-all disabled:opacity-40 disabled:pointer-events-none"
          >
            <CheckCircle2 className="h-4 w-4" />
            <span>
              {isSaving
                ? 'Saving Completed...'
                : `Save Completed (${completedExercises.length} ex)`}
            </span>
          </button>

          <button
            type="button"
            onClick={onDiscardSession}
            disabled={isSaving}
            className="flex w-full items-center justify-center gap-2 rounded-xl border border-red-500/40 bg-red-500/10 px-4 py-3 text-sm font-semibold text-red-400 hover:bg-red-500/20 active:scale-[0.99] transition-all disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
            <span>Don&apos;t Log Today&apos;s Session</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="w-full rounded-xl border border-[#2A2A2A] bg-[#121212] px-4 py-2.5 text-xs font-semibold text-[#9CA3AF] hover:text-white transition-colors disabled:opacity-40"
          >
            Cancel &amp; Keep Training
          </button>
        </div>
      </div>
    </div>
  );
}
