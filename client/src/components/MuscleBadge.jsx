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
          className="inline-flex items-center gap-[2.5px] shrink-0"
          aria-hidden="true"
        >
          <span
            className={`w-[3px] rounded-full ${compact ? 'h-3' : 'h-3.5'}`}
            style={{ backgroundColor: color }}
          />
          <span
            className={`w-[3px] rounded-full ${compact ? 'h-3' : 'h-3.5'}`}
            style={{ backgroundColor: color }}
          />
          <span
            className={`w-[3px] rounded-full ${compact ? 'h-3' : 'h-3.5'}`}
            style={{ backgroundColor: color }}
          />
        </span>

        <span
          className={`font-semibold tracking-tight text-white truncate ${
            compact ? 'text-xs' : 'text-sm'
          }`}
        >
          {muscleGroup || 'General'}
        </span>
      </div>

      {exerciseName ? (
        <span
          className={`text-gray-300 truncate ${
            compact ? 'text-xs mt-0.5' : 'text-sm mt-0.5'
          }`}
        >
          {exerciseName}
        </span>
      ) : null}
    </div>
  );
}
