import { useEffect } from 'react';
import { X, ChevronRight, Dumbbell, Calendar, CalendarRange } from 'lucide-react';
import { getMuscleColor } from '../../config/muscleColors';

export default function PickDayDrawer({
  isOpen,
  onClose,
  splitName,
  days = [],
  onSelectDay,
}) {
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
      className="fixed inset-0 z-50 bg-[#060608]/80 backdrop-blur-md flex items-end justify-center"
      onClick={onClose}
    >
      <div
        className="relative overflow-hidden w-full max-w-lg bg-gradient-to-b from-[#13151C] to-[#0F1014] border-t border-x border-[#22252F] pxs-sheen rounded-t-3xl p-5 pb-[calc(1.75rem+env(safe-area-inset-bottom,0px))] shadow-[0_-20px_56px_rgba(0,0,0,0.85)] max-h-[82dvh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Telemetry Rail */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-pxs-accent to-transparent opacity-90"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-10 h-36 w-36 rounded-full bg-pxs-accent/14 blur-3xl"
        />

        {/* Drag Handle */}
        <div
          aria-hidden="true"
          className="relative w-10 h-1 bg-[#2A2E3B] rounded-full mx-auto mb-4 shrink-0"
        />

        {/* Header */}
        <div className="relative flex items-center justify-between gap-3 mb-4 shrink-0">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-xl bg-pxs-accent/14 border border-pxs-accent/35 shadow-[0_0_16px_rgba(var(--pxs-accent-rgb),0.2)] text-pxs-accent flex items-center justify-center shrink-0">
              <CalendarRange className="w-[18px] h-[18px]" strokeWidth={2.1} />
            </div>
            <div className="min-w-0">
              <h3 className="text-white font-bold text-base tracking-tight truncate">
                Train on Rest Day
              </h3>
              <p className="text-xs text-[#9CA3AF] mt-0.5 truncate">
                Pick any workout day from{' '}
                <span className="text-white font-medium">{splitName}</span>
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onClose}
            aria-label="Close drawer"
            className="w-11 h-11 rounded-xl bg-[#171920] border border-[#22252F] pxs-sheen flex items-center justify-center text-[#9CA3AF] hover:text-white hover:border-[#2F3342] active:scale-[0.98] transition shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Trainable Days List */}
        <div className="relative min-h-0 overflow-y-auto no-scrollbar divide-y divide-[#22252F]/80 border border-[#22252F] rounded-2xl bg-[#0B0D11]/90">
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
                  className="group w-full min-h-[68px] px-4 py-3.5 flex items-center justify-between gap-3 text-left hover:bg-[#171920] active:bg-[#1E212B] active:scale-[0.99] transition"
                >
                  <div className="min-w-0 flex-1">
                    <div className="flex items-center gap-2.5 min-w-0">
                      <span className="inline-flex items-center gap-1 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] px-2 py-0.5 rounded-md bg-pxs-accent/12 border border-pxs-accent/25 text-pxs-accent shrink-0">
                        <Calendar className="w-2.5 h-2.5 shrink-0" />
                        {day.dayOfWeek}
                      </span>
                      <span className="text-white font-semibold text-sm tracking-tight truncate">
                        {day.label || `${day.dayOfWeek} Session`}
                      </span>
                    </div>

                    <div className="flex items-center gap-3 mt-2">
                      <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9CA3AF] inline-flex items-center gap-1.5 tabular-nums shrink-0">
                        <Dumbbell className="w-3 h-3 text-[#6B7280] shrink-0" />
                        {exercises.length} EXERCISE
                      </span>

                      {uniqueMuscles.length > 0 && (
                        <div className="flex items-center gap-2 min-w-0">
                          {uniqueMuscles.slice(0, 4).map((muscle) => {
                            const barColor = getMuscleColor(muscle);
                            return (
                              <span
                                key={muscle}
                                className="inline-flex items-center gap-[2px] shrink-0"
                                title={muscle}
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
                            );
                          })}
                        </div>
                      )}
                    </div>
                  </div>

                  <ChevronRight className="w-4 h-4 text-[#4B5563] group-hover:text-white group-hover:translate-x-0.5 transition-all shrink-0" />
                </button>
              );
            })
          )}
        </div>
      </div>
    </div>
  );
}
