import { useState, useEffect, useMemo, useCallback } from 'react';
import { Link } from 'react-router-dom';
import {
  Scale,
  Activity,
  ChevronRight,
  RotateCcw,
  Dumbbell,
  CalendarX2,
} from 'lucide-react';
import api from '../api/axios';
import AppLoader from '../components/AppLoader';
import useAppStore from '../store/useAppStore';
import HistoryCalendar from '../components/history/HistoryCalendar';
import WorkoutDayCard from '../components/history/WorkoutDayCard';
import ExerciseDetailModal from '../components/history/ExerciseDetailModal';

function getLocalDateStr(date = new Date()) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

function getDateDaysAgoStr(daysAgo) {
  const d = new Date();
  d.setDate(d.getDate() - daysAgo);
  return getLocalDateStr(d);
}

function formatSelectedHeading(dateStr) {
  if (!dateStr) return '';
  const [y, m, d] = dateStr.split('-').map(Number);
  return new Date(y, m - 1, d).toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
    year: 'numeric',
  });
}

function normalizeWorkoutList(payload) {
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.workouts)) return payload.workouts;
  if (Array.isArray(payload?.data)) return payload.data;
  if (payload && typeof payload === 'object' && payload._id) return [payload];
  return [];
}

function sortWorkoutsDesc(list) {
  return [...list].sort((a, b) => {
    if (a.date !== b.date) return a.date < b.date ? 1 : -1;
    const tA = a.completedAt ? new Date(a.completedAt).getTime() : 0;
    const tB = b.completedAt ? new Date(b.completedAt).getTime() : 0;
    return tB - tA;
  });
}

