import { useEffect } from 'react';
import { X, ChevronRight, Dumbbell, Calendar } from 'lucide-react';
import { getMuscleColor } from '../../config/muscleColors';

export default function PickDayDrawer({ isOpen, onClose, splitName, days = [], onSelectDay }) {
  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const trainableDays = days.filter((day) => !day.isRest);

  return (
    <div
      className="fixed inset-0 z-50 bg-black/75 backdrop-blur-sm flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-[#1E1E1E] border-t border-x border-[#2A2A2A] rounded-t-3xl p-5 pb-8 shadow-2xl max-h-[82vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle */}
        <div className="w-10 h-1 bg-[#2A2A2A] rounded-full mx-auto mb-4" />

        {/* Header */}
        <div className="flex items-start justify-between gap-3 mb-4">
          <div>
            <h3 className="text-white font-bold text-lg">Train on Rest Day</h3>
            <p className="text-xs text-[#9CA3AF] mt-0.5">
              Pick any workout day from <span className="text-white">{splitName}</span>
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-8 h-8 rounded-full bg-[#121212] border border-[#2A2A2A] flex items-center justify-center text-[#9CA3AF] hover:text-white"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Trainable Days List */}
        <div className="overflow-y-auto divide-y divide-[#2A2A2A] border border-[#2A2A2A] rounded-2xl bg-[#121212]">
          {trainableDays.length === 0 ? (
            <div className="p-6 text-center text-sm text-[#9CA3AF]">
              No training days configured in this split yet.
            </div>
          ) : (
            trainableDays.map((day) => {
              const exercises = Array.isArray(day.exercises) ? day.exercises : [];
              const uniqueMuscles = [
                ...new Set(exercises.map((ex) => ex.muscleGroup).filter(Boolean)),
              ];

              return (
                <button
                  key={day._id || day.dayOfWeek}
                  type="button"
                  onClick={() => onSelectDay(day)}
                  className="w-full px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#1E1E1E] active:bg-[#252525] transition"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2">
                      <span className="inline-flex items-center gap-1 text-[11px] font-semibold uppercase tracking-wider px-2 py-0.5 rounded-md bg-[#007BFF]/15 text-[#007BFF]">
                        <Calendar className="w-3 h-3" />
                        {day.dayOfWeek}
                      </span>
                      <span className="text-white font-semibold text-sm truncate">
                        {day.label || `${day.dayOfWeek} Session`}
                      </span>
                    </div>

                    <div className="flex items-center gap-2 mt-2">
                      <span className="text-xs text-[#9CA3AF] inline-flex items-center gap-1">
                        <Dumbbell className="w-3 h-3" />
                        {exercises.length} {exercises.length === 1 ? 'exercise' : 'exercises'}
                      </span>

                      {uniqueMuscles.length > 0 && (
                        <div className="flex items-center gap-1.5 ml-1">
                          {uniqueMuscles.slice(0, 4).map((muscle) => {
                            const barColor = getMuscleColor(muscle);
                            return (
                              <span
                                key={muscle}
                                className="inline-flex items-center gap-0.5"
                                title={muscle}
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
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-[#9CA3AF] shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
