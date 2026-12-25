import { useState, useEffect } from 'react';
import {
  X,
  GripVertical,
  ArrowUp,
  ArrowDown,
  ChevronDown,
  ChevronUp,
  Trash2,
  Loader2,
} from 'lucide-react';
import api from '../../api/axios';
import MuscleBadge from '../MuscleBadge';
import SmartExerciseInput from './SmartExerciseInput';

const DAYS_OF_WEEK = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

function buildDefaultDays() {
  return DAYS_OF_WEEK.map((day) => ({
    dayOfWeek: day,
    label: day === 'Sun' ? 'Rest Day' : '',
    isRest: day === 'Sun',
    exercises: [],
  }));
}

function normalizeDays(existingDays) {
  const byDay = new Map();
  (existingDays || []).forEach((d) => {
    byDay.set(d.dayOfWeek, d);
  });

  return DAYS_OF_WEEK.map((day) => {
    const found = byDay.get(day);
    if (found) {
      return {
        dayOfWeek: day,
        label: found.label || (found.isRest ? 'Rest Day' : ''),
        isRest: Boolean(found.isRest),
        exercises: Array.isArray(found.exercises)
          ? found.exercises.map((ex) => ({
              exerciseId: ex.exerciseId || null,
              name: ex.name || '',
              muscleGroup: ex.muscleGroup || 'Chest',
              notes: ex.notes || '',
            }))
          : [],
      };
    }
    return {
      dayOfWeek: day,
      label: day === 'Sun' ? 'Rest Day' : '',
      isRest: day === 'Sun',
      exercises: [],
    };
  });
}

