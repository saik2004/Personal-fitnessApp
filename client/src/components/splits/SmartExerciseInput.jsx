import { useState, useMemo, useRef, useEffect } from 'react';
import { Plus, Search } from 'lucide-react';
import { MUSCLE_COLORS } from '../../config/muscleColors';

const MUSCLE_GROUPS = ['Chest', 'Back', 'Legs', 'Shoulders', 'Arms', 'Core'];

export default function SmartExerciseInput({ libraryExercises = [], onAdd }) {
  const [query, setQuery] = useState('');
  const [selectedLibraryEx, setSelectedLibraryEx] = useState(null);
  const [manualMuscle, setManualMuscle] = useState('Chest');
  const [notes, setNotes] = useState('');
  const [showDropdown, setShowDropdown] = useState(false);

  const containerRef = useRef(null);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (containerRef.current && !containerRef.current.contains(e.target)) {
        setShowDropdown(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const suggestions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) return libraryExercises.slice(0, 6);
    return libraryExercises
      .filter(
        (ex) =>
          ex.name?.toLowerCase().includes(q) ||
          ex.muscleGroup?.toLowerCase().includes(q)
      )
      .slice(0, 8);
  }, [query, libraryExercises]);

  const handleSelectSuggestion = (ex) => {
    setSelectedLibraryEx(ex);
    setQuery(ex.name);
    setManualMuscle(ex.muscleGroup || 'Chest');
    setShowDropdown(false);
  };

  const handleAdd = () => {
    const trimmed = query.trim();
    if (!trimmed) return;

    const matched =
      selectedLibraryEx && selectedLibraryEx.name === trimmed
        ? selectedLibraryEx
        : libraryExercises.find(
            (ex) => ex.name?.toLowerCase() === trimmed.toLowerCase()
          );

    onAdd({
      exerciseId: matched?._id || null,
      name: matched ? matched.name : trimmed,
      muscleGroup: matched ? matched.muscleGroup : manualMuscle,
      notes: notes.trim(),
    });

    setQuery('');
    setSelectedLibraryEx(null);
    setNotes('');
    setShowDropdown(false);
  };

  const isCustomName =
    query.trim().length > 0 &&
    !selectedLibraryEx &&
    !libraryExercises.some(
      (ex) => ex.name?.toLowerCase() === query.trim().toLowerCase()
    );

  return (
    <div
      ref={containerRef}
      className="space-y-2.5 pt-2.5 border-t border-[#22252F]"
    >
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[#6B7280] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
        <input
          type="text"
          value={query}
          onFocus={() => setShowDropdown(true)}
          onChange={(e) => {
            setQuery(e.target.value);
            setSelectedLibraryEx(null);
            setShowDropdown(true);
          }}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder="Search library or type custom exercise..."
          className="min-h-[40px] w-full pl-9 pr-3 py-2 rounded-xl bg-[#181B23] border border-[#282C38] text-xs font-medium text-white placeholder-[#6B7280] focus:outline-none focus:border-pxs-accent transition"
        />

        {/* Auto-suggest dropdown */}
        {showDropdown && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 mt-1.5 z-30 bg-[#181B23] border border-[#2E3342] rounded-xl shadow-[0_16px_40px_rgba(0,0,0,0.75)] max-h-48 overflow-y-auto no-scrollbar divide-y divide-[#22252F]">
            {suggestions.map((ex) => {
              const barColor = MUSCLE_COLORS?.[ex.muscleGroup] || 'var(--pxs-accent)';
              return (
                <button
                  key={ex._id}
                  type="button"
                  onClick={() => handleSelectSuggestion(ex)}
                  className="w-full px-3 py-2.5 text-left hover:bg-[#222633] active:bg-[#282C3B] transition-colors flex items-center justify-between gap-2.5"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-flex items-center gap-[2px] shrink-0"
                        aria-hidden="true"
                      >
                        <span
                          className="w-[2.5px] h-2.5 rounded-full"
                          style={{ backgroundColor: barColor }}
                        />
                        <span
                          className="w-[2.5px] h-2.5 rounded-full opacity-80"
                          style={{ backgroundColor: barColor }}
                        />
                        <span
                          className="w-[2.5px] h-2.5 rounded-full opacity-55"
                          style={{ backgroundColor: barColor }}
                        />
                      </span>
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-white">
                        {ex.muscleGroup}
                      </span>
                    </div>
                    <p className="text-xs font-medium text-[#D1D5DB] truncate mt-0.5">
                      {ex.name}
                    </p>
                  </div>
                  <span className="font-mono text-[9px] font-semibold uppercase tracking-[0.12em] px-2 py-0.5 rounded-md bg-[#12141B] border border-[#282C38] text-[#9CA3AF] shrink-0">
                    Library
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>

      {/* Muscle group selector shown when typing a custom exercise */}
      {isCustomName && (
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5 no-scrollbar">
          {MUSCLE_GROUPS.map((group) => {
            const active = manualMuscle === group;
            const color = MUSCLE_COLORS?.[group] || 'var(--pxs-accent)';
            return (
              <button
                key={group}
                type="button"
                onClick={() => setManualMuscle(group)}
                className={`shrink-0 flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-[11px] font-semibold border active:scale-[0.96] transition ${
                  active
                    ? 'bg-[#232735] border-[#43495E] text-white'
                    : 'bg-[#161820] border-[#252935] text-[#9CA3AF] hover:text-white'
                }`}
              >
                <span
                  className="w-1.5 h-1.5 rounded-full"
                  style={{ backgroundColor: color }}
                />
                <span>{group}</span>
              </button>
            );
          })}
        </div>
      )}

      {/* Optional rep/set notes + Add button */}
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={notes}
          onChange={(e) => setNotes(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === 'Enter') {
              e.preventDefault();
              handleAdd();
            }
          }}
          placeholder="Optional sets/reps (e.g. 3 x 8-12)"
          className="min-h-[40px] flex-1 px-3 py-2 rounded-xl bg-[#181B23] border border-[#282C38] text-xs font-medium text-white placeholder-[#6B7280] focus:outline-none focus:border-pxs-accent transition"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!query.trim()}
          className="min-h-[40px] flex items-center gap-1 px-3.5 rounded-xl bg-pxs-accent hover:brightness-110 text-xs font-semibold text-white shadow-[0_6px_16px_rgba(var(--pxs-accent-rgb),0.26),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.97] transition disabled:opacity-40 disabled:shadow-none"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>
    </div>
  );
}
