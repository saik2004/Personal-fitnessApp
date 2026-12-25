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
      className="space-y-2.5 pt-2 border-t border-[#2A2A2A]"
    >
      <div className="relative">
        <Search className="w-3.5 h-3.5 text-[#9CA3AF] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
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
          className="w-full pl-8 pr-3 py-2 rounded-xl bg-[#121212] border border-[#2A2A2A] text-xs text-white placeholder-[#9CA3AF]/70 focus:outline-none focus:border-[#007BFF]"
        />

        {/* Auto-suggest dropdown */}
        {showDropdown && suggestions.length > 0 && (
          <div className="absolute left-0 right-0 mt-1 z-30 bg-[#1E1E1E] border border-[#2A2A2A] rounded-xl shadow-xl max-h-48 overflow-y-auto divide-y divide-[#2A2A2A]">
            {suggestions.map((ex) => {
              const barColor = MUSCLE_COLORS?.[ex.muscleGroup] || '#007BFF';
              return (
                <button
                  key={ex._id}
                  type="button"
                  onClick={() => handleSelectSuggestion(ex)}
                  className="w-full px-3 py-2 text-left hover:bg-[#2A2A2A]/70 transition-colors flex items-center justify-between gap-2"
                >
                  <div className="min-w-0">
                    <div className="flex items-center gap-1.5">
                      <span
                        className="inline-flex gap-0.5 shrink-0"
                        aria-hidden="true"
                      >
                        <span
                          className="w-0.5 h-2.5 rounded-full"
                          style={{ backgroundColor: barColor }}
                        />
                        <span
                          className="w-0.5 h-2.5 rounded-full"
                          style={{ backgroundColor: barColor }}
                        />
                        <span
                          className="w-0.5 h-2.5 rounded-full"
                          style={{ backgroundColor: barColor }}
                        />
                      </span>
                      <span className="text-[11px] font-semibold text-white">
                        {ex.muscleGroup}
                      </span>
                    </div>
                    <p className="text-xs text-[#9CA3AF] truncate">{ex.name}</p>
                  </div>
                  <span className="text-[10px] text-[#007BFF] font-medium shrink-0">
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
        <div className="flex items-center gap-1.5 overflow-x-auto pb-0.5">
          {MUSCLE_GROUPS.map((group) => {
            const active = manualMuscle === group;
            const color = MUSCLE_COLORS?.[group] || '#007BFF';
            return (
              <button
                key={group}
                type="button"
                onClick={() => setManualMuscle(group)}
                className={`shrink-0 flex items-center gap-1 px-2.5 py-1 rounded-lg text-[11px] font-medium border transition-colors ${
                  active
                    ? 'bg-[#007BFF]/15 border-[#007BFF] text-white'
                    : 'bg-[#121212] border-[#2A2A2A] text-[#9CA3AF]'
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
          className="flex-1 px-3 py-2 rounded-xl bg-[#121212] border border-[#2A2A2A] text-xs text-white placeholder-[#9CA3AF]/60 focus:outline-none focus:border-[#007BFF]"
        />
        <button
          type="button"
          onClick={handleAdd}
          disabled={!query.trim()}
          className="flex items-center gap-1 px-3 py-2 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] text-xs font-semibold text-white transition-colors disabled:opacity-40"
        >
          <Plus className="w-3.5 h-3.5" />
          <span>Add</span>
        </button>
      </div>
    </div>
  );
}
