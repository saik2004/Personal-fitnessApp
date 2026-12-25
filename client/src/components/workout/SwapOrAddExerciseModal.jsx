import { useState, useMemo } from 'react';
import { Search, X, Plus, RefreshCw, Dumbbell } from 'lucide-react';
import MuscleBadge from '../MuscleBadge';
import { getMuscleColor } from '../../config/muscleColors';

const MUSCLE_GROUPS = ['All', 'Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];

export default function SwapOrAddExerciseModal({
  isOpen,
  mode = 'swap', // 'swap' | 'add'
  currentExerciseName = '',
  libraryExercises = [],
  onClose,
  onSelect,
}) {
  const [query, setQuery] = useState('');
  const [selectedMuscle, setSelectedMuscle] = useState('All');
  const [customMuscle, setCustomMuscle] = useState('Chest');

  const filteredExercises = useMemo(() => {
    const q = query.trim().toLowerCase();
    return (libraryExercises || []).filter((ex) => {
      const matchesMuscle =
        selectedMuscle === 'All' ||
        (ex.muscleGroup || '').toLowerCase() === selectedMuscle.toLowerCase();
      const matchesQuery =
        !q ||
        (ex.name || '').toLowerCase().includes(q) ||
        (ex.muscleGroup || '').toLowerCase().includes(q);
      return matchesMuscle && matchesQuery;
    });
  }, [libraryExercises, query, selectedMuscle]);

  if (!isOpen) return null;

  const isSwap = mode === 'swap';

  const handleSelectLibraryItem = (item) => {
    onSelect({
      exerciseId: item._id || item.exerciseId || null,
      name: item.name,
      muscleGroup: item.muscleGroup || 'Chest',
      videoType: item.videoType || 'none',
      videoUrl: item.videoUrl || '',
      defaultRestSeconds: item.defaultRestSeconds ?? null,
    });
    setQuery('');
    onClose();
  };

  const handleUseCustomName = (e) => {
    e.preventDefault();
    const trimmed = query.trim();
    if (!trimmed) return;
    onSelect({
      exerciseId: null,
      name: trimmed,
      muscleGroup: selectedMuscle !== 'All' ? selectedMuscle : customMuscle,
      videoType: 'none',
      videoUrl: '',
      defaultRestSeconds: null,
    });
    setQuery('');
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm"
      onClick={onClose}
    >
      <div
        className="flex max-h-[85vh] w-full max-w-md flex-col rounded-t-2xl sm:rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-start justify-between gap-3 border-b border-[#2A2A2A] p-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#007BFF]/15 text-[#007BFF]">
              {isSwap ? <RefreshCw className="h-4 w-4" /> : <Plus className="h-5 w-5" />}
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">
                {isSwap ? 'Swap Exercise (Today Only)' : 'Add Exercise'}
              </h3>
              <p className="text-xs text-[#9CA3AF]">
                {isSwap
                  ? `Replacing "${currentExerciseName}" for this session`
                  : 'Pick from your library or type a custom exercise'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#2A2A2A] hover:text-white transition-colors"
            aria-label="Close modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="space-y-3 border-b border-[#2A2A2A] p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-[#9CA3AF]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search library or type custom name..."
              className="w-full rounded-xl bg-[#121212] border border-[#2A2A2A] py-2.5 pl-9 pr-9 text-sm text-white placeholder-[#9CA3AF] focus:border-[#007BFF] focus:outline-none"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-2.5 top-1/2 -translate-y-1/2 text-[#9CA3AF] hover:text-white"
              >
                <X className="h-4 w-4" />
              </button>
            )}
          </div>

          <div className="flex gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
            {MUSCLE_GROUPS.map((group) => {
              const active = selectedMuscle === group;
              const dotColor = group !== 'All' ? getMuscleColor(group) : null;
              return (
                <button
                  key={group}
                  type="button"
                  onClick={() => setSelectedMuscle(group)}
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-medium transition-colors ${
                    active
                      ? 'border-[#007BFF] bg-[#007BFF]/15 text-white'
                      : 'border-[#2A2A2A] bg-[#121212] text-[#9CA3AF] hover:text-white'
                  }`}
                >
                  {dotColor && (
                    <span
                      className="h-2 w-2 rounded-full"
                      style={{ backgroundColor: dotColor }}
                    />
                  )}
                  {group}
                </button>
              );
            })}
          </div>
        </div>

        {/* Custom Exercise Option when typing */}
        {query.trim().length > 0 && (
          <form
            onSubmit={handleUseCustomName}
            className="flex flex-col gap-2 border-b border-[#2A2A2A] bg-[#121212]/60 p-3.5"
          >
            <div className="flex items-center justify-between gap-2">
              <div className="min-w-0">
                <p className="text-xs text-[#9CA3AF]">Use custom exercise</p>
                <p className="truncate text-sm font-medium text-white">
                  &ldquo;{query.trim()}&rdquo;
                </p>
              </div>
              <button
                type="submit"
                className="shrink-0 rounded-xl bg-[#007BFF] px-3.5 py-2 text-xs font-semibold text-white hover:bg-[#0069D9] transition-colors"
              >
                {isSwap ? 'Swap In' : 'Add Custom'}
              </button>
            </div>

            {selectedMuscle === 'All' && (
              <div className="flex items-center gap-1.5 overflow-x-auto pt-1">
                <span className="text-[11px] text-[#9CA3AF] shrink-0">Muscle:</span>
                {MUSCLE_GROUPS.filter((g) => g !== 'All').map((g) => (
                  <button
                    key={g}
                    type="button"
                    onClick={() => setCustomMuscle(g)}
                    className={`shrink-0 rounded-md px-2 py-0.5 text-[11px] font-medium border ${
                      customMuscle === g
                        ? 'border-[#007BFF] bg-[#007BFF]/20 text-white'
                        : 'border-[#2A2A2A] bg-[#1E1E1E] text-[#9CA3AF]'
                    }`}
                  >
                    {g}
                  </button>
                ))}
              </div>
            )}
          </form>
        )}

        {/* Library List */}
        <div className="flex-1 overflow-y-auto divide-y divide-[#2A2A2A]">
          {filteredExercises.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-6 text-center">
              <Dumbbell className="h-8 w-8 text-[#4B5563] mb-2" />
              <p className="text-sm font-medium text-white">No matching library exercises</p>
              <p className="text-xs text-[#9CA3AF] mt-1">
                Type a custom exercise name above to {isSwap ? 'swap it in' : 'add it'} for today.
              </p>
            </div>
          ) : (
            filteredExercises.map((ex) => (
              <button
                key={ex._id || ex.name}
                type="button"
                onClick={() => handleSelectLibraryItem(ex)}
                className="flex w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#2A2A2A]/60 transition-colors"
              >
                <MuscleBadge
                  muscleGroup={ex.muscleGroup}
                  exerciseName={ex.name}
                  name={ex.name}
                />
                <span className="shrink-0 rounded-lg border border-[#2A2A2A] bg-[#121212] px-2.5 py-1 text-xs font-medium text-[#007BFF]">
                  {isSwap ? 'Swap' : 'Add'}
                </span>
              </button>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
