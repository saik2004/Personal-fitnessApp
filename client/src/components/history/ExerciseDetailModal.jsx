import { useState, useEffect } from 'react';
import {
  X,
  ArrowLeftRight,
  StickyNote,
  Pencil,
  Trash2,
  Plus,
  Check,
  AlertTriangle,
  Loader2,
} from 'lucide-react';
import MuscleBadge from '../MuscleBadge';
import { getMuscleColor } from '../../config/muscleColors';

function formatModalDate(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

export default function ExerciseDetailModal({
  workout,
  exerciseIndex,
  onClose,
  onSaveExercise,
  onDeleteWorkout,
}) {
  const exercise = workout?.exercises?.[exerciseIndex];

  const [isEditing, setIsEditing] = useState(false);
  const [draftSets, setDraftSets] = useState([]);
  const [draftNote, setDraftNote] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);
  const [isDeleting, setIsDeleting] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  useEffect(() => {
    if (!exercise) return;
    setDraftSets(
      (exercise.sets || []).map((s) => ({
        weight: s.weight ?? '',
        reps: s.reps ?? '',
        done: s.done !== undefined ? Boolean(s.done) : true,
      }))
    );
    setDraftNote(exercise.note || '');
    setIsEditing(false);
    setConfirmDelete(false);
    setErrorMsg('');
  }, [workout?._id, exerciseIndex, exercise]);

  if (!workout || !exercise) return null;

  const muscleColor = getMuscleColor(exercise.muscleGroup);

  const handleSetFieldChange = (idx, field, value) => {
    setDraftSets((prev) =>
      prev.map((row, i) => (i === idx ? { ...row, [field]: value } : row))
    );
  };

  const handleAddSetRow = () => {
    const lastSet = draftSets[draftSets.length - 1];
    setDraftSets((prev) => [
      ...prev,
      {
        weight: lastSet ? lastSet.weight : '',
        reps: lastSet ? lastSet.reps : '',
        done: true,
      },
    ]);
  };

  const handleRemoveSetRow = (idx) => {
    setDraftSets((prev) => prev.filter((_, i) => i !== idx));
  };

  const handleSave = async () => {
    setErrorMsg('');
    setIsSaving(true);
    try {
      const sanitizedSets = draftSets.map((row) => ({
        weight: row.weight === '' ? 0 : Number(row.weight),
        reps: row.reps === '' ? 0 : Number(row.reps),
        done: row.done !== undefined ? Boolean(row.done) : true,
      }));

      await onSaveExercise(workout, exerciseIndex, {
        sets: sanitizedSets,
        note: draftNote.trim(),
      });
      setIsEditing(false);
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to save changes. Please try again.'
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleConfirmDelete = async () => {
    setErrorMsg('');
    setIsDeleting(true);
    try {
      await onDeleteWorkout(workout);
    } catch (err) {
      setErrorMsg(
        err?.response?.data?.message ||
          err?.message ||
          'Failed to delete workout log. Please try again.'
      );
      setIsDeleting(false);
    }
  };

  const sets = Array.isArray(exercise.sets) ? exercise.sets : [];

  return (
    <div
      className="fixed inset-0 z-50 flex items-end justify-center bg-[#060608]/80 backdrop-blur-md sm:items-center sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-label={`${exercise.name} details`}
    >
      {/* Backdrop click to close */}
      <button
        type="button"
        aria-label="Close modal"
        onClick={onClose}
        className="fixed inset-0 cursor-default"
      />

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#282B36] bg-gradient-to-b from-[#1A1C22] to-[#13141A] pxs-sheen shadow-[0_24px_64px_rgba(0,0,0,0.85)] sm:rounded-2xl pb-safe">
        {/* Top Muscle Telemetry Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-20 h-[2px]"
          style={{
            background: `linear-gradient(90deg, transparent 0%, ${muscleColor} 50%, transparent 100%)`,
            boxShadow: `0 0 14px ${muscleColor}99`,
          }}
        />
        {/* Subtle Dot-Matrix & Muscle Color Spread */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div
          className="pointer-events-none absolute -top-12 -left-10 h-32 w-32 rounded-full opacity-[0.2] blur-3xl"
          style={{ backgroundColor: muscleColor }}
        />
        <div
          className="pointer-events-none absolute inset-x-0 top-0 h-20"
          style={{
            background: `linear-gradient(180deg, ${muscleColor}16 0%, transparent 100%)`,
          }}
        />

        {/* Header */}
        <div className="relative z-10 flex items-start justify-between gap-3 border-b border-[#252833] px-5 py-4 shrink-0">
          <div className="min-w-0 flex-1">
            <p className="mb-1.5 font-mono text-[11px] font-medium tabular-nums text-[#9CA3AF]">
              {workout.splitDayLabel || 'Workout'} · {formatModalDate(workout.date)}
            </p>
            <MuscleBadge
              muscleGroup={exercise.muscleGroup}
              exerciseName={exercise.name}
            />
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close"
            className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#2C303D] bg-[#1E2028] hover:border-[#3A3F50] hover:bg-[#242732] text-[#9CA3AF] hover:text-white active:scale-95 transition"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="relative z-10 flex-1 space-y-4 overflow-y-auto no-scrollbar px-5 py-4">
          {/* Swap Details Banner */}
          {exercise.wasSwapped && (
            <div className="flex items-start gap-2.5 rounded-xl border border-[#F59E0B]/30 bg-[#F59E0B]/10 px-3.5 py-2.5 text-xs">
              <ArrowLeftRight className="mt-0.5 h-4 w-4 shrink-0 text-[#F59E0B]" />
              <div>
                <p className="font-semibold text-[#FCD34D]">Swapped Exercise</p>
                <p className="mt-0.5 text-[#D1D5DB]">
                  Replaced{' '}
                  <span className="font-semibold text-white">
                    {exercise.swappedFromName || 'scheduled exercise'}
                  </span>{' '}
                  for this session.
                </p>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 px-3.5 py-2.5 text-xs text-[#EF4444]">
              {errorMsg}
            </div>
          )}

          {/* Sets Table (View vs Edit) */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-xs font-bold tracking-tight text-white">
                Logged Sets
              </h4>
              {isEditing && (
                <button
                  type="button"
                  onClick={handleAddSetRow}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#323747] bg-[#1E212B] hover:bg-[#262A36] px-2.5 py-1.5 text-xs font-semibold text-white active:scale-95 transition"
                >
                  <Plus className="h-3.5 w-3.5 text-pxs-accent" />
                  Add Set
                </button>
              )}
            </div>

            {!isEditing ? (
              <div className="overflow-hidden rounded-xl border border-[#252833] bg-[#0F1015]">
                <div className="grid grid-cols-3 border-b border-[#22252F] bg-[#15171F] px-4 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                  <span>Set</span>
                  <span className="text-center">Weight</span>
                  <span className="text-right">Reps</span>
                </div>

                {sets.length === 0 ? (
                  <div className="px-4 py-5 text-center text-xs text-[#6B7280]">
                    No sets logged.
                  </div>
                ) : (
                  <div className="divide-y divide-[#1E212B]">
                    {sets.map((s, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-3 items-center px-4 py-2.5 text-sm"
                      >
                        <span className="font-mono text-xs font-bold tabular-nums text-[#9CA3AF]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <span className="text-center font-mono text-sm font-bold tabular-nums text-white">
                          {s.weight !== undefined && s.weight !== null && s.weight !== ''
                            ? `${s.weight} kg`
                            : '—'}
                        </span>
                        <span className="text-right font-mono text-sm font-bold tabular-nums text-white">
                          {s.reps !== undefined && s.reps !== null && s.reps !== ''
                            ? s.reps
                            : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            ) : (
              <div className="overflow-hidden rounded-xl border border-[#252833] bg-[#0F1015]">
                <div className="grid grid-cols-[44px_1fr_1fr_36px] gap-2 border-b border-[#22252F] bg-[#15171F] px-3 py-2 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#6B7280]">
                  <span>Set</span>
                  <span>Weight (kg)</span>
                  <span>Reps</span>
                  <span />
                </div>

                {draftSets.length === 0 ? (
                  <div className="px-4 py-5 text-center text-xs text-[#6B7280]">
                    No sets. Tap Add Set above.
                  </div>
                ) : (
                  <div className="divide-y divide-[#1E212B]">
                    {draftSets.map((row, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-[44px_1fr_1fr_36px] items-center gap-2 px-3 py-2"
                      >
                        <span className="font-mono text-xs font-bold tabular-nums text-[#9CA3AF]">
                          {String(idx + 1).padStart(2, '0')}
                        </span>
                        <input
                          type="number"
                          inputMode="decimal"
                          step="0.5"
                          min="0"
                          value={row.weight}
                          onChange={(e) =>
                            handleSetFieldChange(idx, 'weight', e.target.value)
                          }
                          placeholder="0"
                          className="min-h-[40px] w-full rounded-lg border border-[#2C303D] bg-[#1E2028] px-2.5 py-1.5 font-mono text-sm font-semibold tabular-nums text-white placeholder-[#4B5563] outline-none focus:border-pxs-accent transition"
                        />
                        <input
                          type="number"
                          inputMode="numeric"
                          min="0"
                          value={row.reps}
                          onChange={(e) =>
                            handleSetFieldChange(idx, 'reps', e.target.value)
                          }
                          placeholder="0"
                          className="min-h-[40px] w-full rounded-lg border border-[#2C303D] bg-[#1E2028] px-2.5 py-1.5 font-mono text-sm font-semibold tabular-nums text-white placeholder-[#4B5563] outline-none focus:border-pxs-accent transition"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveSetRow(idx)}
                          aria-label={`Remove set ${idx + 1}`}
                          className="flex h-9 w-9 items-center justify-center rounded-lg text-[#6B7280] transition-colors hover:bg-[#EF4444]/12 hover:text-[#EF4444]"
                        >
                          <X className="h-4 w-4" />
                        </button>
                      </div>
                    ))}
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Exercise Note */}
          <div>
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-bold tracking-tight text-white">
              <StickyNote className="h-3.5 w-3.5 text-[#9CA3AF]" />
              Exercise Note
            </h4>

            {!isEditing ? (
              <div className="rounded-xl border border-[#252833] bg-[#0F1015] px-3.5 py-3 text-sm text-[#D1D5DB]">
                {exercise.note && exercise.note.trim() ? (
                  <p className="border-l-2 border-[#383D4F] pl-2.5 whitespace-pre-wrap leading-relaxed text-xs text-[#D1D5DB]">
                    {exercise.note}
                  </p>
                ) : (
                  <p className="text-xs text-[#6B7280]">
                    No note logged for this exercise.
                  </p>
                )}
              </div>
            ) : (
              <textarea
                rows={3}
                value={draftNote}
                onChange={(e) => setDraftNote(e.target.value)}
                placeholder="Add cues, RPE, form notes..."
                className="w-full resize-none rounded-xl border border-[#282C38] bg-[#0F1015] px-3.5 py-2.5 text-sm text-white placeholder-[#6B7280] outline-none focus:border-pxs-accent transition"
              />
            )}
          </div>

          {/* Delete Confirmation Box */}
          {confirmDelete && !isEditing && (
            <div className="rounded-xl border border-[#EF4444]/35 bg-[#EF4444]/10 p-3.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-[#EF4444]" />
                <div className="flex-1 text-xs">
                  <p className="font-bold text-[#FCA5A5]">
                    Delete entire workout log?
                  </p>
                  <p className="mt-1 text-[#D1D5DB] leading-relaxed">
                    This will permanently remove{' '}
                    <span className="font-semibold text-white">
                      {workout.splitDayLabel || 'this session'}
                    </span>{' '}
                    ({formatModalDate(workout.date)}) from your history.
                  </p>
                </div>
              </div>
              <div className="mt-3 flex items-center justify-end gap-2">
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={() => setConfirmDelete(false)}
                  className="min-h-[38px] rounded-lg border border-[#2C303D] bg-[#14161D] px-3.5 text-xs font-semibold text-[#D1D5DB] hover:text-white active:scale-95 transition"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#EF4444] hover:bg-[#DC2626] px-3.5 text-xs font-semibold text-white active:scale-95 transition disabled:opacity-50"
                >
                  {isDeleting ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : (
                    <Trash2 className="h-3.5 w-3.5" />
                  )}
                  {isDeleting ? 'Deleting...' : 'Confirm Delete'}
                </button>
              </div>
            </div>
          )}
        </div>

        {/* Footer Actions */}
        <div className="relative z-10 border-t border-[#22252F] bg-[#14161D] px-5 py-3.5 shrink-0">
          {!isEditing ? (
            <div className="flex items-center justify-between gap-2.5">
              <button
                type="button"
                onClick={() => setConfirmDelete((prev) => !prev)}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl border border-[#EF4444]/30 bg-[#EF4444]/10 hover:border-[#EF4444]/50 hover:bg-[#EF4444]/18 px-3.5 text-xs font-semibold text-[#EF4444] active:scale-[0.98] transition"
              >
                <Trash2 className="h-4 w-4" />
                Delete Workout
              </button>

              <button
                type="button"
                onClick={() => {
                  setConfirmDelete(false);
                  setIsEditing(true);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-pxs-accent hover:brightness-110 px-4 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition"
              >
                <Pencil className="h-4 w-4" />
                Edit Sets &amp; Note
              </button>
            </div>
          ) : (
            <div className="flex items-center justify-end gap-2.5">
              <button
                type="button"
                disabled={isSaving}
                onClick={() => {
                  setIsEditing(false);
                  setErrorMsg('');
                }}
                className="min-h-[44px] rounded-xl border border-[#2C303D] bg-[#1C1F28] hover:bg-[#242834] px-4 text-xs font-semibold text-[#D1D5DB] hover:text-white active:scale-[0.98] transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSave}
                className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-pxs-accent hover:brightness-110 px-4 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-50"
              >
                {isSaving ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <Check className="h-4 w-4" />
                )}
                {isSaving ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
