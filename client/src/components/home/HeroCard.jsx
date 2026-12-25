import { useNavigate } from 'react-router-dom';
import {
  Play,
  RotateCcw,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Coffee,
  Sparkles,
  ArrowRight,
  Layers,
  Clock,
} from 'lucide-react';
import MuscleBadge from '../MuscleBadge';

function getTimeGreeting() {
  const hour = new Date().getHours();
  if (hour < 12) return 'Good morning';
  if (hour < 17) return 'Good afternoon';
  return 'Good evening';
}

export default function HeroCard({
  activeSplit,
  todayDay,
  tomorrowDay,
  todayWorkout,
  todayCompleted,
  hasActiveDraft,
  draftInfo,
  onOpenPickDay,
}) {
  const navigate = useNavigate();
  const greeting = getTimeGreeting();

  // STATE 1: No Active Split
  if (!activeSplit) {
    return (
      <section className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-5 relative overflow-hidden">
        <div className="flex items-center gap-2 text-xs font-medium text-[#007BFF] uppercase tracking-wider mb-2">
          <Layers className="w-3.5 h-3.5" />
          Setup Required
        </div>
        <h1 className="text-white text-xl font-bold tracking-tight">
          {greeting} — Set Your Weekly Split
        </h1>
        <p className="text-sm text-[#9CA3AF] mt-1.5 leading-relaxed">
          Create or activate a split template so your daily workouts appear here automatically.
        </p>

        <button
          type="button"
          onClick={() => navigate('/splits')}
          className="mt-5 w-full py-3 px-4 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
        >
          <span>Create or Activate Split</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    );
  }

  // STATE 4: Post-Workout (Completed Today)
  if (todayCompleted) {
    const completedLabel =
      todayWorkout?.splitDayLabel || todayDay?.label || 'Today’s Session';
    const completedExerciseCount = Array.isArray(todayWorkout?.exercises)
      ? todayWorkout.exercises.length
      : null;

    return (
      <section className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10B981]/15 text-[#10B981] text-xs font-semibold mb-2.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              Workout Complete
            </div>
            <h1 className="text-white text-xl font-bold tracking-tight">
              Strong work today.
            </h1>
            <p className="text-sm text-[#9CA3AF] mt-1">
              You crushed <span className="text-white font-medium">{completedLabel}</span>
              {completedExerciseCount ? ` (${completedExerciseCount} exercises logged)` : ''}.
              Recover well and stay hydrated.
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-[#10B981]" />
          </div>
        </div>

        {/* Tomorrow Look-Ahead */}
        {tomorrowDay && (
          <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="text-[11px] uppercase tracking-wider text-[#9CA3AF] flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-[#007BFF]" />
                Tomorrow • {tomorrowDay.dayOfWeek}
              </p>
              <p className="text-white font-semibold text-sm mt-0.5 truncate">
                {tomorrowDay.isRest
                  ? 'Scheduled Rest Day'
                  : tomorrowDay.label || `${tomorrowDay.dayOfWeek} Workout`}
              </p>
            </div>
            <span className="text-xs text-[#9CA3AF] shrink-0">
              {tomorrowDay.isRest
                ? 'Recovery'
                : `${tomorrowDay.exercises?.length || 0} exercises`}
            </span>
          </div>
        )}

        <div className="flex items-center justify-between pt-1">
          <button
            type="button"
            onClick={() => navigate('/history')}
            className="text-xs font-medium text-[#007BFF] hover:underline inline-flex items-center gap-1"
          >
            View in History
            <ChevronRight className="w-3.5 h-3.5" />
          </button>

          <button
            type="button"
            onClick={onOpenPickDay}
            className="text-xs font-medium text-[#9CA3AF] hover:text-white transition"
          >
            Log another day
          </button>
        </div>
      </section>
    );
  }

  // STATE 3: Rest Day (unless user already has an active draft in progress)
  if (todayDay?.isRest && !hasActiveDraft) {
    return (
      <section className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#9CA3AF] mb-1">
              {greeting} • {todayDay.dayOfWeek}
            </p>
            <h1 className="text-white text-xl font-bold tracking-tight">Rest &amp; Recovery Day</h1>
            <p className="text-sm text-[#9CA3AF] mt-1 leading-relaxed">
              No lifts scheduled today in <span className="text-white">{activeSplit.name}</span>.
              Take it easy, get your steps in, or swap in a session below.
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#007BFF]/15 border border-[#007BFF]/30 flex items-center justify-center shrink-0">
            <Coffee className="w-5 h-5 text-[#007BFF]" />
          </div>
        </div>

        {/* Tomorrow Preview */}
        {tomorrowDay && !tomorrowDay.isRest && (
          <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] px-3.5 py-2.5 flex items-center justify-between">
            <span className="text-xs text-[#9CA3AF]">
              Up next ({tomorrowDay.dayOfWeek}):
            </span>
            <span className="text-xs font-semibold text-white truncate max-w-[180px]">
              {tomorrowDay.label || 'Training Day'}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenPickDay}
          className="w-full py-3 px-4 rounded-xl bg-[#121212] hover:bg-[#252525] border border-[#2A2A2A] hover:border-[#007BFF]/60 text-white font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-[0.99]"
        >
          <span>Pick Any Workout Day</span>
          <ChevronRight className="w-4 h-4 text-[#007BFF]" />
        </button>
      </section>
    );
  }

  // STATE 2: Pre-Workout (or Resume Active Draft)
  const scheduledExercises = Array.isArray(todayDay?.exercises) ? todayDay.exercises : [];
  const previewExercises = scheduledExercises.slice(0, 3);
  const remainingCount = Math.max(0, scheduledExercises.length - previewExercises.length);
  const primaryLabel = hasActiveDraft
    ? draftInfo?.label || todayDay?.label || 'Active Session'
    : todayDay?.label || `${todayDay?.dayOfWeek || 'Today'} Workout`;
  const resumeTarget = hasActiveDraft && draftInfo?.dayId
    ? `/workout/${encodeURIComponent(draftInfo.dayId)}`
    : '/workout/today';

  return (
    <section className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-5 space-y-4">
      {/* Top Meta Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-xs font-medium text-[#9CA3AF]">
              {greeting} • {todayDay?.dayOfWeek || 'Today'}
            </span>
            {hasActiveDraft && (
              <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-[#F59E0B]/15 text-[#F59E0B] text-[11px] font-semibold">
                <Clock className="w-3 h-3" />
                In Progress
              </span>
            )}
          </div>
          <h1 className="text-white text-xl font-bold tracking-tight truncate">
            {primaryLabel}
          </h1>
          <p className="text-xs text-[#9CA3AF] mt-0.5 truncate">
            {activeSplit.name} • {scheduledExercises.length}{' '}
            {scheduledExercises.length === 1 ? 'exercise' : 'exercises'}
          </p>
        </div>

        <button
          type="button"
          onClick={onOpenPickDay}
          className="text-xs text-[#9CA3AF] hover:text-white border border-[#2A2A2A] bg-[#121212] px-2.5 py-1.5 rounded-lg shrink-0 transition"
        >
          Switch
        </button>
      </div>

      {/* Compact Exercise Preview */}
      {previewExercises.length > 0 && (
        <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] divide-y divide-[#2A2A2A]">
          {previewExercises.map((ex, idx) => (
            <div key={ex.exerciseId || `${ex.name}-${idx}`} className="px-3.5 py-2.5">
              <MuscleBadge
                muscleGroup={ex.muscleGroup}
                exerciseName={ex.name}
                name={ex.name}
              />
            </div>
          ))}
          {remainingCount > 0 && (
            <div className="px-3.5 py-2 text-xs text-[#9CA3AF] font-medium">
              +{remainingCount} more {remainingCount === 1 ? 'exercise' : 'exercises'}
            </div>
          )}
        </div>
      )}

      {/* Primary CTA */}
      <button
        type="button"
        onClick={() => navigate(hasActiveDraft ? resumeTarget : '/workout/today')}
        className="w-full py-3.5 px-4 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#007BFF]/20 transition"
      >
        {hasActiveDraft ? (
          <>
            <RotateCcw className="w-4 h-4" />
            <span>Resume Workout</span>
          </>
        ) : (
          <>
            <Play className="w-4 h-4 fill-current" />
            <span>Start Workout</span>
          </>
        )}
      </button>
    </section>
  );
}
