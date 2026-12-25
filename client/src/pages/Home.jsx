import { useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { AlertCircle, RefreshCw } from 'lucide-react';
import api from '../api/axios';
import AppLoader from '../components/AppLoader';
import { useAppStore } from '../store/useAppStore';
import { useWorkoutStore } from '../store/useWorkoutStore';
import TopNavBar from '../components/home/TopNavBar';
import HeroCard from '../components/home/HeroCard';
import QuickActionGrid from '../components/home/QuickActionGrid';
import PickDayDrawer from '../components/home/PickDayDrawer';

const DAY_NAMES = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
const TWENTY_HOURS_MS = 20 * 60 * 60 * 1000;

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

function getFormattedTodayLabel() {
  return new Date().toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  });
}

function normalizeLabel(value) {
  return String(value || '')
    .trim()
    .toLowerCase();
}

function doesWorkoutMatchSplitDay(workout, splitDay, activeSplitId) {
  if (!workout || !splitDay) return false;

  // If both have splitId, ensure they belong to the same split
  if (workout.splitId && activeSplitId && String(workout.splitId) !== String(activeSplitId)) {
    return false;
  }

  // Match by dayId if present on the log
  if (workout.splitDayId && splitDay._id && String(workout.splitDayId) === String(splitDay._id)) {
    return true;
  }

  // Match by normalized label
  const loggedLabel = normalizeLabel(workout.splitDayLabel);
  const scheduledLabel = normalizeLabel(splitDay.label || `${splitDay.dayOfWeek} Workout`);

  if (loggedLabel && scheduledLabel && loggedLabel === scheduledLabel) {
    return true;
  }

  return false;
}

