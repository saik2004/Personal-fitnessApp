import { useState, useEffect, useMemo } from 'react';
import {
  Search,
  Plus,
  Play,
  Pencil,
  Trash2,
  X,
  Clock,
  Dumbbell,
  AlertCircle,
} from 'lucide-react';
import api from '../api/axios';
import MuscleBadge from '../components/MuscleBadge';
import AppLoader from '../components/AppLoader';
import ExerciseModal from '../components/exercises/ExerciseModal';
import { MUSCLE_COLORS } from '../config/muscleColors';
import useAppStore from '../store/useAppStore';

const FILTER_CHIPS = [
  'All',
  'Chest',
  'Back',
  'Legs',
  'Shoulders',
  'Arms',
  'Core',
];

function formatRestLabel(seconds) {
  if (!seconds || seconds <= 0) return null;
  const m = Math.floor(seconds / 60);
  const s = seconds % 60;
  return `${m}:${String(s).padStart(2, '0')}`;
}

export default function ExerciseLibrary() {
  const exercises = useAppStore((s) => s.exercises || []);
  const setExercises = useAppStore((s) => s.setExercises);
  const openVideoPopup = useAppStore(
    (s) => s.openVideoPopup || s.openVideo
  );

  const [searchQuery, setSearchQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('All');
  const [isLoading, setIsLoading] = useState(exercises.length === 0);
  const [error, setError] = useState('');

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState(null);
  const [deletingId, setDeletingId] = useState(null);
  const [confirmDeleteEx, setConfirmDeleteEx] = useState(null);

  const fetchExercises = async () => {
    setError('');
    if (exercises.length === 0) setIsLoading(true);
    try {
      const res = await api.get('/exercises');
      const list = Array.isArray(res.data)
        ? res.data
        : Array.isArray(res.data?.data)
        ? res.data.data
        : [];
      if (setExercises) setExercises(list);
    } catch (err) {
      setError(
        err.response?.data?.message || 'Could not load exercises. Tap retry.'
      );
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchExercises();
  }, []);

  const filteredExercises = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return exercises.filter((ex) => {
      const matchesMuscle =
        selectedMuscle === 'All' || ex.muscleGroup === selectedMuscle;
      const matchesSearch =
        !q ||
        ex.name?.toLowerCase().includes(q) ||
        ex.muscleGroup?.toLowerCase().includes(q);
      return matchesMuscle && matchesSearch;
    });
  }, [exercises, searchQuery, selectedMuscle]);

  const handleSaved = (savedExercise, wasEditing) => {
    if (!savedExercise || !setExercises) return;
    if (wasEditing) {
      setExercises(
        exercises.map((item) =>
          item._id === savedExercise._id ? savedExercise : item
        )
      );
    } else {
      setExercises([savedExercise, ...exercises]);
    }
  };

  const handleConfirmDelete = async () => {
    if (!confirmDeleteEx?._id) return;
    const id = confirmDeleteEx._id;
    setDeletingId(id);
    try {
      await api.delete(`/exercises/${id}`);
      if (setExercises) {
        setExercises(exercises.filter((item) => item._id !== id));
      }
      setConfirmDeleteEx(null);
    } catch (err) {
      setError(err.response?.data?.message || 'Failed to delete exercise.');
    } finally {
      setDeletingId(null);
    }
  };

  const handleOpenVideo = (ex) => {
    if (!openVideoPopup || !ex.videoUrl || ex.videoType === 'none') return;
    openVideoPopup({
      videoType: ex.videoType,
      videoUrl: ex.videoUrl,
      title: ex.name,
    });
  };

  return (
    <div className="min-h-dvh bg-[#060608] text-white pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))]">
      {/* Sticky Header + Search + Filter Chips */}
      <div className="sticky top-0 z-20 bg-[#060608]/85 backdrop-blur-md border-b border-[#22252F]">
        <div className="max-w-lg mx-auto px-4 pt-4 pb-3 space-y-3">
          <div className="flex items-center justify-between gap-3">
            <div>
              <h1 className="text-xl font-extrabold tracking-tight text-white leading-tight">
                Exercise Library
              </h1>
              <p className="mt-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] tabular-nums text-[#9CA3AF]">
                {exercises.length}{' '}
                {exercises.length === 1 ? 'exercise' : 'exercises'} saved
              </p>
            </div>
            <button
              type="button"
              onClick={() => {
                setEditingExercise(null);
                setIsModalOpen(true);
              }}
              className="flex h-10 items-center gap-1.5 px-3.5 rounded-xl bg-pxs-accent hover:brightness-110 text-xs font-semibold text-white shadow-[0_6px_20px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exercises..."
              className="min-h-[44px] w-full pl-10 pr-10 rounded-xl bg-[#0F1015] border border-[#262934] text-sm text-white placeholder-[#6B7280] focus:outline-none focus:border-pxs-accent transition"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-[#1E2028] hover:text-white transition"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Horizontally Scrollable Muscle Filter Chips */}
          <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 -mx-4 px-4 no-scrollbar">
            {FILTER_CHIPS.map((chip) => {
              const active = selectedMuscle === chip;
              const dotColor = chip !== 'All' ? MUSCLE_COLORS?.[chip] : null;
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSelectedMuscle(chip)}
                  className={`shrink-0 flex items-center gap-1.5 px-3 py-1.5 rounded-full font-mono text-[10px] font-semibold uppercase tracking-[0.1em] border active:scale-[0.96] transition ${
                    active
                      ? 'bg-pxs-accent/18 border-pxs-accent/55 text-white shadow-[0_0_14px_rgba(var(--pxs-accent-rgb),0.16)]'
                      : 'bg-[#171920] border-[#252833] text-[#9CA3AF] hover:border-[#34394A] hover:text-white'
                  }`}
                >
                  {dotColor && (
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                  )}
                  <span>{chip}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="max-w-lg mx-auto px-4 pt-2">
        {error && (
          <div className="mt-3 p-3.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-[#EF4444]">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchExercises}
              className="shrink-0 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white px-3 py-1.5 rounded-lg bg-[#EF4444]/20 hover:bg-[#EF4444]/30 active:scale-[0.96] transition"
            >
              Retry
            </button>
          </div>
        )}

        {isLoading ? (
          <div className="py-16 flex justify-center">
            <AppLoader />
          </div>
        ) : filteredExercises.length === 0 ? (
          <div className="mt-6 relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-6 text-center space-y-4 shadow-[0_14px_36px_rgba(0,0,0,0.45)]">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, var(--pxs-accent) 50%, transparent 100%)',
              }}
            />
            <div className="w-12 h-12 rounded-xl bg-pxs-accent/14 border border-pxs-accent/35 pxs-sheen text-pxs-accent flex items-center justify-center mx-auto">
              <Dumbbell className="w-6 h-6" />
            </div>
            <div className="space-y-1">
              <p className="text-base font-bold tracking-tight text-white">
                {exercises.length === 0
                  ? 'No exercises yet'
                  : 'No matching exercises'}
              </p>
              <p className="text-xs text-[#9CA3AF]">
                {exercises.length === 0
                  ? 'Add your go-to lifts with optional form videos.'
                  : 'Try a different search or muscle filter.'}
              </p>
            </div>
            {exercises.length === 0 && (
              <button
                type="button"
                onClick={() => {
                  setEditingExercise(null);
                  setIsModalOpen(true);
                }}
                className="inline-flex min-h-[44px] items-center gap-1.5 px-4 rounded-xl bg-pxs-accent hover:brightness-110 text-xs font-semibold text-white shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Exercise</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#22252F]">
            {filteredExercises.map((ex) => {
              const hasVideo = ex.videoType !== 'none' && Boolean(ex.videoUrl);
              const restLabel = formatRestLabel(ex.defaultRestSeconds);

              return (
                <div
                  key={ex._id}
                  className="py-3.5 flex items-center justify-between gap-3"
                >
                  <div className="min-w-0 flex-1">
                    <MuscleBadge
                      muscleGroup={ex.muscleGroup}
                      exerciseName={ex.name}
                    />
                    {restLabel && (
                      <div className="mt-1.5 inline-flex items-center gap-1 rounded-md bg-[#171920] border border-[#252833] px-1.5 py-0.5 font-mono text-[10px] font-semibold tabular-nums text-[#9CA3AF]">
                        <Clock className="w-3 h-3 text-[#6B7280]" />
                        <span>Rest {restLabel}</span>
                      </div>
                    )}
                  </div>

                  {/* Row Actions */}
                  <div className="flex items-center gap-1.5 shrink-0">
                    {hasVideo && (
                      <button
                        type="button"
                        onClick={() => handleOpenVideo(ex)}
                        className="w-10 h-10 rounded-xl bg-pxs-accent/14 border border-pxs-accent/40 pxs-sheen text-pxs-accent hover:bg-pxs-accent hover:text-white flex items-center justify-center active:scale-[0.96] transition"
                        aria-label={`Play video for ${ex.name}`}
                        title="Watch form video"
                      >
                        <Play className="w-4 h-4 fill-current" />
                      </button>
                    )}

                    <button
                      type="button"
                      onClick={() => {
                        setEditingExercise(ex);
                        setIsModalOpen(true);
                      }}
                      className="w-10 h-10 rounded-xl bg-[#171920] border border-[#252833] pxs-sheen text-[#9CA3AF] hover:text-white hover:border-[#34394A] hover:bg-[#1E212B] flex items-center justify-center active:scale-[0.96] transition"
                      aria-label={`Edit ${ex.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteEx(ex)}
                      className="w-10 h-10 rounded-xl bg-[#171920] border border-[#252833] pxs-sheen text-[#9CA3AF] hover:text-[#EF4444] hover:border-[#EF4444]/40 hover:bg-[#EF4444]/10 flex items-center justify-center active:scale-[0.96] transition"
                      aria-label={`Delete ${ex.name}`}
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* Add / Edit Exercise Modal */}
      <ExerciseModal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        exercise={editingExercise}
        onSaved={handleSaved}
      />

      {/* Delete Confirmation Dialog */}
      {confirmDeleteEx && (
        <div
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#060608]/80 backdrop-blur-md p-4"
          onClick={() => !deletingId && setConfirmDeleteEx(null)}
        >
          <div
            className="relative w-full max-w-xs overflow-hidden bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen rounded-2xl p-5 space-y-4 shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
            onClick={(e) => e.stopPropagation()}
          >
            <div
              className="pointer-events-none absolute inset-x-0 top-0 h-[2px]"
              style={{
                background:
                  'linear-gradient(90deg, transparent 0%, #EF4444 50%, transparent 100%)',
                boxShadow: '0 0 12px rgba(239, 68, 68, 0.5)',
              }}
            />
            <div className="space-y-1.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#EF4444]">
                Confirm Removal
              </p>
              <h3 className="text-base font-bold tracking-tight text-white">
                Delete Exercise?
              </h3>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                Remove{' '}
                <span className="text-white font-semibold">
                  {confirmDeleteEx.name}
                </span>{' '}
                from your library? Existing workout history will remain intact.
              </p>
            </div>
            <div className="flex items-center gap-2.5 pt-1">
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => setConfirmDeleteEx(null)}
                className="flex-1 min-h-[44px] rounded-xl bg-[#0F1015] hover:bg-[#1E2028] border border-[#282B36] hover:border-[#3A3F50] font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF] hover:text-white active:scale-[0.98] transition"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={handleConfirmDelete}
                className="flex-1 min-h-[44px] rounded-xl bg-[#EF4444]/15 hover:bg-[#EF4444]/25 border border-[#EF4444]/40 text-xs font-semibold text-[#EF4444] active:scale-[0.98] transition disabled:opacity-50"
              >
                {deletingId ? 'Deleting...' : 'Delete'}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
