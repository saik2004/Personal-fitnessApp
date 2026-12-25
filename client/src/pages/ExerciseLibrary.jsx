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
    <div className="min-h-screen bg-[#121212] text-white pb-28">
      {/* Sticky Header + Search + Filter Chips */}
      <div className="sticky top-0 z-20 bg-[#121212]/95 backdrop-blur-md border-b border-[#2A2A2A]">
        <div className="max-w-lg mx-auto px-4 pt-4 pb-3 space-y-3">
          <div className="flex items-center justify-between">
            <div>
              <h1 className="text-xl font-bold tracking-tight text-white">
                Exercise Library
              </h1>
              <p className="text-xs text-[#9CA3AF]">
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
              className="flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] text-xs font-semibold text-white transition-colors"
            >
              <Plus className="w-4 h-4" />
              <span>Add</span>
            </button>
          </div>

          {/* Search Bar */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#9CA3AF] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search exercises..."
              className="w-full pl-10 pr-9 py-2.5 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] text-sm text-white placeholder-[#9CA3AF] focus:outline-none focus:border-[#007BFF] transition-colors"
            />
            {searchQuery && (
              <button
                type="button"
                onClick={() => setSearchQuery('')}
                className="absolute right-3 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-white"
                aria-label="Clear search"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          {/* Horizontally Scrollable Muscle Filter Chips */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 -mx-4 px-4">
            {FILTER_CHIPS.map((chip) => {
              const active = selectedMuscle === chip;
              const dotColor = chip !== 'All' ? MUSCLE_COLORS?.[chip] : null;
              return (
                <button
                  key={chip}
                  type="button"
                  onClick={() => setSelectedMuscle(chip)}
                  className={`shrink-0 flex items-center gap-1.5 px-3.5 py-1.5 rounded-full text-xs font-medium border transition-colors ${
                    active
                      ? 'bg-[#007BFF] border-[#007BFF] text-white'
                      : 'bg-[#1E1E1E] border-[#2A2A2A] text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  {dotColor && (
                    <span
                      className="w-2 h-2 rounded-full"
                      style={{
                        backgroundColor: active ? '#FFFFFF' : dotColor,
                      }}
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
          <div className="mt-3 p-3.5 rounded-xl bg-red-500/10 border border-red-500/30 flex items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-red-400">
              <AlertCircle className="w-4 h-4 shrink-0" />
              <span>{error}</span>
            </div>
            <button
              type="button"
              onClick={fetchExercises}
              className="text-xs font-semibold text-white px-2.5 py-1 rounded-lg bg-red-500/20 hover:bg-red-500/30"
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
          <div className="py-16 text-center space-y-3">
            <div className="w-12 h-12 rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] flex items-center justify-center mx-auto">
              <Dumbbell className="w-6 h-6 text-[#9CA3AF]" />
            </div>
            <div className="space-y-1">
              <p className="text-sm font-medium text-white">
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
                className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#007BFF] text-xs font-semibold text-white"
              >
                <Plus className="w-4 h-4" />
                <span>Add First Exercise</span>
              </button>
            )}
          </div>
        ) : (
          <div className="divide-y divide-[#2A2A2A]">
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
                      <div className="mt-1 inline-flex items-center gap-1 text-[11px] text-[#9CA3AF]">
                        <Clock className="w-3 h-3" />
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
                        className="w-9 h-9 rounded-xl bg-[#007BFF]/15 border border-[#007BFF]/40 text-[#007BFF] hover:bg-[#007BFF] hover:text-white flex items-center justify-center transition-colors"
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
                      className="w-9 h-9 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] text-[#9CA3AF] hover:text-white hover:border-[#3A3A3A] flex items-center justify-center transition-colors"
                      aria-label={`Edit ${ex.name}`}
                    >
                      <Pencil className="w-4 h-4" />
                    </button>

                    <button
                      type="button"
                      onClick={() => setConfirmDeleteEx(ex)}
                      className="w-9 h-9 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] text-[#9CA3AF] hover:text-red-400 hover:border-red-500/40 flex items-center justify-center transition-colors"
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
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/75 p-4"
          onClick={() => !deletingId && setConfirmDeleteEx(null)}
        >
          <div
            className="w-full max-w-xs bg-[#1E1E1E] border border-[#2A2A2A] rounded-2xl p-5 space-y-4"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="space-y-1">
              <h3 className="text-base font-semibold text-white">
                Delete Exercise?
              </h3>
              <p className="text-xs text-[#9CA3AF]">
                Remove{' '}
                <span className="text-white font-medium">
                  {confirmDeleteEx.name}
                </span>{' '}
                from your library? Existing workout history will remain intact.
              </p>
            </div>
            <div className="flex items-center gap-2.5">
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={() => setConfirmDeleteEx(null)}
                className="flex-1 py-2 rounded-xl bg-[#121212] border border-[#2A2A2A] text-xs font-medium text-[#9CA3AF] hover:text-white"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={Boolean(deletingId)}
                onClick={handleConfirmDelete}
                className="flex-1 py-2 rounded-xl bg-red-600 hover:bg-red-500 text-xs font-semibold text-white disabled:opacity-60"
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
