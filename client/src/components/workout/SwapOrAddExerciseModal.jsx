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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060608]/80 backdrop-blur-md p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative flex max-h-[85vh] w-full max-w-md flex-col overflow-hidden rounded-t-3xl sm:rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen shadow-[0_24px_64px_rgba(0,0,0,0.85)] pb-safe"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Telemetry Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, var(--pxs-accent) 50%, transparent 100%)',
            boxShadow: '0 0 14px rgba(var(--pxs-accent-rgb), 0.6)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div
          className="pointer-events-none absolute -top-12 -left-10 h-32 w-32 rounded-full opacity-[0.18] blur-3xl"
          style={{ backgroundColor: 'var(--pxs-accent)' }}
        />

        {/* Header */}
        <div className="relative z-[1] flex items-start justify-between gap-3 border-b border-[#252833] p-4">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pxs-accent/15 border border-pxs-accent/35 pxs-sheen text-pxs-accent">
              {isSwap ? (
                <RefreshCw className="h-4 w-4" />
              ) : (
                <Plus className="h-5 w-5" />
              )}
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold tracking-tight text-white">
                {isSwap ? 'Swap Exercise (Today Only)' : 'Add Exercise'}
              </h3>
              <p className="truncate text-xs text-[#9CA3AF]">
                {isSwap
                  ? `Replacing "${currentExerciseName}" for this session`
                  : 'Pick from your library or type a custom exercise'}
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1E2028] hover:bg-[#242732] border border-[#2C303D] hover:border-[#3A3F50] pxs-sheen text-[#9CA3AF] hover:text-white active:scale-[0.98] transition"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Search & Filter */}
        <div className="relative z-[1] space-y-3 border-b border-[#252833] p-4">
          <div className="relative">
            <Search className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-[#6B7280]" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder="Search library or type custom name..."
              className="min-h-[44px] w-full rounded-xl bg-[#0F1015] border border-[#262934] pl-10 pr-10 text-sm text-white placeholder-[#6B7280] focus:border-pxs-accent focus:outline-none transition"
            />
            {query && (
              <button
                type="button"
                onClick={() => setQuery('')}
                className="absolute right-1.5 top-1/2 -translate-y-1/2 flex h-9 w-9 items-center justify-center rounded-lg text-[#9CA3AF] hover:bg-[#1E2028] hover:text-white transition"
                aria-label="Clear search"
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
                  className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] active:scale-[0.96] transition ${
                    active
                      ? 'border-pxs-accent/50 bg-pxs-accent/15 text-white'
                      : 'border-[#2C303D] bg-[#1E2028] text-[#9CA3AF] hover:border-[#3A3F50] hover:text-white'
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
            className="relative z-[1] flex flex-col gap-2.5 border-b border-[#252833] bg-[#0F1015] p-3.5"
          >
            <div className="flex items-center justify-between gap-2.5">
              <div className="min-w-0">
                <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF]">
                  Use Custom Exercise
                </p>
                <p className="truncate text-sm font-semibold text-white">
                  {query.trim()}
                </p>
              </div>
              <button
                type="submit"
                className="shrink-0 min-h-[44px] rounded-xl bg-pxs-accent hover:brightness-110 px-4 text-xs font-semibold text-white shadow-[0_6px_18px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition"
              >
                {isSwap ? 'Swap In' : 'Add Custom'}
              </button>
            </div>

            {selectedMuscle === 'All' && (
              <div className="flex items-center gap-1.5 overflow-x-auto pt-0.5 no-scrollbar">
                <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#6B7280] shrink-0">
                  Muscle:
                </span>
                {MUSCLE_GROUPS.filter((g) => g !== 'All').map((g) => {
                  const dotColor = getMuscleColor(g);
                  return (
                    <button
                      key={g}
                      type="button"
                      onClick={() => setCustomMuscle(g)}
                      className={`inline-flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.08em] border active:scale-[0.96] transition ${
                        customMuscle === g
                          ? 'border-pxs-accent/50 bg-pxs-accent/18 text-white'
                          : 'border-[#2C303D] bg-[#1E2028] text-[#9CA3AF] hover:text-white'
                      }`}
                    >
                      <span
                        className="h-1.5 w-1.5 rounded-full"
                        style={{ backgroundColor: dotColor }}
                      />
                      {g}
                    </button>
                  );
                })}
              </div>
            )}
          </form>
        )}

        {/* Library List */}
        <div className="relative z-[1] flex-1 overflow-y-auto no-scrollbar bg-[#0F1015]/70 divide-y divide-[#22252F]">
          {filteredExercises.length === 0 ? (
            <div className="flex flex-col items-center justify-center py-10 px-6 text-center">
              <div className="mb-3 flex h-11 w-11 items-center justify-center rounded-xl bg-[#1E2028] border border-[#2C303D] text-[#6B7280]">
                <Dumbbell className="h-5 w-5" />
              </div>
              <p className="text-sm font-semibold text-white">
                No matching library exercises
              </p>
              <p className="text-xs text-[#9CA3AF] mt-1">
                Type a custom exercise name above to{' '}
                {isSwap ? 'swap it in' : 'add it'} for today.
              </p>
            </div>
          ) : (
            filteredExercises.map((ex) => (
              <button
                key={ex._id || ex.name}
                type="button"
                onClick={() => handleSelectLibraryItem(ex)}
                className="flex min-h-[56px] w-full items-center justify-between gap-3 px-4 py-3 text-left hover:bg-[#1A1C24] active:bg-[#1E2028] transition-colors"
              >
                <MuscleBadge
                  muscleGroup={ex.muscleGroup}
                  exerciseName={ex.name}
                  name={ex.name}
                />
                <span className="shrink-0 rounded-lg border border-pxs-accent/35 bg-pxs-accent/12 px-3 py-1.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-pxs-accent">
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
