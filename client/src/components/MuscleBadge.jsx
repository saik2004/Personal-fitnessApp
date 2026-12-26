import { getMuscleColor } from '../config/muscleColors';

export default function MuscleBadge({
  muscleGroup,
  exerciseName = '',
  compact = false,
  className = '',
}) {
  const color = getMuscleColor(muscleGroup);

  return (
    <div className={`flex flex-col min-w-0 ${className}`}>
      <div className="flex items-center gap-2 min-w-0">
        <span
          className="inline-flex items-center gap-[2px] shrink-0"
          aria-hidden="true"
        >
          <span
            className={`w-[2.5px] rounded-full ${compact ? 'h-2.5' : 'h-3'}`}
            style={{ backgroundColor: color }}
          />
          <span
            className={`w-[2.5px] rounded-full opacity-80 ${compact ? 'h-2.5' : 'h-3'}`}
            style={{ backgroundColor: color }}
          />
          <span
            className={`w-[2.5px] rounded-full opacity-55 ${compact ? 'h-2.5' : 'h-3'}`}
            style={{ backgroundColor: color }}
          />
        </span>

        <span
          className={`font-mono font-semibold uppercase tracking-[0.12em] text-white truncate leading-none ${
            compact ? 'text-[10px]' : 'text-[11px]'
          }`}
        >
          {muscleGroup || 'General'}
        </span>
      </div>

      {exerciseName ? (
        <span
          className={`font-medium tracking-tight text-[#D1D5DB] truncate ${
            compact ? 'text-xs mt-1' : 'text-sm mt-1'
          }`}
        >
          {exerciseName}
        </span>
      ) : null}
    </div>
  );
}
