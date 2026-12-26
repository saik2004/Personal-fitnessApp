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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060608]/80 backdrop-blur-md p-0 sm:p-4"
      onClick={!isSaving ? onClose : undefined}
    >
      <div
        className="relative w-full max-w-sm overflow-hidden rounded-t-3xl sm:rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-5 pb-safe shadow-[0_24px_64px_rgba(0,0,0,0.85)] space-y-4"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Amber Warning Telemetry Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, #F59E0B 50%, transparent 100%)',
            boxShadow: '0 0 14px rgba(245, 158, 11, 0.55)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div className="pointer-events-none absolute -top-12 -left-10 h-32 w-32 rounded-full bg-[#F59E0B] opacity-[0.16] blur-3xl" />

        {/* Header */}
        <div className="relative z-[1] flex items-start justify-between gap-3">
          <div className="flex items-start gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#F59E0B]/15 border border-[#F59E0B]/35 pxs-sheen text-[#F59E0B]">
              <AlertTriangle className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#F59E0B]">
                Session Interrupt
              </p>
              <h3 className="text-base font-bold tracking-tight text-white leading-tight">
                End Workout Early?
              </h3>
              <p className="mt-1 text-xs text-[#9CA3AF] leading-relaxed">
                Choose whether to save your progress so far or discard today&apos;s session.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1E2028] hover:bg-[#242732] border border-[#2C303D] hover:border-[#3A3F50] pxs-sheen text-[#9CA3AF] hover:text-white active:scale-[0.98] transition disabled:opacity-40"
            aria-label="Close end session dialog"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Progress Summary */}
        <div className="relative z-[1] grid grid-cols-2 gap-2.5">
          <div className="rounded-xl bg-[#0F1015] border border-[#252833] p-3 text-center">
            <p className="text-xl font-extrabold tracking-tight tabular-nums text-white">
              {completedExercises.length}
            </p>
            <p className="mt-1 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF]">
              Completed Exercises
            </p>
          </div>
          <div className="rounded-xl bg-[#0F1015] border border-[#252833] p-3 text-center">
            <p className="text-xl font-extrabold tracking-tight tabular-nums text-[#34D399]">
              {completedSetsCount}
            </p>
            <p className="mt-1 font-mono text-[9px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF]">
              Completed Sets
            </p>
          </div>
        </div>

        {!hasCompletedSets && (
          <p className="relative z-[1] rounded-xl bg-[#0F1015] border border-[#252833] px-3.5 py-2.5 text-center text-xs text-[#9CA3AF]">
            No sets have been ticked (✓) yet, so there is nothing completed to save.
          </p>
        )}

        {saveError && (
          <p className="relative z-[1] rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-[#EF4444]">
            {saveError}
          </p>
        )}

        {/* Action Buttons */}
        <div className="relative z-[1] space-y-2.5 pt-1 pb-1 sm:pb-0">
          <button
            type="button"
            onClick={onSaveCompleted}
            disabled={!hasCompletedSets || isSaving}
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-pxs-accent hover:brightness-110 px-4 text-sm font-semibold tabular-nums text-white shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-40 disabled:pointer-events-none"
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
            className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 hover:border-[#EF4444]/55 hover:bg-[#EF4444]/18 pxs-sheen px-4 text-sm font-semibold text-[#EF4444] active:scale-[0.98] transition disabled:opacity-40"
          >
            <Trash2 className="h-4 w-4" />
            <span>Don&apos;t Log Today&apos;s Session</span>
          </button>

          <button
            type="button"
            onClick={onClose}
            disabled={isSaving}
            className="min-h-[44px] w-full rounded-xl border border-[#282B36] bg-[#0F1015] hover:bg-[#1E2028] hover:border-[#3A3F50] px-4 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF] hover:text-white active:scale-[0.98] transition disabled:opacity-40"
          >
            Cancel &amp; Keep Training
          </button>
        </div>
      </div>
    </div>
  );
}
