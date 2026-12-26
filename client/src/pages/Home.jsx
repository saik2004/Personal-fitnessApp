import { useCallback, useEffect, useMemo, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  RefreshCw,
  X,
  ArrowRight,
  RotateCcw,
  SkipForward,
  Loader2,
} from "lucide-react";
import api from "../api/axios";
import AppLoader from "../components/AppLoader";
import { useAppStore } from "../store/useAppStore";
import { useWorkoutStore } from "../store/useWorkoutStore";
import TopNavBar from "../components/home/TopNavBar";
import HeroCard from "../components/home/HeroCard";
import QuickActionGrid from "../components/home/QuickActionGrid";
import PickDayDrawer from "../components/home/PickDayDrawer";
import JourneyModal from "../components/home/JourneyModal";
import {
  getCurrentMesocycleWeek,
  getNextMesocycleWeek,
  isNewWeekPromptDue,
  isCurrentWeekZeroRir,
  getMondayYYYYMMDD,
  getRirBadgeClasses,
} from "../utils/mesocycle";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const TWENTY_HOURS_MS = 20 * 60 * 60 * 1000;

function getLocalDateString(date = new Date()) {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

function getFormattedTodayLabel() {
  return new Date().toLocaleDateString(undefined, {
    weekday: "long",
    month: "short",
    day: "numeric",
  });
}

function normalizeLabel(value) {
  return String(value || "")
    .trim()
    .toLowerCase();
}

function doesWorkoutMatchSplitDay(workout, splitDay, activeSplitId) {
  if (!workout || !splitDay) return false;

  // If both have splitId, ensure they belong to the same split
  if (
    workout.splitId &&
    activeSplitId &&
    String(workout.splitId) !== String(activeSplitId)
  ) {
    return false;
  }

  // Match by dayId if present on the log
  if (
    workout.splitDayId &&
    splitDay._id &&
    String(workout.splitDayId) === String(splitDay._id)
  ) {
    return true;
  }

  // Match by normalized label
  const loggedLabel = normalizeLabel(workout.splitDayLabel);
  const scheduledLabel = normalizeLabel(
    splitDay.label || `${splitDay.dayOfWeek} Workout`,
  );

  if (loggedLabel && scheduledLabel && loggedLabel === scheduledLabel) {
    return true;
  }

  return false;
}

function doesDraftMatchSplitDay(draftInfo, splitDay, activeSplitId) {
  if (!draftInfo || !splitDay) return false;

  if (
    draftInfo.splitId &&
    activeSplitId &&
    String(draftInfo.splitId) !== String(activeSplitId)
  ) {
    return false;
  }

  if (draftInfo.dayId) {
    if (splitDay._id && String(draftInfo.dayId) === String(splitDay._id)) {
      return true;
    }
    if (
      splitDay.dayOfWeek &&
      normalizeLabel(draftInfo.dayId) === normalizeLabel(splitDay.dayOfWeek)
    ) {
      return true;
    }
    if (normalizeLabel(draftInfo.dayId) !== "today") {
      return false;
    }
  }

  const draftLabel = normalizeLabel(draftInfo.label);
  const scheduledLabel = normalizeLabel(
    splitDay.label || `${splitDay.dayOfWeek} Workout`,
  );

  return Boolean(draftLabel && scheduledLabel && draftLabel === scheduledLabel);
}

export default function Home() {
  const navigate = useNavigate();

  // Global app store bindings
  const storeActiveSplit = useAppStore((s) => s.activeSplit);
  const setStoreActiveSplit = useAppStore((s) => s.setActiveSplit);
  const setStoreTodayCompleted = useAppStore(
    (s) => s.setTodayWorkoutCompleted || s.setIsTodayWorkoutCompleted,
  );
  const setStoreTodayWorkout = useAppStore((s) => s.setTodayWorkout);

  // Journey & Mesocycle store bindings
  const journeyStats = useAppStore((s) => s.journeyStats);
  const setJourneyStats = useAppStore((s) => s.setJourneyStats);
  const updateJourneyConfig = useAppStore((s) => s.updateJourneyConfig);
  const advanceSplitMesocycle = useAppStore((s) => s.advanceSplitMesocycle);
  const dismissedMesoBannerKey = useAppStore((s) => s.dismissedMesoBannerKey);
  const dismissMesoBanner = useAppStore((s) => s.dismissMesoBanner);

  // Workout draft store (20-hour expiration check)
  const workoutStore = useWorkoutStore();

  const [activeSplit, setActiveSplit] = useState(storeActiveSplit || null);
  const [todayWorkouts, setTodayWorkouts] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [pickDayOpen, setPickDayOpen] = useState(false);
  const [selectedDayKey, setSelectedDayKey] = useState(null);

  // Phase 6.2 local UI state
  const [journeyOpen, setJourneyOpen] = useState(false);
  const [showSkipDeloadPicker, setShowSkipDeloadPicker] = useState(false);
  const [customStartRir, setCustomStartRir] = useState(3);
  const [bannerBusy, setBannerBusy] = useState(false);

  // Determine whether a non-expired active workout draft exists
  const { hasActiveDraft, draftInfo } = useMemo(() => {
    const draft = workoutStore?.draft || workoutStore;
    if (!draft) return { hasActiveDraft: false, draftInfo: null };

    const startedAt = draft.startedAt
      ? new Date(draft.startedAt).getTime()
      : null;
    const isExpired = startedAt
      ? Date.now() - startedAt > TWENTY_HOURS_MS
      : false;

    if (isExpired) {
      return { hasActiveDraft: false, draftInfo: null };
    }

    const exercises = Array.isArray(draft.exercises) ? draft.exercises : [];
    const hasContent =
      Boolean(workoutStore?.hasActiveDraft) ||
      (exercises.length > 0 &&
        Boolean(
          draft.isActive ||
          startedAt ||
          draft.splitDayLabel ||
          draft.splitDayId ||
          draft.dayKey ||
          draft.dayId,
        ));

    if (!hasContent) return { hasActiveDraft: false, draftInfo: null };

    return {
      hasActiveDraft: true,
      draftInfo: {
        splitId: draft.splitId || null,
        label: draft.splitDayLabel || draft.dayLabel || null,
        dayId:
          draft.splitDayId ||
          draft.dayKey ||
          draft.dayId ||
          draft.dayOfWeek ||
          null,
        exercises,
      },
    };
  }, [workoutStore]);

  // Clear expired draft if detected
  useEffect(() => {
    const draft = workoutStore?.draft || workoutStore;
    const startedAt = draft?.startedAt
      ? new Date(draft.startedAt).getTime()
      : null;
    if (startedAt && Date.now() - startedAt > TWENTY_HOURS_MS) {
      if (typeof workoutStore?.clearDraft === "function") {
        workoutStore.clearDraft();
      } else if (typeof workoutStore?.resetWorkout === "function") {
        workoutStore.resetWorkout();
      }
    }
  }, [workoutStore]);

  const hydrateHomeData = useCallback(
    async ({ silent = false } = {}) => {
      if (!silent) setLoading(true);
      setError("");

      const todayStr = getLocalDateString();

      try {
        const [splitsRes, workoutsRes, journeyResult] = await Promise.all([
          api.get("/splits"),
          api.get("/workouts", { params: { date: todayStr } }),
          api.get("/journey").catch(() => null),
        ]);

        // Normalize splits list and find active split
        const rawSplits = splitsRes?.data?.data ?? splitsRes?.data ?? [];
        const splitsList = Array.isArray(rawSplits) ? rawSplits : [];
        const foundActive = splitsList.find((sp) => sp.isActive) || null;

        setActiveSplit(foundActive);
        if (typeof setStoreActiveSplit === "function") {
          setStoreActiveSplit(foundActive);
        }

        // Normalize ALL workouts logged today (supports 0, 1, 2+ sessions)
        const rawWorkouts = workoutsRes?.data?.data ?? workoutsRes?.data ?? [];
        const workoutsList = Array.isArray(rawWorkouts)
          ? rawWorkouts
          : rawWorkouts && typeof rawWorkouts === "object" && rawWorkouts._id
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
        if (typeof setStoreTodayCompleted === "function") {
          setStoreTodayCompleted(hasAnyCompleted);
        }
        if (typeof setStoreTodayWorkout === "function") {
          setStoreTodayWorkout(
            sortedWorkouts[sortedWorkouts.length - 1] || null,
          );
        }

        // Update Journey stats without blocking Home if unavailable
        if (journeyResult && typeof setJourneyStats === "function") {
          const jData =
            journeyResult?.data?.data ?? journeyResult?.data ?? null;
          if (jData) setJourneyStats(jData);
        }
      } catch (err) {
        console.error("Failed to hydrate Home Dashboard:", err);
        if (!silent) {
          setError(
            "Could not load your dashboard. Check if the server is running.",
          );
        }
      } finally {
        if (!silent) setLoading(false);
      }
    },
    [
      setStoreActiveSplit,
      setStoreTodayCompleted,
      setStoreTodayWorkout,
      setJourneyStats,
    ],
  );

  // Hydrate on mount
  useEffect(() => {
    hydrateHomeData();
  }, [hydrateHomeData]);

  // Keep in sync if the user switches back to the tab/app after editing splits or logs
  useEffect(() => {
    const handleFocus = () => hydrateHomeData({ silent: true });
    const handleVisibility = () => {
      if (document.visibilityState === "visible") {
        hydrateHomeData({ silent: true });
      }
    };

    window.addEventListener("focus", handleFocus);
    document.addEventListener("visibilitychange", handleVisibility);
    return () => {
      window.removeEventListener("focus", handleFocus);
      document.removeEventListener("visibilitychange", handleVisibility);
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
        (d) => d.dayOfWeek?.toLowerCase() === name.toLowerCase(),
      ) || null;

    return {
      todayDay: findByDay(todayName),
      tomorrowDay: findByDay(tomorrowName),
    };
  }, [activeSplit]);

  // Resolve manually switched day (if any) and active draft's matching split day
  const selectedDay = useMemo(() => {
    if (!selectedDayKey || !Array.isArray(activeSplit?.days)) return null;
    return (
      activeSplit.days.find(
        (d) =>
          (d._id && String(d._id) === String(selectedDayKey)) ||
          normalizeLabel(d.dayOfWeek) === normalizeLabel(selectedDayKey),
      ) || null
    );
  }, [selectedDayKey, activeSplit]);

  const draftDay = useMemo(() => {
    if (!hasActiveDraft || !draftInfo || !Array.isArray(activeSplit?.days)) {
      return null;
    }
    return (
      activeSplit.days.find((d) =>
        doesDraftMatchSplitDay(draftInfo, d, activeSplit?._id),
      ) || null
    );
  }, [hasActiveDraft, draftInfo, activeSplit]);

  const displayDay =
    selectedDay || (hasActiveDraft && draftDay ? draftDay : todayDay);

  const isDraftMatchingDisplayDay = useMemo(() => {
    if (!hasActiveDraft || !draftInfo) return false;
    if (displayDay) {
      return doesDraftMatchSplitDay(draftInfo, displayDay, activeSplit?._id);
    }
    // Freestyle draft when no split day is selected
    return !selectedDay;
  }, [hasActiveDraft, draftInfo, displayDay, activeSplit, selectedDay]);

  // Check if TODAY's currently scheduled split day has already been logged today
  const isTodayScheduledCompleted = useMemo(() => {
    if (todayWorkouts.length === 0) return false;
    if (!todayDay || todayDay.isRest) {
      // On a Rest Day, any completed session counts as completed for today
      return true;
    }

    return todayWorkouts.some((log) =>
      doesWorkoutMatchSplitDay(log, todayDay, activeSplit?._id),
    );
  }, [todayWorkouts, todayDay, activeSplit]);

  // Prompted Week Advance Banner logic
  const meso = activeSplit?.mesocycle;
  const currentWeek = getCurrentMesocycleWeek(meso);
  const nextWeek = getNextMesocycleWeek(meso);
  const bannerKey = `${activeSplit?._id || "none"}_${getMondayYYYYMMDD(new Date())}`;
  const showWeekAdvanceBanner =
    Boolean(activeSplit?._id) &&
    isNewWeekPromptDue(meso) &&
    dismissedMesoBannerKey !== bannerKey &&
    Boolean(currentWeek);
  const isZeroRirComplete = isCurrentWeekZeroRir(meso);

  const handleMesoAction = async (payload) => {
    if (!activeSplit?._id || typeof advanceSplitMesocycle !== "function")
      return;
    setBannerBusy(true);
    try {
      const updated = await advanceSplitMesocycle(activeSplit._id, payload);
      if (updated) {
        setActiveSplit(updated);
      }
      setShowSkipDeloadPicker(false);
    } catch (err) {
      console.error("Failed to advance mesocycle week:", err);
    } finally {
      setBannerBusy(false);
    }
  };

  const handleSelectDay = (day) => {
    setPickDayOpen(false);
    const dayKey = day._id || day.dayOfWeek;
    if (dayKey) {
      setSelectedDayKey(dayKey);
    }
  };

  return (
    <div className="min-h-dvh bg-[#060608] text-white pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))]">
      <TopNavBar
        activeSplitName={activeSplit?.name}
        todayCompleted={todayWorkouts.length > 0}
      />

      <main className="max-w-lg mx-auto px-4 pt-4 space-y-5">
        {/* Subtle Telemetry Date Header */}
        <div className="flex items-center justify-between px-0.5">
          <p className="font-mono text-[10px] font-medium uppercase tracking-[0.14em] tabular-nums text-[#9CA3AF]">
            {getFormattedTodayLabel()}
          </p>
        </div>

        {loading ? (
          <div className="py-16 flex items-center justify-center">
            <AppLoader />
          </div>
        ) : error ? (
          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#13151C] to-[#0F1014] border border-[#EF4444]/30 pxs-sheen p-5 text-center space-y-3.5">
            <div className="absolute inset-x-0 top-0 h-[2px] bg-gradient-to-r from-transparent via-[#EF4444]/75 to-transparent" />
            <div className="w-11 h-11 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 text-[#EF4444] flex items-center justify-center mx-auto">
              <AlertCircle className="w-5 h-5" />
            </div>
            <p className="text-sm text-[#D1D5DB] leading-relaxed">{error}</p>
            <button
              type="button"
              onClick={() => hydrateHomeData()}
              className="inline-flex items-center justify-center gap-2 min-h-[44px] px-5 rounded-xl bg-pxs-accent hover:brightness-110 text-white text-sm font-semibold shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition"
            >
              <RefreshCw className="w-4 h-4" />
              Retry
            </button>
          </div>
        ) : (
          <>
            {/* Compact Dismissible Prompted Week Advance Banner */}
            {showWeekAdvanceBanner && (
              <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#13151C] to-[#0F1014] border border-pxs-accent/35 pxs-sheen p-4 space-y-3">
                <div className="absolute inset-x-0 top-0 h-[1.5px] bg-gradient-to-r from-transparent via-[var(--pxs-accent)]/80 to-transparent" />
                <div className="pointer-events-none absolute -top-10 -right-10 w-28 h-28 rounded-full bg-pxs-accent/12 blur-2xl" />

                <div className="relative flex items-start justify-between gap-2.5">
                  <div className="space-y-1.5 min-w-0">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] tabular-nums text-pxs-accent">
                        Meso {meso?.cycleNumber || 1} · New Week
                      </span>
                      <span
                        className={`inline-flex items-center px-2 py-0.5 rounded-full border font-mono text-[10px] font-semibold uppercase tracking-[0.1em] tabular-nums ${getRirBadgeClasses(
                          currentWeek,
                        )}`}
                      >
                        Wk {(Number(meso?.currentWeekIndex) || 0) + 1} ·{" "}
                        {currentWeek.label}
                      </span>
                    </div>
                    <p className="text-xs text-[#D1D5DB] leading-relaxed tabular-nums">
                      {isZeroRirComplete
                        ? "0 RIR week complete"
                        : nextWeek
                          ? `Week ${(Number(meso?.currentWeekIndex) || 0) + 1} (${currentWeek.label}) done — Move to Week ${
                              (Number(meso?.currentWeekIndex) || 0) + 2
                            } (${nextWeek.label})?`
                          : `Final week (${currentWeek.label}) done — Start Mesocycle ${
                              (meso?.cycleNumber || 1) + 1
                            }?`}
                    </p>
                  </div>

                  <button
                    type="button"
                    disabled={bannerBusy}
                    onClick={() => dismissMesoBanner(activeSplit._id)}
                    className="w-11 h-11 -mr-1.5 -mt-1.5 rounded-xl bg-[#171920] hover:bg-[#1E212B] border border-[#22252F] hover:border-[#2F3342] pxs-sheen text-[#9CA3AF] hover:text-white flex items-center justify-center shrink-0 active:scale-[0.98] transition disabled:opacity-50"
                    aria-label="Dismiss week prompt"
                  >
                    <X className="w-4 h-4" />
                  </button>
                </div>

                <div className="relative flex flex-wrap items-center gap-2">
                  {isZeroRirComplete ? (
                    <>
                      <button
                        type="button"
                        disabled={bannerBusy}
                        onClick={() => handleMesoAction({ action: "advance" })}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#34D399]/15 hover:bg-[#34D399]/22 border border-[#34D399]/35 text-[#34D399] text-xs font-semibold active:scale-[0.98] transition disabled:opacity-50"
                      >
                        {bannerBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5" />
                        )}
                        <span>
                          {nextWeek?.type === "deload"
                            ? "Start Deload"
                            : "Advance"}
                        </span>
                      </button>

                      <button
                        type="button"
                        disabled={bannerBusy}
                        onClick={() => {
                          setCustomStartRir(meso?.startRir ?? 3);
                          setShowSkipDeloadPicker((prev) => !prev);
                        }}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-pxs-accent hover:brightness-110 text-white text-xs font-semibold shadow-[0_8px_20px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-50"
                      >
                        <SkipForward className="w-3.5 h-3.5" />
                        <span>Skip Deload → New Meso</span>
                      </button>

                      <button
                        type="button"
                        disabled={bannerBusy}
                        onClick={() => handleMesoAction({ action: "repeat" })}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#0B0D11] hover:bg-[#171920] border border-[#22252F] hover:border-[#2F3342] font-mono text-[10px] uppercase tracking-[0.12em] font-semibold text-[#9CA3AF] hover:text-white active:scale-[0.98] transition disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Repeat 0 RIR</span>
                      </button>
                    </>
                  ) : (
                    <>
                      <button
                        type="button"
                        disabled={bannerBusy}
                        onClick={() => handleMesoAction({ action: "advance" })}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-4 rounded-xl bg-pxs-accent hover:brightness-110 text-white text-xs font-semibold shadow-[0_8px_20px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-50"
                      >
                        {bannerBusy ? (
                          <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        ) : (
                          <ArrowRight className="w-3.5 h-3.5" />
                        )}
                        <span>Advance</span>
                      </button>

                      <button
                        type="button"
                        disabled={bannerBusy}
                        onClick={() => handleMesoAction({ action: "repeat" })}
                        className="inline-flex items-center justify-center gap-1.5 min-h-[44px] px-3.5 rounded-xl bg-[#0B0D11] hover:bg-[#171920] border border-[#22252F] hover:border-[#2F3342] font-mono text-[10px] uppercase tracking-[0.12em] font-semibold text-[#9CA3AF] hover:text-white active:scale-[0.98] transition disabled:opacity-50"
                      >
                        <RotateCcw className="w-3.5 h-3.5" />
                        <span>Repeat</span>
                      </button>
                    </>
                  )}
                </div>

                {showSkipDeloadPicker && (
                  <div className="relative rounded-xl bg-[#0B0D11]/90 border border-[#22252F] p-3 flex flex-wrap items-center gap-2">
                    <span className="font-mono text-[10px] uppercase tracking-[0.12em] text-[#9CA3AF]">
                      Start RIR:
                    </span>
                    {[2, 3, 4].map((preset) => (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => setCustomStartRir(preset)}
                        className={`min-h-[44px] px-3 rounded-lg border font-mono text-[11px] font-semibold tabular-nums active:scale-[0.96] transition ${
                          customStartRir === preset
                            ? "bg-pxs-accent/15 border-pxs-accent/50 text-white"
                            : "bg-[#171920] border-[#22252F] hover:border-[#2F3342] text-[#9CA3AF] hover:text-white"
                        }`}
                      >
                        {preset} RIR
                      </button>
                    ))}
                    <input
                      type="number"
                      min={0}
                      max={10}
                      value={customStartRir}
                      onChange={(e) =>
                        setCustomStartRir(
                          Math.max(
                            0,
                            Math.min(10, Number(e.target.value) || 0),
                          ),
                        )
                      }
                      className="w-14 min-h-[44px] px-2 rounded-lg bg-[#171920] border border-[#22252F] font-mono text-xs font-semibold text-center tabular-nums text-white focus:outline-none focus:border-pxs-accent transition"
                    />
                    <button
                      type="button"
                      disabled={bannerBusy}
                      onClick={() =>
                        handleMesoAction({
                          action: "skip_deload_new_cycle",
                          newStartRir: customStartRir,
                          includeDeload: meso?.includeDeload ?? true,
                        })
                      }
                      className="min-h-[44px] px-3.5 rounded-xl bg-pxs-accent hover:brightness-110 text-white text-xs font-semibold tabular-nums shadow-[0_6px_18px_rgba(var(--pxs-accent-rgb),0.26),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition disabled:opacity-50"
                    >
                      Start Meso {(meso?.cycleNumber || 1) + 1}
                    </button>
                  </div>
                )}
              </div>
            )}

            <HeroCard
              activeSplit={activeSplit}
              todayDay={todayDay}
              displayDay={displayDay}
              tomorrowDay={tomorrowDay}
              todayWorkouts={todayWorkouts}
              isTodayScheduledCompleted={isTodayScheduledCompleted}
              hasActiveDraft={hasActiveDraft}
              isDraftMatchingDisplayDay={isDraftMatchingDisplayDay}
              isManuallySwitched={Boolean(selectedDay)}
              draftInfo={draftInfo}
              onOpenPickDay={() => setPickDayOpen(true)}
            />

            <QuickActionGrid
              hasActiveDraft={hasActiveDraft}
              activeSplitName={activeSplit?.name}
              journeyStats={journeyStats}
              onOpenJourney={() => setJourneyOpen(true)}
            />
          </>
        )}
      </main>

      <PickDayDrawer
        isOpen={pickDayOpen}
        onClose={() => setPickDayOpen(false)}
        splitName={activeSplit?.name || "Active Split"}
        days={activeSplit?.days || []}
        onSelectDay={handleSelectDay}
      />

      <JourneyModal
        isOpen={journeyOpen}
        onClose={() => setJourneyOpen(false)}
        journeyStats={journeyStats}
        onSaveConfig={updateJourneyConfig}
      />
    </div>
  );
}