export default function SplitEditorModal({
  isOpen,
  onClose,
  split,
  libraryExercises,
  onSaved,
}) {
  const isEditing = Boolean(split?._id);

  const [name, setName] = useState('');
  const [days, setDays] = useState(buildDefaultDays);
  const [expandedDay, setExpandedDay] = useState('Mon');
  const [draggedIndex, setDraggedIndex] = useState(null);
  const [dragOverIndex, setDragOverIndex] = useState(null);
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    if (split) {
      setName(split.name || '');
      setDays(normalizeDays(split.days));
    } else {
      setName('');
      setDays(buildDefaultDays());
    }
    setExpandedDay('Mon');
    setDraggedIndex(null);
    setDragOverIndex(null);
    setError('');
  }, [isOpen, split]);

  if (!isOpen) return null;

  // Reorders day payloads while keeping fixed Mon–Sun dayOfWeek slots
  const reorderDaySchedules = (fromIdx, toIdx) => {
    if (
      fromIdx === toIdx ||
      fromIdx < 0 ||
      toIdx < 0 ||
      fromIdx >= days.length ||
      toIdx >= days.length
    ) {
      return;
    }

    setDays((prev) => {
      const payloads = prev.map(({ label, isRest, exercises }) => ({
        label,
        isRest,
        exercises,
      }));
      const [moved] = payloads.splice(fromIdx, 1);
      payloads.splice(toIdx, 0, moved);

      return DAYS_OF_WEEK.map((dayOfWeek, idx) => ({
        dayOfWeek,
        ...payloads[idx],
      }));
    });
  };

  const handleToggleRest = (dayIndex) => {
    setDays((prev) =>
      prev.map((d, idx) => {
        if (idx !== dayIndex) return d;
        const nextRest = !d.isRest;
        return {
          ...d,
          isRest: nextRest,
          label: nextRest
            ? d.label || 'Rest Day'
            : d.label === 'Rest Day'
            ? ''
            : d.label,
        };
      })
    );
  };

  const handleLabelChange = (dayIndex, value) => {
    setDays((prev) =>
      prev.map((d, idx) => (idx === dayIndex ? { ...d, label: value } : d))
    );
  };

  const handleAddExercise = (dayIndex, exerciseItem) => {
    setDays((prev) =>
      prev.map((d, idx) =>
        idx === dayIndex
          ? {
              ...d,
              isRest: false,
              exercises: [...d.exercises, exerciseItem],
            }
          : d
      )
    );
  };

  const handleRemoveExercise = (dayIndex, exIndex) => {
    setDays((prev) =>
      prev.map((d, idx) =>
        idx === dayIndex
          ? {
              ...d,
              exercises: d.exercises.filter((_, i) => i !== exIndex),
            }
          : d
      )
    );
  };

  const handleMoveExercise = (dayIndex, exIndex, direction) => {
    const targetIdx = exIndex + direction;
    setDays((prev) =>
      prev.map((d, idx) => {
        if (idx !== dayIndex) return d;
        if (targetIdx < 0 || targetIdx >= d.exercises.length) return d;
        const nextExercises = [...d.exercises];
        const [moved] = nextExercises.splice(exIndex, 1);
        nextExercises.splice(targetIdx, 0, moved);
        return { ...d, exercises: nextExercises };
      })
    );
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    if (!trimmedName) {
      setError('Split name is required.');
      return;
    }

    setIsSubmitting(true);
    setError('');

    const payload = {
      name: trimmedName,
      isActive: split?.isActive ?? false,
      days: days.map((d) => ({
        dayOfWeek: d.dayOfWeek,
        label: d.label.trim() || (d.isRest ? 'Rest Day' : d.dayOfWeek),
        isRest: d.isRest,
        exercises: d.isRest ? [] : d.exercises,
      })),
    };

    try {
      const res = isEditing
        ? await api.put(`/splits/${split._id}`, payload)
        : await api.post('/splits', payload);

      const savedSplit = res.data?.data ?? res.data;
      onSaved(savedSplit, isEditing);
      onClose();
    } catch (err) {
      setError(
        err.response?.data?.message || 'Failed to save split. Please try again.'
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 p-0 sm:p-4"
      onClick={() => !isSubmitting && onClose()}
    >
      <div
        className="w-full max-w-lg bg-[#121212] border border-[#2A2A2A] rounded-t-2xl sm:rounded-2xl max-h-[92vh] flex flex-col overflow-hidden shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-5 py-4 bg-[#1E1E1E] border-b border-[#2A2A2A] shrink-0">
          <h2 className="text-base font-semibold text-white">
            {isEditing ? 'Edit Split Template' : 'Create Split Template'}
          </h2>
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#2A2A2A]"
            aria-label="Close split editor"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Scrollable Body */}
        <form
          id="split-editor-form"
          onSubmit={handleSubmit}
          className="flex-1 overflow-y-auto p-4 space-y-4"
        >
          {error && (
            <div className="px-3.5 py-2.5 rounded-xl bg-red-500/10 border border-red-500/30 text-red-400 text-xs">
              {error}
            </div>
          )}

          {/* Split Name */}
          <div>
            <label
              htmlFor="split-name"
              className="block text-xs font-medium text-[#9CA3AF] mb-1.5"
            >
              Split Name
            </label>
            <input
              id="split-name"
              type="text"
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="e.g., 4-Day Upper / Lower"
              className="w-full px-3.5 py-2.5 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] text-sm text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#007BFF]"
            />
          </div>

          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#9CA3AF]">
              Weekly Schedule (Mon–Sun)
            </span>
            <span className="text-[11px] text-[#9CA3AF]">
              Drag or use arrows to swap days
            </span>
          </div>

          {/* Mon–Sun Day Cards */}
          <div className="space-y-2.5">
            {days.map((day, idx) => {
              const isExpanded = expandedDay === day.dayOfWeek;
              const isDragTarget =
                dragOverIndex === idx && draggedIndex !== null && draggedIndex !== idx;

              return (
                <div
                  key={day.dayOfWeek}
                  draggable
                  onDragStart={() => setDraggedIndex(idx)}
                  onDragOver={(e) => {
                    e.preventDefault();
                    setDragOverIndex(idx);
                  }}
                  onDragLeave={() => {
                    if (dragOverIndex === idx) setDragOverIndex(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    if (draggedIndex !== null) {
                      reorderDaySchedules(draggedIndex, idx);
                    }
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                  }}
                  onDragEnd={() => {
                    setDraggedIndex(null);
                    setDragOverIndex(null);
                  }}
                  className={`rounded-2xl bg-[#1E1E1E] border transition-colors ${
                    isDragTarget
                      ? 'border-[#007BFF] bg-[#007BFF]/5'
                      : 'border-[#2A2A2A]'
                  }`}
                >
                  {/* Day Header Row */}
                  <div className="flex items-center gap-2 px-3 py-3">
                    <span
                      className="text-[#9CA3AF] cursor-grab active:cursor-grabbing shrink-0"
                      title="Drag to reorder day"
                    >
                      <GripVertical className="w-4 h-4" />
                    </span>

                    <button
                      type="button"
                      onClick={() =>
                        setExpandedDay(isExpanded ? null : day.dayOfWeek)
                      }
                      className="flex-1 min-w-0 flex items-center gap-2.5 text-left"
                    >
                      <span
                        className={`w-10 text-center py-1 rounded-lg text-xs font-bold shrink-0 ${
                          day.isRest
                            ? 'bg-[#2A2A2A] text-[#9CA3AF]'
                            : 'bg-[#007BFF]/15 text-[#007BFF]'
                        }`}
                      >
                        {day.dayOfWeek}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-white truncate">
                          {day.isRest
                            ? 'Rest Day'
                            : day.label || 'Untitled Workout'}
                        </p>
                        <p className="text-[11px] text-[#9CA3AF]">
                          {day.isRest
                            ? 'Recovery'
                            : `${day.exercises.length} ${
                                day.exercises.length === 1
                                  ? 'exercise'
                                  : 'exercises'
                              }`}
                        </p>
                      </div>
                    </button>

                    {/* Mobile-friendly quick day reorder arrows */}
                    <div className="flex items-center gap-0.5 shrink-0">
                      <button
                        type="button"
                        disabled={idx === 0}
                        onClick={() => reorderDaySchedules(idx, idx - 1)}
                        className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#2A2A2A] disabled:opacity-25"
                        aria-label={`Move ${day.dayOfWeek} up`}
                      >
                        <ArrowUp className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        disabled={idx === days.length - 1}
                        onClick={() => reorderDaySchedules(idx, idx + 1)}
                        className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white hover:bg-[#2A2A2A] disabled:opacity-25"
                        aria-label={`Move ${day.dayOfWeek} down`}
                      >
                        <ArrowDown className="w-3.5 h-3.5" />
                      </button>
                      <button
                        type="button"
                        onClick={() =>
                          setExpandedDay(isExpanded ? null : day.dayOfWeek)
                        }
                        className="p-1.5 rounded-lg text-[#9CA3AF] hover:text-white"
                        aria-label={`Toggle ${day.dayOfWeek}`}
                      >
                        {isExpanded ? (
                          <ChevronUp className="w-4 h-4" />
                        ) : (
                          <ChevronDown className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  {/* Expanded Day Details */}
                  {isExpanded && (
                    <div className="px-3.5 pb-3.5 pt-2 border-t border-[#2A2A2A] space-y-3">
                      {/* Rest Day Toggle + Custom Label */}
                      <div className="flex items-center justify-between gap-3">
                        <input
                          type="text"
                          value={day.label}
                          disabled={day.isRest}
                          onChange={(e) =>
                            handleLabelChange(idx, e.target.value)
                          }
                          placeholder="Day label (e.g., Upper A)"
                          className="flex-1 px-3 py-2 rounded-xl bg-[#121212] border border-[#2A2A2A] text-xs text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#007BFF] disabled:opacity-50"
                        />

                        <button
                          type="button"
                          onClick={() => handleToggleRest(idx)}
                          className={`px-3 py-2 rounded-xl text-xs font-medium border transition-colors shrink-0 ${
                            day.isRest
                              ? 'bg-[#007BFF] border-[#007BFF] text-white'
                              : 'bg-[#121212] border-[#2A2A2A] text-[#9CA3AF] hover:text-white'
                          }`}
                        >
                          {day.isRest ? 'Rest: ON' : 'Rest Day'}
                        </button>
                      </div>

                      {!day.isRest && (
                        <>
                          {/* Exercise List */}
                          {day.exercises.length > 0 ? (
                            <div className="divide-y divide-[#2A2A2A] rounded-xl bg-[#121212] border border-[#2A2A2A] px-3">
                              {day.exercises.map((ex, exIdx) => (
                                <div
                                  key={`${ex.name}-${exIdx}`}
                                  className="py-2.5 flex items-center justify-between gap-2"
                                >
                                  <div className="min-w-0 flex-1">
                                    <MuscleBadge
                                      muscleGroup={ex.muscleGroup}
                                      exerciseName={ex.name}
                                    />
                                    {ex.notes && (
                                      <p className="text-[11px] text-[#007BFF] mt-0.5">
                                        {ex.notes}
                                      </p>
                                    )}
                                  </div>
                                  <div className="flex items-center gap-0.5 shrink-0">
                                    <button
                                      type="button"
                                      disabled={exIdx === 0}
                                      onClick={() =>
                                        handleMoveExercise(idx, exIdx, -1)
                                      }
                                      className="p-1 text-[#9CA3AF] hover:text-white disabled:opacity-25"
                                      aria-label="Move exercise up"
                                    >
                                      <ArrowUp className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      disabled={
                                        exIdx === day.exercises.length - 1
                                      }
                                      onClick={() =>
                                        handleMoveExercise(idx, exIdx, 1)
                                      }
                                      className="p-1 text-[#9CA3AF] hover:text-white disabled:opacity-25"
                                      aria-label="Move exercise down"
                                    >
                                      <ArrowDown className="w-3.5 h-3.5" />
                                    </button>
                                    <button
                                      type="button"
                                      onClick={() =>
                                        handleRemoveExercise(idx, exIdx)
                                      }
                                      className="p-1 text-[#9CA3AF] hover:text-red-400"
                                      aria-label="Remove exercise"
                                    >
                                      <Trash2 className="w-3.5 h-3.5" />
                                    </button>
                                  </div>
                                </div>
                              ))}
                            </div>
                          ) : (
                            <p className="text-xs text-[#9CA3AF] text-center py-2">
                              No exercises added for {day.dayOfWeek} yet.
                            </p>
                          )}

                          {/* Smart Exercise Input */}
                          <SmartExerciseInput
                            libraryExercises={libraryExercises}
                            onAdd={(item) => handleAddExercise(idx, item)}
                          />
                        </>
                      )}
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        </form>

        {/* Footer Actions */}
        <div className="flex items-center gap-3 px-5 py-4 bg-[#1E1E1E] border-t border-[#2A2A2A] shrink-0">
          <button
            type="button"
            disabled={isSubmitting}
            onClick={onClose}
            className="flex-1 py-2.5 rounded-xl bg-[#121212] border border-[#2A2A2A] text-sm font-medium text-[#9CA3AF] hover:text-white disabled:opacity-50"
          >
            Cancel
          </button>
          <button
            type="submit"
            form="split-editor-form"
            disabled={isSubmitting}
            className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] text-sm font-semibold text-white disabled:opacity-60"
          >
            {isSubmitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                <span>Saving...</span>
              </>
            ) : (
              <span>{isEditing ? 'Save Split' : 'Create Split'}</span>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
