import { useNavigate } from 'react-router-dom';
import {
  Play,
  RotateCcw,
  Calendar,
  CheckCircle2,
  ChevronRight,
  Coffee,
  Trophy,
  ArrowRight,
  Layers,
  Clock,
  ArrowLeftRight,
  Plus,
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
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#13151C] to-[#0F1014] border border-[#22252F] pxs-sheen p-5 space-y-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-pxs-accent to-transparent opacity-80"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-14 h-40 w-40 rounded-full bg-pxs-accent/15 blur-3xl"
        />

        <div className="relative">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-pxs-accent/12 border border-pxs-accent/30 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-pxs-accent mb-3">
            <Layers className="w-3 h-3" />
            Setup Required
          </div>
          <h1 className="text-white text-2xl font-extrabold tracking-tight leading-tight">
            {greeting} — Set Your Split
          </h1>
          <p className="text-sm text-[#9CA3AF] mt-1.5 leading-relaxed">
            Create or activate a split template so your daily workouts appear here automatically.
          </p>
        </div>

        {completedCount > 0 && (
          <div className="relative rounded-xl bg-[#171920] border border-[#22252F] border-l-2 border-l-[#34D399] pxs-sheen px-3.5 py-2.5 flex items-center justify-between gap-2">
            <span className="text-xs text-[#34D399] font-medium inline-flex items-center gap-1.5 truncate tabular-nums">
              <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
              {completedCount === 1
                ? `Logged today: ${formatSessionNames(todayWorkouts)}`
                : `${completedCount} sessions logged today`}
            </span>
            <button
              type="button"
              onClick={() => navigate('/history')}
              className="font-mono text-[10px] uppercase tracking-[0.12em] text-pxs-accent font-semibold shrink-0 hover:underline min-h-[44px] inline-flex items-center px-1"
            >
              History
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={() => navigate('/splits')}
          className="relative w-full min-h-[48px] py-3.5 px-4 rounded-xl bg-pxs-accent hover:brightness-110 active:scale-[0.98] text-white font-semibold text-sm flex items-center justify-center gap-2 shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] transition"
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
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#0E1A16] via-[#0F1215] to-[#0F1014] border border-[#34D399]/25 pxs-sheen p-5 space-y-4 shadow-[0_12px_36px_rgba(0,0,0,0.45)]">
        {/* Top Emerald Telemetry Rail */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#34D399] to-transparent"
        />
        {/* Subtle Telemetry Dot Matrix */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-32 bg-[radial-gradient(rgba(52,211,153,0.12)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
        />
        {/* Ambient Emerald Glow */}
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-16 -right-12 h-44 w-44 rounded-full bg-[#34D399]/18 blur-3xl"
        />

        {/* Header Row */}
        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <div className="inline-flex items-center gap-2 px-2.5 py-1 rounded-full bg-[#34D399]/14 border border-[#34D399]/35 text-[#34D399] font-mono text-[10px] uppercase tracking-[0.14em] font-semibold mb-3 tabular-nums">
              <span className="relative flex h-2 w-2">
                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#34D399] opacity-60" />
                <span className="relative inline-flex rounded-full h-2 w-2 bg-[#34D399]" />
              </span>
              {isMultiSession
                ? `${completedCount} Sessions Locked`
                : 'Session Logged'}
            </div>

            <h1 className="text-white text-2xl font-extrabold tracking-tight leading-tight truncate">
              {isMultiSession
                ? `${completedCount} Sessions Done.`
                : sessionNamesText}
            </h1>

            <p className="text-xs text-[#9CA3AF] mt-1.5 leading-relaxed">
              {isMultiSession
                ? `${sessionNamesText} locked in. Recover well.`
                : 'Strong work today. Recover well and stay hydrated.'}
            </p>
          </div>

          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-[#34D399]/25 to-[#34D399]/5 border border-[#34D399]/40 shadow-[0_0_24px_rgba(52,211,153,0.2)] flex items-center justify-center shrink-0">
            <Trophy className="w-5 h-5 text-[#34D399]" />
          </div>
        </div>

        {/* Telemetry Readout Strip */}
        <div className="relative grid grid-cols-2 gap-2">
          <div className="rounded-xl bg-[#0B0D11]/85 border border-[#22252F] pxs-sheen px-3.5 py-2.5">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6B7280]">
              {isMultiSession ? 'Sessions' : 'Status'}
            </p>
            <p className="mt-1 text-base font-bold text-[#34D399] tracking-tight tabular-nums flex items-center gap-1.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>{isMultiSession ? `${completedCount} Done` : 'Complete'}</span>
            </p>
          </div>

          <div className="rounded-xl bg-[#0B0D11]/85 border border-[#22252F] pxs-sheen px-3.5 py-2.5">
            <p className="font-mono text-[9px] uppercase tracking-[0.14em] text-[#6B7280]">
              Exercises Logged
            </p>
            <p className="mt-1 text-base font-bold text-white tracking-tight tabular-nums">
              {totalExercisesLogged}{' '}
              <span className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] text-[#6B7280]">
                EX
              </span>
            </p>
          </div>
        </div>

        {/* Multi-session breakdown pills */}
        {isMultiSession && (
          <div className="relative flex flex-wrap gap-1.5">
            {todayWorkouts.map((log, idx) => (
              <span
                key={log._id || idx}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#171920] border border-[#22252F] text-xs text-white tabular-nums"
              >
                <CheckCircle2 className="w-3 h-3 text-[#34D399] shrink-0" />
                <span className="font-medium">{log.splitDayLabel || 'Workout'}</span>
                {Array.isArray(log.exercises) && (
                  <span className="font-mono text-[10px] uppercase tracking-[0.1em] text-[#9CA3AF]">
                    · {log.exercises.length} EX
                  </span>
                )}
              </span>
            ))}
          </div>
        )}

        {/* Tomorrow Look-Ahead */}
        {tomorrowDay && (
          <div className="relative rounded-xl bg-[#171920]/90 border border-[#22252F] border-l-2 border-l-pxs-accent pxs-sheen p-3.5 flex items-center justify-between gap-3">
            <div className="min-w-0">
              <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CA3AF] flex items-center gap-1.5">
                <Calendar className="w-3 h-3 text-pxs-accent shrink-0" />
                Next Up · {tomorrowDay.dayOfWeek}
              </p>
              <p className="text-white font-semibold text-sm mt-1 truncate">
                {tomorrowDay.isRest
                  ? 'Scheduled Rest Day'
                  : tomorrowDay.label || `${tomorrowDay.dayOfWeek} Workout`}
              </p>
            </div>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#D1D5DB] bg-[#0F1014] border border-[#22252F] px-2.5 py-1.5 rounded-lg shrink-0 tabular-nums">
              {tomorrowDay.isRest
                ? 'Recovery'
                : `${tomorrowDay.exercises?.length || 0} EX`}
            </span>
          </div>
        )}

        {/* Bottom Action Bar */}
        <div className="relative grid grid-cols-2 gap-2 pt-0.5">
          <button
            type="button"
            onClick={() => navigate('/history')}
            className="min-h-[44px] px-3 rounded-xl bg-[#171920] hover:bg-[#1E212B] border border-[#22252F] pxs-sheen font-mono text-[10px] uppercase tracking-[0.12em] font-semibold text-white inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
          >
            <span>View History</span>
            <ChevronRight className="w-3.5 h-3.5 text-pxs-accent" />
          </button>

          <button
            type="button"
            onClick={onOpenPickDay}
            className="min-h-[44px] px-3 rounded-xl bg-[#0B0D11] hover:bg-[#171920] border border-[#22252F] font-mono text-[10px] uppercase tracking-[0.12em] font-semibold text-[#9CA3AF] hover:text-white inline-flex items-center justify-center gap-1.5 active:scale-[0.98] transition"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Log Another</span>
          </button>
        </div>
      </section>
    );
  }

  // STATE 3: Rest Day (when displayed day is rest and no matching active draft)
  if (activeDay?.isRest && !showInProgress) {
    return (
      <section className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#13151C] to-[#0F1014] border border-[#22252F] pxs-sheen p-5 space-y-4">
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-pxs-accent/70 to-transparent"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(rgba(255,255,255,0.05)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
        />
        <div
          aria-hidden="true"
          className="pointer-events-none absolute -top-14 -right-14 h-40 w-40 rounded-full bg-pxs-accent/12 blur-3xl"
        />

        <div className="relative flex items-start justify-between gap-3">
          <div className="min-w-0">
            <p className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CA3AF] mb-2">
              {greeting} · {activeDay.dayOfWeek}
            </p>
            <h1 className="text-white text-2xl font-extrabold tracking-tight leading-tight">
              Rest &amp; Recovery
            </h1>
            <p className="text-sm text-[#9CA3AF] mt-1.5 leading-relaxed">
              No lifts scheduled today in{' '}
              <span className="text-white font-medium">{activeSplit.name}</span>.
              Get your steps in, or swap in a session below.
            </p>
          </div>
          <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-pxs-accent/20 to-pxs-accent/5 border border-pxs-accent/30 flex items-center justify-center shrink-0">
            <Coffee className="w-5 h-5 text-pxs-accent" />
          </div>
        </div>

        {/* Tomorrow Preview */}
        {tomorrowDay && !tomorrowDay.isRest && (
          <div className="relative rounded-xl bg-[#171920] border border-[#22252F] border-l-2 border-l-pxs-accent pxs-sheen px-3.5 py-3 flex items-center justify-between gap-3">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CA3AF] shrink-0">
              Up Next · {tomorrowDay.dayOfWeek}
            </span>
            <span className="text-xs font-semibold text-white truncate max-w-[180px]">
              {tomorrowDay.label || 'Training Day'}
            </span>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenPickDay}
          className="relative w-full min-h-[48px] py-3 px-4 rounded-xl bg-[#171920] hover:bg-[#1E212B] border border-[#22252F] hover:border-pxs-accent/50 pxs-sheen text-white font-semibold text-sm flex items-center justify-center gap-2 transition active:scale-[0.98]"
        >
          <span>Pick Any Workout Day</span>
          <ChevronRight className="w-4 h-4 text-pxs-accent" />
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
    <section
      className={`relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#13151C] to-[#0F1014] border pxs-sheen p-5 space-y-4 ${
        showInProgress ? 'border-[#F59E0B]/30' : 'border-[#22252F]'
      }`}
    >
      {/* Top Accent Telemetry Rail */}
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent to-transparent ${
          showInProgress ? 'via-[#F59E0B]' : 'via-pxs-accent'
        }`}
      />
      {/* Subtle Telemetry Dot Matrix */}
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(rgba(255,255,255,0.06)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]"
      />
      <div
        aria-hidden="true"
        className={`pointer-events-none absolute -top-16 -right-14 h-44 w-44 rounded-full blur-3xl ${
          showInProgress ? 'bg-[#F59E0B]/15' : 'bg-pxs-accent/14'
        }`}
      />

      {/* Subtle banner if user already finished another session today & moved a new split day to today */}
      {completedCount > 0 && (
        <div className="relative rounded-xl bg-[#34D399]/10 border border-[#34D399]/25 border-l-2 border-l-[#34D399] px-3 py-2 flex items-center justify-between gap-2">
          <span className="text-xs text-[#34D399] font-medium inline-flex items-center gap-1.5 truncate">
            <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
            Done today: {formatSessionNames(todayWorkouts)}
          </span>
          <button
            type="button"
            onClick={() => navigate('/history')}
            className="font-mono text-[10px] uppercase tracking-[0.12em] font-semibold text-white/85 hover:text-white shrink-0 px-1.5 py-1"
          >
            View
          </button>
        </div>
      )}

      {/* Top Meta Row */}
      <div className="relative flex items-start justify-between gap-3">
        <div className="min-w-0">
          <div className="flex items-center gap-2 flex-wrap mb-2">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CA3AF]">
              {greeting} · {activeDay?.dayOfWeek || 'Today'}
            </span>
            {showInProgress && (
              <span className="inline-flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-[#F59E0B]/15 border border-[#F59E0B]/35 text-[#F59E0B] font-mono text-[10px] uppercase tracking-[0.12em] font-semibold">
                <Clock className="w-3 h-3" />
                In Progress
              </span>
            )}
          </div>
          <h1 className="text-white text-2xl font-extrabold tracking-tight leading-tight truncate">
            {primaryLabel}
          </h1>
          <div className="mt-2 flex items-center gap-2 flex-wrap">
            <span className="font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CA3AF] truncate max-w-[180px]">
              {activeSplit.name}
            </span>
            <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-white bg-[#171920] border border-[#22252F] px-2 py-0.5 rounded-md tabular-nums">
              {scheduledExercises.length} EX
            </span>
          </div>
        </div>

        <button
          type="button"
          onClick={onOpenPickDay}
          className="min-h-[44px] inline-flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-[0.12em] font-semibold text-[#D1D5DB] hover:text-white border border-[#22252F] bg-[#171920] pxs-sheen px-3 rounded-xl shrink-0 active:scale-[0.98] transition"
        >
          <ArrowLeftRight className="w-3.5 h-3.5 text-pxs-accent" />
          <span>Switch</span>
        </button>
      </div>

      {/* Compact Exercise Manifest Preview */}
      {previewExercises.length > 0 && (
        <div className="relative rounded-xl bg-[#0B0D11]/90 border border-[#22252F] divide-y divide-[#22252F]/80 overflow-hidden">
          {previewExercises.map((ex, idx) => (
            <div
              key={ex.exerciseId || `${ex.name}-${idx}`}
              className="px-3.5 py-2.5 flex items-center gap-3"
            >
              <span className="font-mono text-[10px] font-semibold text-[#4B5563] tabular-nums shrink-0 w-4">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <MuscleBadge
                muscleGroup={ex.muscleGroup}
                exerciseName={ex.name}
                name={ex.name}
                className="flex-1"
              />
            </div>
          ))}
          {remainingCount > 0 && (
            <div className="px-3.5 py-2 bg-[#171920]/50 font-mono text-[10px] uppercase tracking-[0.14em] text-[#9CA3AF] font-medium tabular-nums flex items-center justify-between">
              <span>
                +{remainingCount} more {remainingCount === 1 ? 'exercise' : 'exercises'}
              </span>
              <span className="text-[#4B5563]">QUEUE</span>
            </div>
          )}
        </div>
      )}

      {/* Primary CTA */}
      <button
        type="button"
        onClick={() => navigate(showInProgress ? resumeTarget : startTarget)}
                className={`relative w-full min-h-[50px] py-3.5 px-4 rounded-xl active:scale-[0.98] font-semibold text-sm flex items-center justify-center gap-2 transition ${
          showInProgress
            ? 'bg-white hover:bg-neutral-200 text-[#060608] font-bold shadow-[0_8px_24px_rgba(255,255,255,0.16)]'


            : 'bg-pxs-accent hover:brightness-110 text-white shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.32),inset_0_1px_0_rgba(255,255,255,0.2)]'
        }`}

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