export default function History() {
  const todayStr = useMemo(() => getLocalDateStr(new Date()), []);
  const cutoff14DayStr = useMemo(() => getDateDaysAgoStr(13), []);

  const now = useMemo(() => new Date(), []);
  const [viewYear, setViewYear] = useState(now.getFullYear());
  const [viewMonth, setViewMonth] = useState(now.getMonth());

  // 14-day instant feed
  const [recentWorkouts, setRecentWorkouts] = useState([]);
  const [isLoadingRecent, setIsLoadingRecent] = useState(true);
  const [recentError, setRecentError] = useState('');

  // Selected date & on-demand cache for dates older than 14 days
  const [selectedDate, setSelectedDate] = useState(null);
  const [olderDateCache, setOlderDateCache] = useState({});
  const [isFetchingOlderDate, setIsFetchingOlderDate] = useState(false);
  const [olderDateError, setOlderDateError] = useState('');

  // Level 3 Modal state
  const [activeDetail, setActiveDetail] = useState(null); // { workoutId, exerciseIndex }

  // Fetch last 14 days upfront
  useEffect(() => {
    let isMounted = true;

    async function fetchRecentWorkouts() {
      setIsLoadingRecent(true);
      setRecentError('');
      try {
        const res = await api.get('/workouts');
        const list = normalizeWorkoutList(res.data);
        const within14Days = list.filter((w) => w.date >= cutoff14DayStr);
        if (isMounted) {
          setRecentWorkouts(sortWorkoutsDesc(within14Days));
        }
      } catch (err) {
        if (isMounted) {
          setRecentError(
            err?.response?.data?.message ||
              'Could not load your recent workout history.'
          );
        }
      } finally {
        if (isMounted) {
          setIsLoadingRecent(false);
        }
      }
    }

    fetchRecentWorkouts();
    return () => {
      isMounted = false;
    };
  }, [cutoff14DayStr]);

  // All known workout dates (14-day feed + cached older dates) for calendar dots
  const workoutDateSet = useMemo(() => {
    const dates = new Set();
    recentWorkouts.forEach((w) => {
      if (w.date) dates.add(w.date);
    });
    Object.entries(olderDateCache).forEach(([dateKey, list]) => {
      if (Array.isArray(list) && list.length > 0) {
        dates.add(dateKey);
      }
    });
    return dates;
  }, [recentWorkouts, olderDateCache]);

  const isWithin14Days = useCallback(
    (dateStr) => dateStr >= cutoff14DayStr && dateStr <= todayStr,
    [cutoff14DayStr, todayStr]
  );

  // Handle calendar date selection
  const handleSelectDate = useCallback(
    async (dateStr) => {
      // Tapping the same date again returns to the 14-day instant feed
      if (selectedDate === dateStr) {
        setSelectedDate(null);
        setOlderDateError('');
        return;
      }

      setSelectedDate(dateStr);
      setOlderDateError('');

      // Within 14 days -> instant local filter, no extra network call
      if (isWithin14Days(dateStr)) {
        return;
      }

      // Already cached -> instant
      if (Object.prototype.hasOwnProperty.call(olderDateCache, dateStr)) {
        return;
      }

      // Older than 14 days -> on-demand lazy fetch
      setIsFetchingOlderDate(true);
      try {
        const res = await api.get(`/workouts?date=${dateStr}`);
        const list = sortWorkoutsDesc(normalizeWorkoutList(res.data));
        setOlderDateCache((prev) => ({ ...prev, [dateStr]: list }));
      } catch (err) {
        setOlderDateError(
          err?.response?.data?.message ||
            'Could not load workout logs for this date.'
        );
      } finally {
        setIsFetchingOlderDate(false);
      }
    },
    [selectedDate, isWithin14Days, olderDateCache]
  );

  const handlePrevMonth = () => {
    if (viewMonth === 0) {
      setViewYear((y) => y - 1);
      setViewMonth(11);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const handleNextMonth = () => {
    const todayYear = Number(todayStr.split('-')[0]);
    const todayMonth = Number(todayStr.split('-')[1]) - 1;
    if (viewYear === todayYear && viewMonth === todayMonth) return;

    if (viewMonth === 11) {
      setViewYear((y) => y + 1);
      setViewMonth(0);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const handleJumpToToday = () => {
    const [y, m] = todayStr.split('-').map(Number);
    setViewYear(y);
    setViewMonth(m - 1);
    setSelectedDate(null);
    setOlderDateError('');
  };

  // Workouts currently displayed below the calendar
  const displayedWorkouts = useMemo(() => {
    if (!selectedDate) return recentWorkouts;
    if (isWithin14Days(selectedDate)) {
      return recentWorkouts.filter((w) => w.date === selectedDate);
    }
    return olderDateCache[selectedDate] || [];
  }, [selectedDate, recentWorkouts, olderDateCache, isWithin14Days]);

  // Resolve active Level 3 workout object dynamically so edits reflect live
  const activeWorkout = useMemo(() => {
    if (!activeDetail) return null;
    const fromRecent = recentWorkouts.find(
      (w) => w._id === activeDetail.workoutId
    );
    if (fromRecent) return fromRecent;

    for (const list of Object.values(olderDateCache)) {
      const match = list.find((w) => w._id === activeDetail.workoutId);
      if (match) return match;
    }
    return null;
  }, [activeDetail, recentWorkouts, olderDateCache]);

  // Save edited sets / note via PUT /api/workouts/:id
  const handleSaveExercise = async (workout, exerciseIndex, updates) => {
    const updatedExercises = (workout.exercises || []).map((ex, idx) =>
      idx === exerciseIndex ? { ...ex, ...updates } : ex
    );

    const res = await api.put(`/workouts/${workout._id}`, {
      exercises: updatedExercises,
    });

    const savedWorkout =
      res.data?.workout || res.data?.data || res.data || {
        ...workout,
        exercises: updatedExercises,
      };

    const mergedWorkout = {
      ...workout,
      ...savedWorkout,
      exercises: savedWorkout.exercises || updatedExercises,
    };

    setRecentWorkouts((prev) =>
      prev.map((w) => (w._id === workout._id ? mergedWorkout : w))
    );

    setOlderDateCache((prev) => {
      if (!prev[workout.date]) return prev;
      return {
        ...prev,
        [workout.date]: prev[workout.date].map((w) =>
          w._id === workout._id ? mergedWorkout : w
        ),
      };
    });
  };

  // Sync useAppStore if today's workout was deleted
  const syncTodayStoreAfterDelete = (deletedDate, remainingRecent) => {
    if (deletedDate !== todayStr) return;

    const stillHasTodayWorkout = remainingRecent.some(
      (w) => w.date === todayStr
    );
    if (stillHasTodayWorkout) return;

    const storeState = useAppStore.getState();
    if (typeof storeState.setTodayCompleted === 'function') {
      storeState.setTodayCompleted(false);
    }
    if (typeof storeState.setTodayWorkoutCompleted === 'function') {
      storeState.setTodayWorkoutCompleted(false);
    }
    if (typeof storeState.setTodayWorkout === 'function') {
      storeState.setTodayWorkout(null);
    }
    if (typeof storeState.checkTodayStatus === 'function') {
      storeState.checkTodayStatus();
    }
    if (typeof storeState.fetchDashboardData === 'function') {
      storeState.fetchDashboardData();
    }

    // Fallback direct state sync for any existing boolean completion keys
    const patch = {};
    if (Object.prototype.hasOwnProperty.call(storeState, 'todayCompleted')) {
      patch.todayCompleted = false;
    }
    if (
      Object.prototype.hasOwnProperty.call(storeState, 'todayWorkoutCompleted')
    ) {
      patch.todayWorkoutCompleted = false;
    }
    if (Object.prototype.hasOwnProperty.call(storeState, 'todayWorkoutLog')) {
      patch.todayWorkoutLog = null;
    }
    if (Object.keys(patch).length > 0) {
      useAppStore.setState(patch);
    }
  };

  // Delete workout log via DELETE /api/workouts/:id
  const handleDeleteWorkout = async (workout) => {
    await api.delete(`/workouts/${workout._id}`);

    const remainingRecent = recentWorkouts.filter((w) => w._id !== workout._id);
    setRecentWorkouts(remainingRecent);

    setOlderDateCache((prev) => {
      if (!prev[workout.date]) return prev;
      return {
        ...prev,
        [workout.date]: prev[workout.date].filter((w) => w._id !== workout._id),
      };
    });

    syncTodayStoreAfterDelete(workout.date, remainingRecent);
    setActiveDetail(null);
  };

  return (
    <div className="min-h-dvh bg-[#060608] text-white pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))]">
      {/* Sticky Header */}
      <header className="sticky top-0 z-20 border-b border-[#22252F] bg-[#060608]/85 backdrop-blur-md">
        <div className="mx-auto max-w-xl px-4 py-4">
          <h1 className="text-xl font-extrabold tracking-tight text-white leading-tight">
            History
          </h1>
          <p className="mt-0.5 text-xs text-[#9CA3AF]">
            Workout archive · Tap a day to drill down
          </p>
        </div>
      </header>

      <div className="mx-auto max-w-xl space-y-5 px-4 pt-4">
        {/* Top Shortcut Pills (Weight & Cardio History) */}
        <nav aria-label="Other history logs" className="grid grid-cols-2 gap-2.5">
          <Link
            to="/weight"
            className="flex min-h-[52px] items-center justify-between gap-2 rounded-2xl border border-[#282B36] bg-gradient-to-b from-[#1A1C22] to-[#13141A] pxs-sheen px-3.5 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition hover:border-[#38BDF8]/40 active:scale-[0.98]"
          >
            <span className="flex min-w-0 items-center gap-2.5 text-xs font-bold tracking-tight text-white">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#38BDF8]/30 bg-[#38BDF8]/12 text-[#7DD3FC]">
                <Scale className="h-4 w-4" />
              </span>
              <span className="truncate">Weight Log</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#6B7280]" />
          </Link>

          <Link
            to="/cardio"
            className="flex min-h-[52px] items-center justify-between gap-2 rounded-2xl border border-[#282B36] bg-gradient-to-b from-[#1A1C22] to-[#13141A] pxs-sheen px-3.5 py-2.5 shadow-[0_8px_24px_rgba(0,0,0,0.35)] transition hover:border-[#34D399]/40 active:scale-[0.98]"
          >
            <span className="flex min-w-0 items-center gap-2.5 text-xs font-bold tracking-tight text-white">
              <span className="flex h-8 w-8 shrink-0 items-center justify-center rounded-xl border border-[#34D399]/30 bg-[#34D399]/12 text-[#34D399]">
                <Activity className="h-4 w-4" />
              </span>
              <span className="truncate">Cardio Log</span>
            </span>
            <ChevronRight className="h-4 w-4 shrink-0 text-[#6B7280]" />
          </Link>
        </nav>

        {/* Monthly Calendar */}
        <HistoryCalendar
          viewYear={viewYear}
          viewMonth={viewMonth}
          todayStr={todayStr}
          selectedDate={selectedDate}
          workoutDateSet={workoutDateSet}
          onPrevMonth={handlePrevMonth}
          onNextMonth={handleNextMonth}
          onJumpToToday={handleJumpToToday}
          onSelectDate={handleSelectDate}
        />

        {/* Feed / Selected Date Section */}
        <section className="space-y-3">
          <div className="flex items-center justify-between gap-2">
            {selectedDate ? (
              <>
                <div className="min-w-0">
                  <h2 className="truncate text-[15px] font-extrabold tracking-tight text-white">
                    {formatSelectedHeading(selectedDate)}
                  </h2>
                  {!isWithin14Days(selectedDate) && (
                    <p className="mt-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF]">
                      Archived Date Lookup
                    </p>
                  )}
                </div>
                <button
                  type="button"
                  onClick={() => {
                    setSelectedDate(null);
                    setOlderDateError('');
                  }}
                  className="inline-flex min-h-[34px] shrink-0 items-center gap-1.5 rounded-xl border border-[#2C303D] bg-[#1E2028] hover:border-[#3A3F50] hover:bg-[#252834] pxs-sheen px-3 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] text-[#D1D5DB] hover:text-white active:scale-95 transition"
                >
                  <RotateCcw className="h-3 w-3" />
                  14-Day Feed
                </button>
              </>
            ) : (
              <>
                <h2 className="text-[15px] font-extrabold tracking-tight text-white">
                  Last 14 Days
                </h2>
                {!isLoadingRecent && (
                  <span className="rounded-lg border border-[#262934] bg-[#161820] px-2.5 py-1 font-mono text-[10px] font-bold uppercase tracking-[0.1em] tabular-nums text-[#9CA3AF]">
                    {recentWorkouts.length}{' '}
                    {recentWorkouts.length === 1 ? 'Session' : 'Sessions'}
                  </span>
                )}
              </>
            )}
          </div>

          {/* Loading State: Initial 14-Day Load or On-Demand Older Date Fetch */}
          {(!selectedDate && isLoadingRecent) ||
          (selectedDate && isFetchingOlderDate) ? (
            <div className="flex flex-col items-center justify-center rounded-2xl border border-[#262934] bg-[#13141A] py-12">
              <AppLoader />
              <p className="mt-3 font-mono text-[11px] tabular-nums text-[#9CA3AF]">
                {selectedDate
                  ? `Loading logs for ${selectedDate}...`
                  : 'Loading recent workouts...'}
              </p>
            </div>
          ) : (!selectedDate && recentError) ||
            (selectedDate && olderDateError) ? (
            <div className="rounded-2xl border border-[#EF4444]/30 bg-[#EF4444]/10 p-4 text-center text-xs text-[#FCA5A5]">
              {selectedDate ? olderDateError : recentError}
            </div>
          ) : displayedWorkouts.length === 0 ? (
            <div className="relative overflow-hidden flex flex-col items-center justify-center rounded-2xl border border-[#262934] bg-gradient-to-b from-[#1A1C22] to-[#13141A] pxs-sheen px-6 py-10 text-center">
              <div className="flex h-12 w-12 items-center justify-center rounded-xl border border-[#2C303D] bg-[#1E2028] text-[#9CA3AF]">
                {selectedDate ? (
                  <CalendarX2 className="h-5 w-5" />
                ) : (
                  <Dumbbell className="h-5 w-5" />
                )}
              </div>
              <p className="mt-3.5 text-sm font-bold tracking-tight text-white">
                {selectedDate
                  ? 'No workout logged on this date'
                  : 'No workouts in the last 14 days'}
              </p>
              <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#9CA3AF]">
                {selectedDate
                  ? 'Tap another date on the calendar or return to your 14-day feed.'
                  : 'Completed workouts will appear here automatically.'}
              </p>
            </div>
          ) : (
            <div className="space-y-3">
              {displayedWorkouts.map((workout) => (
                <WorkoutDayCard
                  key={workout._id}
                  workout={workout}
                  todayStr={todayStr}
                  defaultExpanded={Boolean(selectedDate)}
                  onSelectExercise={(selectedWorkout, exerciseIdx) =>
                    setActiveDetail({
                      workoutId: selectedWorkout._id,
                      exerciseIndex: exerciseIdx,
                    })
                  }
                />
              ))}
            </div>
          )}
        </section>
      </div>

      {/* Level 3 — Exercise Detail Modal */}
      {activeWorkout && activeDetail && (
        <ExerciseDetailModal
          workout={activeWorkout}
          exerciseIndex={activeDetail.exerciseIndex}
          onClose={() => setActiveDetail(null)}
          onSaveExercise={handleSaveExercise}
          onDeleteWorkout={handleDeleteWorkout}
        />
      )}
    </div>
  );
}