export default function Home() {
  const navigate = useNavigate();

  // Global app store bindings
  const storeActiveSplit = useAppStore((s) => s.activeSplit);
  const setStoreActiveSplit = useAppStore((s) => s.setActiveSplit);
  const setStoreTodayCompleted = useAppStore(
    (s) => s.setTodayWorkoutCompleted || s.setIsTodayWorkoutCompleted
  );
  const setStoreTodayWorkout = useAppStore((s) => s.setTodayWorkout);

  // Workout draft store (20-hour expiration check)
  const workoutStore = useWorkoutStore();

  const [activeSplit, setActiveSplit] = useState(storeActiveSplit || null);
  const [todayWorkouts, setTodayWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [pickDayOpen, setPickDayOpen] = useState(false);

  // Determine whether a non-expired active workout draft exists
  const { hasActiveDraft, draftInfo } = useMemo(() => {
    const draft = workoutStore?.draft || workoutStore;
    if (!draft) return { hasActiveDraft: false, draftInfo: null };

    const startedAt = draft.startedAt ? new Date(draft.startedAt).getTime() : null;
    const isExpired = startedAt ? Date.now() - startedAt > TWENTY_HOURS_MS : false;

    if (isExpired) {
      return { hasActiveDraft: false, draftInfo: null };
    }

    const exercises = Array.isArray(draft.exercises) ? draft.exercises : [];
    const hasContent =
      Boolean(workoutStore?.hasActiveDraft) ||
      (exercises.length > 0 && Boolean(startedAt || draft.splitDayLabel || draft.dayId));

    if (!hasContent) return { hasActiveDraft: false, draftInfo: null };

    return {
      hasActiveDraft: true,
      draftInfo: {
        label: draft.splitDayLabel || draft.dayLabel || null,
        dayId: draft.dayId || draft.dayOfWeek || null,
      },
    };
  }, [workoutStore]);

  // Clear expired draft if detected
  useEffect(() => {
    const draft = workoutStore?.draft || workoutStore;
    const startedAt = draft?.startedAt ? new Date(draft.startedAt).getTime() : null;
    if (startedAt && Date.now() - startedAt > TWENTY_HOURS_MS) {
      if (typeof workoutStore?.clearDraft === 'function') {
        workoutStore.clearDraft();
      } else if (typeof workoutStore?.resetWorkout === 'function') {
        workoutStore.resetWorkout();
      }
    }
  }, [workoutStore]);

  const hydrateHomeData = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      setError('');

      const todayStr = getLocalDateString();

      try {
        const [splitsRes, workoutsRes] = await Promise.all([
          api.get('/splits'),
          api.get('/workouts', { params: { date: todayStr } }),
        ]);

        // Normalize splits list and find active split
        const rawSplits = splitsRes?.data?.data ?? splitsRes?.data ?? [];
        const splitsList = Array.isArray(rawSplits) ? rawSplits : [];
        const foundActive = splitsList.find((sp) => sp.isActive) || null;

        setActiveSplit(foundActive);
        if (typeof setStoreActiveSplit === 'function') {
          setStoreActiveSplit(foundActive);
        }

        // Normalize ALL workouts logged today (supports 0, 1, 2+ sessions)
        const rawWorkouts = workoutsRes?.data?.data ?? workoutsRes?.data ?? [];
        const workoutsList = Array.isArray(rawWorkouts)
          ? rawWorkouts
          : rawWorkouts && typeof rawWorkouts === 'object' && rawWorkouts._id
          ? [rawWorkouts]
          : [];

        // Keep chronological order (oldest first) for clean display
        const sortedWorkouts = [...workoutsList].sort((a, b) => {
          const timeA = new Date(a.completedAt || a.createdAt || 0).getTime();
          const timeB = new Date(b.completedAt || b.createdAt || 0).getTime();
          return timeA - timeB;
        });

        setTodayWorkouts(sortedWorkouts);

        const hasAnyCompleted = sortedWorkouts.length > 0;
        if (typeof setStoreTodayCompleted === 'function') {
          setStoreTodayCompleted(hasAnyCompleted);
        }
        if (typeof setStoreTodayWorkout === 'function') {
          setStoreTodayWorkout(sortedWorkouts[sortedWorkouts.length - 1] || null);
        }
      } catch (err) {
        console.error('Failed to hydrate Home Dashboard:', err);
        if (!silent) {
          setError('Could not load your dashboard. Check if the server is running.');
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [setStoreActiveSplit, setStoreTodayCompleted, setStoreTodayWorkout]
  );

  // Hydrate on mount
  useEffect(() => {
    hydrateHomeData();
  }, [hydrateHomeData]);

  // Keep in sync if the user switches back to the tab/app after editing splits or logs
  useEffect(() => {
    const handleFocus = () => hydrateHomeData({ silent: true });
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        hydrateHomeData({ silent: true });
      }
    };

    window.addEventListener('focus', handleFocus);
    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      window.removeEventListener('focus', handleFocus);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [hydrateHomeData]);

  // Match today & tomorrow in activeSplit.days
  const { todayDay, tomorrowDay } = useMemo(() => {
    if (!activeSplit || !Array.isArray(activeSplit.days)) {
      return { todayDay: null, tomorrowDay: null };
    }
    const now = new Date();
    const todayName = DAY_NAMES[now.getDay()];
    const tomorrowName = DAY_NAMES[(now.getDay() + 1) % 7];

    const findByDay = (name) =>
      activeSplit.days.find(
        (d) => d.dayOfWeek?.toLowerCase() === name.toLowerCase()
      ) || null;

    return {
      todayDay: findByDay(todayName),
      tomorrowDay: findByDay(tomorrowName),
    };
  }, [activeSplit]);

  // Check if TODAY's currently scheduled split day has already been logged today
  const isTodayScheduledCompleted = useMemo(() => {
    if (todayWorkouts.length === 0) return false;
    if (!todayDay || todayDay.isRest) {
      // On a Rest Day, any completed session counts as completed for today
      return true;
    }

    return todayWorkouts.some((log) =>
      doesWorkoutMatchSplitDay(log, todayDay, activeSplit?._id)
    );
  }, [todayWorkouts, todayDay, activeSplit]);

  const handleSelectDay = (day) => {
    setPickDayOpen(false);
    const dayParam = day._id || day.dayOfWeek;
    navigate(`/workout/${encodeURIComponent(dayParam)}`);
  };

  return (
    <div className="min-h-screen bg-[#121212] text-white pb-28">
      <TopNavBar
        activeSplitName={activeSplit?.name}
        todayCompleted={todayWorkouts.length > 0}
      />

      <main className="max-w-lg mx-auto px-4 pt-5 space-y-6">
        {/* Subtle Date Header */}
        <div className="flex items-center justify-between px-0.5">
          <p className="text-xs font-medium uppercase tracking-wider text-[#9CA3AF]">
            {getFormattedTodayLabel()}
          </p>
        </div>

        {loading ? (
          <div className="py-12 flex items-center justify-center">
            <AppLoader />
          </div>
        ) : error ? (
          <div className="rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-5 text-center space-y-3">
            <div className="w-10 h-10 rounded-full bg-[#EF4444]/15 text-[#EF4444] flex items-center justify-center mx-auto">
              <AlertCircle className="w-5 h-5" />
            </div>
            <p className="text-sm text-[#9CA3AF]">{error}</p>
            <button
              type="button"
              onClick={() => hydrateHomeData()}
              className="inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#007BFF] hover:bg-[#0069D9] text-white text-sm font-semibold transition"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </div>
        ) : (
          <>
            <HeroCard
              activeSplit={activeSplit}
              todayDay={todayDay}
              tomorrowDay={tomorrowDay}
              todayWorkouts={todayWorkouts}
              isTodayScheduledCompleted={isTodayScheduledCompleted}
              hasActiveDraft={hasActiveDraft}
              draftInfo={draftInfo}
              onOpenPickDay={() => setPickDayOpen(true)}
            />

            <QuickActionGrid
              hasActiveDraft={hasActiveDraft}
              activeSplitName={activeSplit?.name}
            />
          </>
        )}
      </main>

      <PickDayDrawer
        isOpen={pickDayOpen}
        onClose={() => setPickDayOpen(false)}
        splitName={activeSplit?.name || 'Active Split'}
        days={activeSplit?.days || []}
        onSelectDay={handleSelectDay}
      />
    </div>
  );
}
