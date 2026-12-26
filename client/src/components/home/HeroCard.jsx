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

function formatSessionNames(workouts) {
  const names = workouts.map((w) => w.splitDayLabel || 'Workout');
  if (names.length === 0) return '';
  if (names.length === 1) return names[0];
  if (names.length === 2) return `${names[0]} & ${names[1]}`;
  return `${names.slice(0, -1).join(', ')} & ${names[names.length - 1]}`;
}

export default function HeroCard({
  activeSplit,
  todayDay,
  displayDay,
  tomorrowDay,
  todayWorkouts = [],
  isTodayScheduledCompleted = false,
  hasActiveDraft = false,
  isDraftMatchingDisplayDay = false,
  isManuallySwitched = false,
  draftInfo = null,
  onOpenPickDay,
}) {
  const navigate = useNavigate();
  const greeting = getTimeGreeting();
  const completedCount = todayWorkouts.length;
  const activeDay = displayDay ?? todayDay;
  const showInProgress = hasActiveDraft && isDraftMatchingDisplayDay;

  // STATE 1: No Active Split (deleted or none activated)
  if (!activeSplit) {
    return (
      <section className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-5 relative overflow-hidden space-y-4">
        <div>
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
        </div>

        {completedCount > 0 && (
          <div className="rounded-xl bg-[#121212] border border-[#2A2A2A] px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="text-xs text-[#10B981] font-medium inline-flex items-center gap-1.5 truncate">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {completedCount === 1
                ? `Logged today: ${formatSessionNames(todayWorkouts)}`
                : `${completedCount} sessions logged today`}
            </span>
            <button
              type="button"
              onClick={() => navigate('/history')}
              className="text-xs text-[#007BFF] font-medium shrink-0 hover:underline"
            >
              History
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => navigate('/splits')}
          className="w-full py-3 px-4 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 transition"
        >
          <span>Create or Activate Split</span>
          <ArrowRight className="w-4 h-4" />
        </button>
      </section>
    );
  }

  // STATE 2: Post-Workout (only when not manually switched, no active draft, AND today's scheduled day is done)
  if (!isManuallySwitched && !hasActiveDraft && isTodayScheduledCompleted && completedCount > 0) {
    const totalExercisesLogged = todayWorkouts.reduce(
      (sum, log) => sum + (Array.isArray(log.exercises) ? log.exercises.length : 0),
      0
    );
    const sessionNamesText = formatSessionNames(todayWorkouts);
    const isMultiSession = completedCount > 1;

    return (
      <section className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-[#10B981]/15 text-[#10B981] text-xs font-semibold mb-2.5">
              <CheckCircle2 className="w-3.5 h-3.5" />
              {isMultiSession
                ? `${completedCount} Sessions Complete`
                : 'Workout Complete'}
            </div>
            <h1 className="text-white text-xl font-bold tracking-tight">
              {isMultiSession
                ? `You finished ${completedCount} sessions today.`
                : 'Strong work today.'}
            </h1>
            <p className="text-sm text-[#9CA3AF] mt-1 leading-relaxed">
              {isMultiSession ? (
                <>
                  Completed <span className="text-white font-medium">{sessionNamesText}</span>
                  {totalExercisesLogged > 0 ? ` (${totalExercisesLogged} exercises total)` : ''}.
                </>
              ) : (
                <>
                  You crushed <span className="text-white font-medium">{sessionNamesText}</span>
                  {totalExercisesLogged > 0 ? ` (${totalExercisesLogged} exercises logged)` : ''}.
                  {' '}Recover well and stay hydrated.
                </>
              )}
            </p>
          </div>
          <div className="w-10 h-10 rounded-xl bg-[#10B981]/15 border border-[#10B981]/30 flex items-center justify-center shrink-0">
            <Sparkles className="w-5 h-5 text-[#10B981]" />
          </div>
        </div>

        {/* Multi-session breakdown pills */}
        {isMultiSession && (
          <div className="flex flex-wrap gap-1.5">
            {todayWorkouts.map((log, idx) => (
              <span
                key={log._id || idx}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-[#121212] border border-[#2A2A2A] text-xs text-white"
              >
                <CheckCircle2 className="w-3 h-3 text-[#10B981]" />
                <span>{log.splitDayLabel || 'Workout'}</span>
                {Array.isArray(log.exercises) && (
                  <span className="text-[#9CA3AF]">• {log.exercises.length} ex</span>
                )}
              </span>
            ))}
          </div>
        )}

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

  // STATE 3: Rest Day (when displayed day is rest and no matching active draft)
  if (activeDay?.isRest && !showInProgress) {
    return (
      <section className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-5 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <p className="text-xs font-medium text-[#9CA3AF] mb-1">
              {greeting} • {activeDay.dayOfWeek}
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

  // STATE 4: Pre-Workout (includes moved/new split day after an earlier session, switched day, or matching active draft)
  const scheduledExercises =
    Array.isArray(activeDay?.exercises) && activeDay.exercises.length > 0
      ? activeDay.exercises
      : showInProgress && Array.isArray(draftInfo?.exercises)
      ? draftInfo.exercises
      : [];
  const previewExercises = scheduledExercises.slice(0, 3);
  const remainingCount = Math.max(0, scheduledExercises.length - previewExercises.length);
  const primaryLabel = showInProgress
    ? activeDay?.label || draftInfo?.label || 'Active Session'
    : activeDay?.label || `${activeDay?.dayOfWeek || 'Today'} Workout`;

  const resumeTarget =
    showInProgress && draftInfo?.dayId
      ? `/workout/${encodeURIComponent(draftInfo.dayId)}`
      : '/workout/today';
  const startTarget =
    isManuallySwitched && activeDay
      ? `/workout/${encodeURIComponent(activeDay._id || activeDay.dayOfWeek)}`
      : '/workout/today';

  return (
    <section className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-5 space-y-4">
      {/* Subtle banner if user already finished another session today & moved a new split day to today */}
      {completedCount > 0 && (
        <div className="rounded-xl bg-[#10B981]/10 border border-[#10B981]/25 px-3 py-2 flex items-center justify-between gap-2">
          <span className="text-xs text-[#10B981] font-medium inline-flex items-center gap-1.5 truncate">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            Already completed today: {formatSessionNames(todayWorkouts)}
          </span>
          <button
            type="button"
            onClick={() => navigate('/history')}
            className="text-[11px] font-semibold text-white/80 hover:text-white shrink-0"
          >
            View
          </button>
        </div>
      )}

      {/* Top Meta Row */}
      <div className="flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-1">
            <span className="text-xs font-medium text-[#9CA3AF]">
              {greeting} • {activeDay?.dayOfWeek || 'Today'}
            </span>
            {showInProgress && (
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
        onClick={() => navigate(showInProgress ? resumeTarget : startTarget)}
        className="w-full py-3.5 px-4 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] active:scale-[0.99] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-lg shadow-[#007BFF]/20 transition"
      >
        {showInProgress ? (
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
