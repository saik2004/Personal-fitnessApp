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
      className="fixed inset-0 z-50 flex items-end justify-center bg-black/75 backdrop-blur-xs sm:items-center sm:p-4"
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

      <div className="relative z-10 flex max-h-[88vh] w-full max-w-lg flex-col overflow-hidden rounded-t-3xl border border-[#2A2A2A] bg-[#1E1E1E] shadow-2xl sm:rounded-3xl">
        {/* Accent Top Bar */}
        <div
          className="h-1 w-full shrink-0"
          style={{ backgroundColor: muscleColor }}
        />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#2A2A2A] px-5 py-4">
          <div className="min-w-0 flex-1">
            <p className="mb-1 text-[11px] font-medium text-[#9CA3AF]">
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
            className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full border border-[#2A2A2A] bg-[#121212] text-[#9CA3AF] transition-colors hover:text-white"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Scrollable Body */}
        <div className="flex-1 space-y-4 overflow-y-auto px-5 py-4">
          {/* Swap Details Banner */}
          {exercise.wasSwapped && (
            <div className="flex items-start gap-2.5 rounded-xl border border-amber-500/30 bg-amber-500/10 px-3.5 py-2.5 text-xs text-amber-300">
              <ArrowLeftRight className="mt-0.5 h-4 w-4 shrink-0 text-amber-400" />
              <div>
                <p className="font-semibold text-amber-300">Swapped Exercise</p>
                <p className="mt-0.5 text-amber-200/80">
                  Replaced{' '}
                  <span className="font-medium text-white">
                    {exercise.swappedFromName || 'scheduled exercise'}
                  </span>{' '}
                  for this session.
                </p>
              </div>
            </div>
          )}

          {/* Error Banner */}
          {errorMsg && (
            <div className="rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-300">
              {errorMsg}
            </div>
          )}

          {/* Sets Table (View vs Edit) */}
          <div>
            <div className="mb-2 flex items-center justify-between">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
                Logged Sets
              </h4>
              {isEditing && (
                <button
                  type="button"
                  onClick={handleAddSetRow}
                  className="inline-flex items-center gap-1 rounded-lg border border-[#007BFF]/40 bg-[#007BFF]/10 px-2.5 py-1 text-xs font-medium text-[#007BFF] transition-colors hover:bg-[#007BFF]/20"
                >
                  <Plus className="h-3.5 w-3.5" />
                  Add Set
                </button>
              )}
            </div>

            {!isEditing ? (
              <div className="overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#121212]">
                <div className="grid grid-cols-3 border-b border-[#2A2A2A] bg-[#181818] px-4 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  <span>Set #</span>
                  <span className="text-center">Weight</span>
                  <span className="text-right">Reps</span>
                </div>

                {sets.length === 0 ? (
                  <div className="px-4 py-4 text-center text-xs text-[#9CA3AF]">
                    No sets logged.
                  </div>
                ) : (
                  <div className="divide-y divide-[#2A2A2A]">
                    {sets.map((s, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-3 items-center px-4 py-2.5 text-sm"
                      >
                        <span className="font-medium text-[#9CA3AF]">
                          Set {idx + 1}
                        </span>
                        <span className="text-center font-semibold text-white">
                          {s.weight !== undefined && s.weight !== null && s.weight !== ''
                            ? `${s.weight} kg`
                            : '—'}
                        </span>
                        <span className="text-right font-semibold text-white">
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
              <div className="overflow-hidden rounded-xl border border-[#2A2A2A] bg-[#121212]">
                <div className="grid grid-cols-[48px_1fr_1fr_36px] gap-2 border-b border-[#2A2A2A] bg-[#181818] px-3 py-2 text-[11px] font-semibold uppercase tracking-wider text-[#9CA3AF]">
                  <span>Set #</span>
                  <span>Weight (kg)</span>
                  <span>Reps</span>
                  <span />
                </div>

                {draftSets.length === 0 ? (
                  <div className="px-4 py-4 text-center text-xs text-[#9CA3AF]">
                    No sets. Tap &ldquo;+ Add Set&rdquo; above.
                  </div>
                ) : (
                  <div className="divide-y divide-[#2A2A2A]">
                    {draftSets.map((row, idx) => (
                      <div
                        key={idx}
                        className="grid grid-cols-[48px_1fr_1fr_36px] items-center gap-2 px-3 py-2"
                      >
                        <span className="text-xs font-medium text-[#9CA3AF]">
                          #{idx + 1}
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
                          className="w-full rounded-lg border border-[#2A2A2A] bg-[#1E1E1E] px-2.5 py-1.5 text-sm text-white outline-none focus:border-[#007BFF]"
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
                          className="w-full rounded-lg border border-[#2A2A2A] bg-[#1E1E1E] px-2.5 py-1.5 text-sm text-white outline-none focus:border-[#007BFF]"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveSetRow(idx)}
                          aria-label={`Remove set ${idx + 1}`}
                          className="flex h-8 w-8 items-center justify-center rounded-lg text-[#9CA3AF] transition-colors hover:bg-red-500/15 hover:text-red-400"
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
            <h4 className="mb-2 flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-[#9CA3AF]">
              <StickyNote className="h-3.5 w-3.5 text-[#007BFF]" />
              Exercise Note
            </h4>

            {!isEditing ? (
              <div className="rounded-xl border border-[#2A2A2A] bg-[#121212] px-3.5 py-3 text-sm text-white/90">
                {exercise.note && exercise.note.trim() ? (
                  <p className="whitespace-pre-wrap leading-relaxed">
                    {exercise.note}
                  </p>
                ) : (
                  <p className="text-xs italic text-[#9CA3AF]">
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
                className="w-full resize-none rounded-xl border border-[#2A2A2A] bg-[#121212] px-3.5 py-2.5 text-sm text-white placeholder-[#9CA3AF]/60 outline-none focus:border-[#007BFF]"
              />
            )}
          </div>

          {/* Delete Confirmation Box */}
          {confirmDelete && !isEditing && (
            <div className="rounded-xl border border-red-500/40 bg-red-500/10 p-3.5">
              <div className="flex items-start gap-2.5">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0 text-red-400" />
                <div className="flex-1 text-xs">
                  <p className="font-semibold text-red-300">
                    Delete entire workout log?
                  </p>
                  <p className="mt-1 text-red-200/80">
                    This will permanently remove{' '}
                    <span className="font-medium text-white">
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
                  className="rounded-lg border border-[#2A2A2A] bg-[#121212] px-3 py-1.5 text-xs font-medium text-[#9CA3AF] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isDeleting}
                  onClick={handleConfirmDelete}
                  className="inline-flex items-center gap-1.5 rounded-lg bg-red-600 px-3 py-1.5 text-xs font-semibold text-white transition-colors hover:bg-red-500 disabled:opacity-50"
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
        <div className="border-t border-[#2A2A2A] bg-[#181818] px-5 py-3.5">
          {!isEditing ? (
            <div className="flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setConfirmDelete((prev) => !prev)}
                className="inline-flex items-center gap-1.5 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs font-semibold text-red-400 transition-colors hover:bg-red-500/20"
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
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#007BFF] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0069D9] active:scale-95"
              >
                <Pencil className="h-4 w-4" />
                Edit Sets & Note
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
                className="rounded-xl border border-[#2A2A2A] bg-[#121212] px-4 py-2.5 text-xs font-semibold text-[#9CA3AF] transition-colors hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isSaving}
                onClick={handleSave}
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#007BFF] px-4 py-2.5 text-xs font-semibold text-white transition-colors hover:bg-[#0069D9] active:scale-95 disabled:opacity-50"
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
