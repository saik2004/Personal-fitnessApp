import { useState, useEffect, useRef, useCallback } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  Plus,
  Timer,
  Dumbbell,
  Calendar,
  LogOut,
} from "lucide-react";
import api from "../api/axios";
import AppLoader from "../components/AppLoader";
import ExerciseCard from "../components/workout/ExerciseCard";
import FinishWorkoutCard from "../components/workout/FinishWorkoutCard";
import RestTimeModal from "../components/workout/RestTimeModal";
import SwapOrAddExerciseModal from "../components/workout/SwapOrAddExerciseModal";
import EndSessionModal from "../components/workout/EndSessionModal";
import useAppStore from "../store/useAppStore";
import useWorkoutStore from "../store/useWorkoutStore";
import useTimerStore from "../store/useTimerStore";
import {
  getCurrentMesocycleWeek,
  getRirBadgeClasses,
  buildMesocycleSnapshot,
} from "../utils/mesocycle";

const DAY_NAMES = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
const DRAFT_TTL_MS = 20 * 60 * 60 * 1000;
const FALLBACK_DRAFT_KEY = "active_workout_draft_v1";

const getLocalDateString = (date = new Date()) => {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
};

const makeUid = () => `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`;

// Resiliently extracts an array from raw arrays or wrapped Express responses
const extractList = (payload, keys = []) => {
  if (Array.isArray(payload)) return payload;
  if (!payload || typeof payload !== "object") return [];

  for (const key of keys) {
    if (Array.isArray(payload[key])) return payload[key];
  }
  if (Array.isArray(payload.data)) return payload.data;
  if (payload.data && typeof payload.data === "object") {
    for (const key of keys) {
      if (Array.isArray(payload.data[key])) return payload.data[key];
    }
  }
  return [];
};

const createDefaultSets = () => [
  { id: makeUid(), weight: "", reps: "", done: false },
  { id: makeUid(), weight: "", reps: "", done: false },
  { id: makeUid(), weight: "", reps: "", done: false },
];

const hydrateExerciseFromLibrary = (ex, libraryMap) => {
  const libItem =
    (ex.exerciseId && libraryMap.byId.get(String(ex.exerciseId))) ||
    libraryMap.byName.get((ex.name || "").trim().toLowerCase());

  return {
    uid: ex.uid || makeUid(),
    exerciseId: ex.exerciseId || libItem?._id || null,
    name: ex.name,
    muscleGroup: ex.muscleGroup || libItem?.muscleGroup || "Chest",
    videoType: ex.videoType || libItem?.videoType || "none",
    videoUrl: ex.videoUrl || libItem?.videoUrl || "",
    defaultRestSeconds:
      ex.defaultRestSeconds !== undefined && ex.defaultRestSeconds !== null
        ? ex.defaultRestSeconds
        : (libItem?.defaultRestSeconds ?? null),
    wasSwapped: Boolean(ex.wasSwapped),
    swappedFromName: ex.swappedFromName || null,
    isAddedMidSession: Boolean(ex.isAddedMidSession),
    sets:
      Array.isArray(ex.sets) && ex.sets.length > 0
        ? ex.sets
        : createDefaultSets(),
    note: ex.note || "",
  };
};

const findLastSessionForExercise = (workouts, exerciseId, exerciseName) => {
  if (!Array.isArray(workouts) || workouts.length === 0) return null;
  const targetName = (exerciseName || "").trim().toLowerCase();

  for (const log of workouts) {
    const matched = (log.exercises || []).find((ex) => {
      if (
        exerciseId &&
        ex.exerciseId &&
        String(ex.exerciseId) === String(exerciseId)
      ) {
        return true;
      }
      return targetName && (ex.name || "").trim().toLowerCase() === targetName;
    });

    if (matched) {
      return {
        date: log.date,
        splitDayLabel: log.splitDayLabel,
        mesocycleSnapshot: log.mesocycleSnapshot || null,
        sets: matched.sets || [],
        note: matched.note || "",
        wasSwapped: Boolean(matched.wasSwapped),
        swappedFromName: matched.swappedFromName || null,
      };
    }
  }
  return null;
};

export default function ActiveWorkout() {
  const { dayId } = useParams();
  const navigate = useNavigate();

  const timerStore = useTimerStore();

  // Local UI state
  const [loading, setLoading] = useState(true);
  const [emptyState, setEmptyState] = useState(null); // null | 'no-split' | 'rest-day'
  const [activeSplit, setActiveSplit] = useState(null);
  const [libraryExercises, setLibraryExercises] = useState([]);
  const [recentWorkouts, setRecentWorkouts] = useState([]);
  const [previousByUid, setPreviousByUid] = useState({});
  const [loadingPrev, setLoadingPrev] = useState(false);

  // Active session state (synced with useWorkoutStore 20-hour draft)
  const [sessionMeta, setSessionMeta] = useState({
    splitId: null,
    dayKey: "",
    splitDayLabel: "",
    startedAt: null,
  });
  const [exercises, setExercises] = useState([]);
  const [currentIndex, setCurrentIndex] = useState(0);

  // Modals
  const [restConfigTargetIdx, setRestConfigTargetIdx] = useState(null);
  const [manualTimerModalOpen, setManualTimerModalOpen] = useState(false);
  const [swapOrAddModal, setSwapOrAddModal] = useState({
    open: false,
    mode: "add",
    targetIdx: null,
  });
  const [endSessionModalOpen, setEndSessionModalOpen] = useState(false);

  // Save state
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState("");

  // Touch swipe state
  const touchStartX = useRef(null);
  const touchStartY = useRef(null);
  const [dragOffsetX, setDragOffsetX] = useState(0);

  const totalCards = exercises.length + 1; // +1 for FinishWorkoutCard

  const clearStoredDraft = useCallback(() => {
    const storeState = useWorkoutStore.getState();

    // 1. Trigger whichever reset/clear action exists on useWorkoutStore
    const clearFnNames = [
      "clearDraft",
      "clearWorkout",
      "clearSession",
      "discardDraft",
      "discardWorkout",
      "endWorkout",
      "resetWorkout",
      "reset",
    ];
    for (const fnName of clearFnNames) {
      if (typeof storeState[fnName] === "function") {
        storeState[fnName]();
      }
    }

    // 2. Force-reset common draft fields so Home's HeroCard immediately sees no active draft
    useWorkoutStore.setState({
      draft: null,
      session: null,
      activeWorkout: null,
      isActive: false,
      exercises: [],
      startedAt: null,
      splitId: null,
      splitDayId: null,
      dayId: null,
      dayKey: "",
      splitDayLabel: "",
    });

    // 3. Clear Zustand persist storage if useWorkoutStore uses persist middleware
    if (
      useWorkoutStore.persist &&
      typeof useWorkoutStore.persist.clearStorage === "function"
    ) {
      useWorkoutStore.persist.clearStorage();
    }

    // 4. Remove fallback key + any workout-draft keys in localStorage
    try {
      localStorage.removeItem(FALLBACK_DRAFT_KEY);
      Object.keys(localStorage).forEach((key) => {
        if (/workout|draft/i.test(key)) {
          localStorage.removeItem(key);
        }
      });
    } catch {
      // Ignore storage errors
    }
  }, []);

  const persistDraft = useCallback((nextMeta, nextExercises) => {
    const payload = {
      isActive: true,
      splitId: nextMeta.splitId,
      splitDayId: nextMeta.dayKey || null,
      dayKey: nextMeta.dayKey,
      splitDayLabel: nextMeta.splitDayLabel,
      startedAt: nextMeta.startedAt || Date.now(),
      exercises: nextExercises,
    };

    const storeState = useWorkoutStore.getState();
    if (typeof storeState.setDraft === "function") {
      storeState.setDraft(payload);
    } else if (typeof storeState.saveDraft === "function") {
      storeState.saveDraft(payload);
    } else {
      useWorkoutStore.setState({
        ...payload,
        draft: payload,
      });
    }

    try {
      localStorage.setItem(FALLBACK_DRAFT_KEY, JSON.stringify(payload));
    } catch {
      // Ignore storage quota errors
    }
  }, []);

  const readValidDraft = useCallback(() => {
    const storeState = useWorkoutStore.getState();
    let candidate = null;

    if (storeState.draft && Array.isArray(storeState.draft.exercises)) {
      candidate = storeState.draft;
    } else if (
      Array.isArray(storeState.exercises) &&
      storeState.exercises.length > 0 &&
      storeState.startedAt
    ) {
      candidate = {
        splitId: storeState.splitId || null,
        dayKey: storeState.dayKey || storeState.splitDayId || "",
        splitDayLabel: storeState.splitDayLabel || "",
        startedAt: storeState.startedAt,
        exercises: storeState.exercises,
      };
    } else {
      try {
        const raw = localStorage.getItem(FALLBACK_DRAFT_KEY);
        if (raw) candidate = JSON.parse(raw);
      } catch {
        candidate = null;
      }
    }

    if (!candidate || !candidate.startedAt) return null;
    const isExpired = Date.now() - Number(candidate.startedAt) > DRAFT_TTL_MS;
    if (isExpired) {
      clearStoredDraft();
      return null;
    }
    return candidate;
  }, [clearStoredDraft]);

  const stopGlobalTimer = useCallback(() => {
    const tState = useTimerStore.getState();
    if (typeof tState.stopTimer === "function") {
      tState.stopTimer();
    } else {
      useTimerStore.setState({
        isRunning: false,
        isExpanded: false,
        remainingSeconds: 0,
        endTime: null,
      });
    }
  }, []);

  const triggerGlobalRestTimer = useCallback((seconds, label = "") => {
    if (!seconds || seconds <= 0) return;
    const endTime = Date.now() + seconds * 1000;
    const storeState = useTimerStore.getState();

    if (typeof storeState.startTimer === "function") {
      storeState.startTimer(seconds, label);
    } else if (typeof storeState.start === "function") {
      storeState.start(seconds, label);
    } else {
      useTimerStore.setState({
        isRunning: true,
        isExpanded: true,
        durationSeconds: seconds,
        remainingSeconds: seconds,
        endTime,
        label,
      });
    }
  }, []);

  // Always fetch fresh splits, exercise library, and workouts on mount so split/library edits sync immediately
  useEffect(() => {
    let isMounted = true;

    const hydrate = async () => {
      setLoading(true);
      setEmptyState(null);

      try {
        const [splitsRes, libRes, workoutsRes] = await Promise.all([
          api.get("/splits").catch(() => ({ data: [] })),
          api.get("/exercises").catch(() => ({ data: [] })),
          api.get("/workouts").catch(() => ({ data: [] })),
        ]);

        if (!isMounted) return;

        const splitsList = extractList(splitsRes.data, ["splits"]);
        const foundActiveSplit =
          splitsList.find((s) => s.isActive) || splitsList[0] || null;

        const fetchedLibrary = extractList(libRes.data, ["exercises"]);
        const rawWorkouts = extractList(workoutsRes.data, ["workouts", "logs"]);
        const sortedWorkouts = [...rawWorkouts].sort((a, b) =>
          (b.completedAt || b.date || "").localeCompare(
            a.completedAt || a.date || "",
          ),
        );

        setActiveSplit(foundActiveSplit);
        setLibraryExercises(fetchedLibrary);
        setRecentWorkouts(sortedWorkouts);

        // Sync fresh data into useAppStore
        const appState = useAppStore.getState();
        if (foundActiveSplit && typeof appState.setActiveSplit === "function") {
          appState.setActiveSplit(foundActiveSplit);
        }
        if (typeof appState.setExercises === "function") {
          appState.setExercises(fetchedLibrary);
        }

        const libraryMap = {
          byId: new Map(fetchedLibrary.map((item) => [String(item._id), item])),
          byName: new Map(
            fetchedLibrary.map((item) => [
              (item.name || "").trim().toLowerCase(),
              item,
            ]),
          ),
        };

        const todayDayName = DAY_NAMES[new Date().getDay()];
        const existingDraft = readValidDraft();

        // Resolve target split day
        let targetDay = null;
        if (foundActiveSplit?.days?.length > 0) {
          if (!dayId || dayId === "today") {
            targetDay = foundActiveSplit.days.find(
              (d) =>
                (d.dayOfWeek || "").toLowerCase() ===
                todayDayName.toLowerCase(),
            );
          } else {
            targetDay = foundActiveSplit.days.find(
              (d) =>
                String(d._id) === String(dayId) ||
                (d.dayOfWeek || "").toLowerCase() ===
                  String(dayId).toLowerCase(),
            );
          }
        }

        const requestedDayKey = targetDay
          ? String(targetDay._id || targetDay.dayOfWeek)
          : dayId || todayDayName;

        // Only resume an existing 20-hour draft if it matches the requested split day (or is a freestyle draft on /workout/today)
        const existingDraftKey = String(
          existingDraft?.dayKey || existingDraft?.splitDayId || "",
        );
        const isSameDayByKey =
          Boolean(existingDraftKey) &&
          Boolean(requestedDayKey) &&
          existingDraftKey === String(requestedDayKey);
        const isSameDayByLabel =
          !existingDraftKey &&
          Boolean(existingDraft?.splitDayLabel) &&
          Boolean(targetDay?.label) &&
          existingDraft.splitDayLabel.trim().toLowerCase() ===
            targetDay.label.trim().toLowerCase();
        const isFreestyleOnTodayRoute =
          (!dayId || dayId === "today") && existingDraftKey === "freestyle";

        const canResumeDraft =
          Boolean(existingDraft) &&
          existingDraft.exercises?.length > 0 &&
          (isSameDayByKey || isSameDayByLabel || isFreestyleOnTodayRoute);

        if (canResumeDraft) {
          const hydratedDraftExercises = existingDraft.exercises.map((ex) =>
            hydrateExerciseFromLibrary(ex, libraryMap),
          );

          // Find matching split day for the draft itself so another day's exercises are never merged in
          const draftSplitDay =
            foundActiveSplit?.days?.find(
              (d) =>
                (existingDraftKey &&
                  (String(d._id) === existingDraftKey ||
                    (d.dayOfWeek || "").toLowerCase() ===
                      existingDraftKey.toLowerCase())) ||
                (!existingDraftKey &&
                  targetDay &&
                  String(d._id) === String(targetDay._id)),
            ) || null;

          let mergedExercises = [...hydratedDraftExercises];

          if (draftSplitDay && Array.isArray(draftSplitDay.exercises)) {
            const existingIds = new Set(
              mergedExercises
                .map((ex) => (ex.exerciseId ? String(ex.exerciseId) : null))
                .filter(Boolean),
            );
            const existingNames = new Set(
              mergedExercises
                .flatMap((ex) => [ex.name, ex.swappedFromName])
                .filter(Boolean)
                .map((n) => n.trim().toLowerCase()),
            );

            const newlyAddedFromSplit = draftSplitDay.exercises
              .filter((splitEx) => {
                const idMatch =
                  splitEx.exerciseId &&
                  existingIds.has(String(splitEx.exerciseId));
                const nameMatch = existingNames.has(
                  (splitEx.name || "").trim().toLowerCase(),
                );
                return !idMatch && !nameMatch;
              })
              .map((splitEx) =>
                hydrateExerciseFromLibrary(splitEx, libraryMap),
              );

            if (newlyAddedFromSplit.length > 0) {
              mergedExercises = [...mergedExercises, ...newlyAddedFromSplit];
            }
          }

          const resumedMeta = {
            splitId: existingDraft.splitId || foundActiveSplit?._id || null,
            dayKey: existingDraftKey || requestedDayKey,
            splitDayLabel:
              draftSplitDay?.label ||
              existingDraft.splitDayLabel ||
              `${todayDayName} Workout`,
            startedAt: existingDraft.startedAt,
          };

          setSessionMeta(resumedMeta);
          setExercises(mergedExercises);
          persistDraft(resumedMeta, mergedExercises);

          const prevMap = {};
          mergedExercises.forEach((ex) => {
            prevMap[ex.uid] = findLastSessionForExercise(
              sortedWorkouts,
              ex.exerciseId,
              ex.name,
            );
          });
          setPreviousByUid(prevMap);
          setLoading(false);
          return;
        }

        if (!foundActiveSplit) {
          setEmptyState("no-split");
          setLoading(false);
          return;
        }

        if (!targetDay || targetDay.isRest) {
          setEmptyState("rest-day");
          setLoading(false);
          return;
        }

        // Initialize fresh workout session from split day
        const initialExercises = (targetDay.exercises || []).map((ex) =>
          hydrateExerciseFromLibrary(ex, libraryMap),
        );
        const freshMeta = {
          splitId: foundActiveSplit._id || null,
          dayKey: requestedDayKey,
          splitDayLabel: targetDay.label || `${targetDay.dayOfWeek} Workout`,
          startedAt: Date.now(),
        };

        setSessionMeta(freshMeta);
        setExercises(initialExercises);
        persistDraft(freshMeta, initialExercises);

        const prevMap = {};
        initialExercises.forEach((ex) => {
          prevMap[ex.uid] = findLastSessionForExercise(
            sortedWorkouts,
            ex.exerciseId,
            ex.name,
          );
        });
        setPreviousByUid(prevMap);
      } catch (err) {
        console.error("Failed to hydrate active workout:", err);
      } finally {
        if (isMounted) setLoading(false);
      }
    };

    hydrate();

    return () => {
      isMounted = false;
    };
  }, [dayId, persistDraft, readValidDraft]);

  // Refetch exercise library if empty when opening Swap/Add modal
  const openSwapOrAdd = async (mode, targetIdx = null) => {
    setSwapOrAddModal({ open: true, mode, targetIdx });
    if (libraryExercises.length === 0) {
      try {
        const res = await api.get("/exercises");
        const list = extractList(res.data, ["exercises"]);
        setLibraryExercises(list);
      } catch (err) {
        console.error("Failed to refresh exercise library:", err);
      }
    }
  };

  const updateExercisesAndDraft = useCallback(
    (updater) => {
      setExercises((prev) => {
        const next = typeof updater === "function" ? updater(prev) : updater;
        persistDraft(sessionMeta, next);
        return next;
      });
    },
    [persistDraft, sessionMeta],
  );

  const handleUpdateSet = (exIdx, setIdx, field, value) => {
    updateExercisesAndDraft((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const nextSets = ex.sets.map((s, si) =>
          si === setIdx ? { ...s, [field]: value } : s,
        );
        return { ...ex, sets: nextSets };
      }),
    );
  };

  const handleToggleSetDone = (exIdx, setIdx) => {
    let shouldTriggerRest = false;
    let restDuration = 0;
    let exerciseName = "";

    updateExercisesAndDraft((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const nextSets = ex.sets.map((s, si) => {
          if (si !== setIdx) return s;
          const nextDone = !s.done;
          if (nextDone && ex.defaultRestSeconds > 0) {
            shouldTriggerRest = true;
            restDuration = ex.defaultRestSeconds;
            exerciseName = ex.name;
          }
          return { ...s, done: nextDone };
        });
        return { ...ex, sets: nextSets };
      }),
    );

    if (shouldTriggerRest && restDuration > 0) {
      triggerGlobalRestTimer(restDuration, exerciseName);
    }
  };

  const handleAddSet = (exIdx) => {
    updateExercisesAndDraft((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        const lastSet = ex.sets[ex.sets.length - 1];
        return {
          ...ex,
          sets: [
            ...ex.sets,
            {
              id: makeUid(),
              weight: lastSet ? lastSet.weight : "",
              reps: lastSet ? lastSet.reps : "",
              done: false,
            },
          ],
        };
      }),
    );
  };

  const handleDeleteSet = (exIdx, setIdx) => {
    updateExercisesAndDraft((prev) =>
      prev.map((ex, i) => {
        if (i !== exIdx) return ex;
        if (ex.sets.length <= 1) return ex;
        return {
          ...ex,
          sets: ex.sets.filter((_, si) => si !== setIdx),
        };
      }),
    );
  };

  const handleDeleteExercise = (exIdx) => {
    const target = exercises[exIdx];
    if (!target || !target.isAddedMidSession) return;

    const nextExercises = exercises.filter((_, i) => i !== exIdx);
    const maxExerciseIndex = Math.max(0, nextExercises.length - 1);

    setExercises(nextExercises);
    persistDraft(sessionMeta, nextExercises);
    setCurrentIndex((prev) => Math.min(prev, maxExerciseIndex));
    setPreviousByUid((prev) => {
      if (!target.uid || !(target.uid in prev)) return prev;
      const nextMap = { ...prev };
      delete nextMap[target.uid];
      return nextMap;
    });
  };

  const handleUpdateNote = (exIdx, noteValue) => {
    updateExercisesAndDraft((prev) =>
      prev.map((ex, i) => (i === exIdx ? { ...ex, note: noteValue } : ex)),
    );
  };

  const handleSaveExerciseRest = async (totalSeconds) => {
    if (restConfigTargetIdx === null) return;
    const targetEx = exercises[restConfigTargetIdx];
    if (!targetEx) return;

    const nextSeconds = totalSeconds > 0 ? totalSeconds : null;

    updateExercisesAndDraft((prev) =>
      prev.map((ex, i) =>
        i === restConfigTargetIdx
          ? { ...ex, defaultRestSeconds: nextSeconds }
          : ex,
      ),
    );

    if (targetEx.exerciseId) {
      try {
        await api.put(`/exercises/${targetEx.exerciseId}`, {
          defaultRestSeconds: nextSeconds,
        });
        const updatedLib = libraryExercises.map((libEx) =>
          String(libEx._id) === String(targetEx.exerciseId)
            ? { ...libEx, defaultRestSeconds: nextSeconds }
            : libEx,
        );
        setLibraryExercises(updatedLib);
        const appState = useAppStore.getState();
        if (typeof appState.setExercises === "function") {
          appState.setExercises(updatedLib);
        }
      } catch (err) {
        console.error("Failed to persist defaultRestSeconds:", err);
      }
    }
  };

  const handleOpenVideo = (exercise) => {
    if (!exercise?.videoUrl) return;

    const appState = useAppStore.getState();
    const payload = {
      isOpen: true,
      videoType: exercise.videoType,
      videoUrl: exercise.videoUrl,
      title: exercise.name,
    };

    const actionName = [
      "openVideoPopup",
      "openVideo",
      "openVideoPlayer",
      "openVideoModal",
      "showVideo",
      "setVideoPopup",
    ].find((name) => typeof appState[name] === "function");

    if (actionName) {
      const fn = appState[actionName];
      const fnStr = fn.toString();
      const expectsObject =
        /^\s*(async\s*)?\(\s*\{/.test(fnStr) || fn.length === 1;

      if (expectsObject) {
        fn(payload);
      } else {
        fn(exercise.videoType, exercise.videoUrl, exercise.name);
      }
      return;
    }

    // Fallback: match whichever state shape exists in useAppStore
    if ("videoPopup" in appState) {
      useAppStore.setState({ videoPopup: payload });
    } else if ("videoModal" in appState) {
      useAppStore.setState({ videoModal: payload });
    } else {
      useAppStore.setState({
        isOpen: true,
        isVideoOpen: true,
        videoType: exercise.videoType,
        videoUrl: exercise.videoUrl,
        videoTitle: exercise.name,
      });
    }
  };

  const handleSwapOrAddSelect = async (picked) => {
    setLoadingPrev(true);
    const prevSession = findLastSessionForExercise(
      recentWorkouts,
      picked.exerciseId,
      picked.name,
    );

    if (swapOrAddModal.mode === "swap" && swapOrAddModal.targetIdx !== null) {
      const idx = swapOrAddModal.targetIdx;
      const newUid = makeUid();

      updateExercisesAndDraft((prev) =>
        prev.map((ex, i) => {
          if (i !== idx) return ex;
          const originalName =
            ex.wasSwapped && ex.swappedFromName ? ex.swappedFromName : ex.name;
          return {
            uid: newUid,
            exerciseId: picked.exerciseId,
            name: picked.name,
            muscleGroup: picked.muscleGroup,
            videoType: picked.videoType,
            videoUrl: picked.videoUrl,
            defaultRestSeconds: picked.defaultRestSeconds,
            wasSwapped: true,
            swappedFromName: originalName,
            isAddedMidSession: Boolean(ex.isAddedMidSession),
            sets: createDefaultSets(),
            note: "",
          };
        }),
      );

      setPreviousByUid((prev) => ({ ...prev, [newUid]: prevSession }));
    } else {
      const newUid = makeUid();
      const newEx = {
        uid: newUid,
        exerciseId: picked.exerciseId,
        name: picked.name,
        muscleGroup: picked.muscleGroup,
        videoType: picked.videoType,
        videoUrl: picked.videoUrl,
        defaultRestSeconds: picked.defaultRestSeconds,
        wasSwapped: false,
        swappedFromName: null,
        isAddedMidSession: true,
        sets: createDefaultSets(),
        note: "",
      };

      const nextIndex = exercises.length;
      updateExercisesAndDraft((prev) => [...prev, newEx]);
      setPreviousByUid((prev) => ({ ...prev, [newUid]: prevSession }));
      setCurrentIndex(nextIndex);
      setEmptyState(null);
    }

    setLoadingPrev(false);
  };

  // Shared save helper (full workout OR completed-only emergency save)
  const submitWorkoutToServer = async (exercisesToSave) => {
    if (isSaving || exercisesToSave.length === 0) return;
    setIsSaving(true);
    setSaveError("");

    const mesocycleSnapshot = buildMesocycleSnapshot(activeSplit);

    const payload = {
      date: getLocalDateString(),
      splitId: sessionMeta.splitId || activeSplit?._id || null,
      splitDayLabel: sessionMeta.splitDayLabel || "Workout",
      completedAt: new Date().toISOString(),
      mesocycleSnapshot,
      exercises: exercisesToSave.map((ex) => ({
        exerciseId: ex.exerciseId || null,
        name: ex.name,
        muscleGroup: ex.muscleGroup || "Chest",
        wasSwapped: Boolean(ex.wasSwapped),
        swappedFromName: ex.wasSwapped ? ex.swappedFromName || null : null,
        sets: (ex.sets || []).map((s) => ({
          reps: s.reps === "" || s.reps === null ? 0 : Number(s.reps),
          weight: s.weight === "" || s.weight === null ? 0 : Number(s.weight),
          done: Boolean(s.done),
        })),
        note: ex.note || "",
      })),
    };

    try {
      const res = await api.post("/workouts", payload);
      const savedLog =
        res.data?.workout || res.data?.data || res.data || payload;

      clearStoredDraft();
      stopGlobalTimer();

      const appState = useAppStore.getState();
      if (typeof appState.setTodayWorkout === "function") {
        appState.setTodayWorkout(savedLog);
      }
      if (typeof appState.setTodayCompleted === "function") {
        appState.setTodayCompleted(true);
      } else {
        useAppStore.setState({
          todayCompleted: true,
          todayWorkout: savedLog,
        });
      }

      // Refresh Journey Week Tracker immediately after saving workout
      if (typeof appState.fetchJourneyStats === "function") {
        await appState.fetchJourneyStats().catch(() => {});
      }

      setEndSessionModalOpen(false);
      navigate("/", { replace: true });
    } catch (err) {
      console.error("Failed to save workout:", err);
      setSaveError(
        err?.response?.data?.message ||
          "Could not save workout. Check your connection and try again.",
      );
    } finally {
      setIsSaving(false);
    }
  };

  const handleFinishWorkout = () => submitWorkoutToServer(exercises);

  // Emergency End Session: Save only exercises & sets ticked done (✓) so far
  const handleSaveCompletedOnly = () => {
    const completedOnly = exercises
      .map((ex) => ({
        ...ex,
        sets: (ex.sets || []).filter((s) => s.done),
      }))
      .filter((ex) => ex.sets.length > 0);

    if (completedOnly.length === 0) return;
    submitWorkoutToServer(completedOnly);
  };

  // Emergency End Session: Discard draft without logging to MongoDB
  const handleDiscardSession = () => {
    clearStoredDraft();
    stopGlobalTimer();
    setEndSessionModalOpen(false);
    navigate("/", { replace: true });
  };

  // Horizontal touch swipe handlers
  const handleTouchStart = (e) => {
    if (e.touches.length !== 1) return;
    touchStartX.current = e.touches[0].clientX;
    touchStartY.current = e.touches[0].clientY;
  };

  const handleTouchMove = (e) => {
    if (touchStartX.current === null || touchStartY.current === null) return;
    const dx = e.touches[0].clientX - touchStartX.current;
    const dy = e.touches[0].clientY - touchStartY.current;

    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 10) {
      setDragOffsetX(dx * 0.35);
    }
  };

  const handleTouchEnd = (e) => {
    if (touchStartX.current === null) return;
    const dx = e.changedTouches[0].clientX - touchStartX.current;
    const dy = e.changedTouches[0].clientY - touchStartY.current;

    if (Math.abs(dx) > Math.abs(dy) && Math.abs(dx) > 55) {
      if (dx < 0 && currentIndex < totalCards - 1) {
        setCurrentIndex((prev) => prev + 1);
      } else if (dx > 0 && currentIndex > 0) {
        setCurrentIndex((prev) => prev - 1);
      }
    }

    touchStartX.current = null;
    touchStartY.current = null;
    setDragOffsetX(0);
  };

  const goPrev = () => setCurrentIndex((prev) => Math.max(0, prev - 1));
  const goNext = () =>
    setCurrentIndex((prev) => Math.min(totalCards - 1, prev + 1));

  if (loading) {
    return (
      <div className="min-h-dvh bg-[#060608] flex items-center justify-center">
        <AppLoader message="Loading your workout..." />
      </div>
    );
  }

  if (emptyState) {
    return (
      <div className="min-h-dvh bg-[#060608] px-4 pt-5 pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))] text-white">
        <div className="mx-auto max-w-md">
          <button
            type="button"
            onClick={() => navigate("/")}
            className="mb-6 inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#171920] hover:bg-[#1E212B] border border-[#252833] hover:border-[#34394A] pxs-sheen px-3.5 text-xs font-semibold text-[#D1D5DB] hover:text-white active:scale-[0.98] transition"
          >
            <ArrowLeft className="h-4 w-4 text-[#9CA3AF]" />
            <span>Back to Home</span>
          </button>

          <div className="relative overflow-hidden rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-6 text-center space-y-4 shadow-[0_14px_36px_rgba(0,0,0,0.5)]">
            <div
              className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
              style={{
                background:
                  "linear-gradient(90deg, transparent 0%, var(--pxs-accent) 50%, transparent 100%)",
                boxShadow: "0 0 14px rgba(var(--pxs-accent-rgb), 0.6)",
              }}
            />
            <div className="pointer-events-none absolute inset-x-0 top-0 h-28 bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
            <div
              className="pointer-events-none absolute -top-14 left-1/2 -translate-x-1/2 h-32 w-32 rounded-full opacity-[0.18] blur-3xl"
              style={{ backgroundColor: "var(--pxs-accent)" }}
            />

            <div className="relative z-[1] mx-auto flex h-12 w-12 items-center justify-center rounded-xl bg-pxs-accent/15 border border-pxs-accent/35 pxs-sheen text-pxs-accent shadow-[0_0_18px_rgba(var(--pxs-accent-rgb),0.18)]">
              {emptyState === "no-split" ? (
                <Dumbbell className="h-6 w-6" />
              ) : (
                <Calendar className="h-6 w-6" />
              )}
            </div>

            <div className="relative z-[1] space-y-1.5">
              <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-pxs-accent">
                {emptyState === "no-split" ? "Split Required" : "Recovery Day"}
              </p>
              <h1 className="text-lg font-extrabold tracking-tight text-white">
                {emptyState === "no-split"
                  ? "No Active Split Found"
                  : "Today Is a Rest Day"}
              </h1>
              <p className="text-xs text-[#9CA3AF] leading-relaxed">
                {emptyState === "no-split"
                  ? "Create and activate a weekly split template to start guided workouts, or add exercises manually."
                  : "Recovery builds muscle. You can return home to pick any split day or start a freestyle session below."}
              </p>
            </div>

            <div className="relative z-[1] flex flex-col gap-2.5 pt-2">
              <button
                type="button"
                onClick={() => {
                  setSessionMeta({
                    splitId: activeSplit?._id || null,
                    dayKey: "freestyle",
                    splitDayLabel: "Freestyle Workout",
                    startedAt: Date.now(),
                  });
                  openSwapOrAdd("add", null);
                }}
                className="flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-pxs-accent hover:brightness-110 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.32),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition"
              >
                <Plus className="h-4 w-4" />
                <span>Start Freestyle Session</span>
              </button>

              <button
                type="button"
                onClick={() =>
                  navigate(emptyState === "no-split" ? "/splits" : "/")
                }
                className="min-h-[44px] w-full rounded-xl border border-[#2C303D] bg-[#1E2028] hover:border-[#3A3F50] hover:bg-[#242732] pxs-sheen text-xs font-semibold text-[#D1D5DB] hover:text-white active:scale-[0.98] transition"
              >
                {emptyState === "no-split"
                  ? "Go to Split Templates"
                  : "Return to Home"}
              </button>
            </div>
          </div>
        </div>

        <SwapOrAddExerciseModal
          isOpen={swapOrAddModal.open}
          mode="add"
          libraryExercises={libraryExercises}
          onClose={() =>
            setSwapOrAddModal({ open: false, mode: "add", targetIdx: null })
          }
          onSelect={handleSwapOrAddSelect}
        />
      </div>
    );
  }

  const isFinishCard = currentIndex === exercises.length;
  const activeExercise = !isFinishCard ? exercises[currentIndex] : null;
  const meso = activeSplit?.mesocycle;
  const currentMesoWeek = getCurrentMesocycleWeek(meso);

  return (
    <div className="min-h-dvh bg-[#060608] text-white pb-[calc(7.5rem+env(safe-area-inset-bottom,0px))]">
      {/* Top Bar */}
      <header className="sticky top-0 z-30 border-b border-[#22252F] bg-[#060608]/85 backdrop-blur-md">
        <div className="mx-auto flex max-w-lg items-center justify-between gap-2.5 px-4 py-3.5">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              type="button"
              onClick={() => navigate("/")}
              className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#171920] hover:bg-[#1E212B] border border-[#252833] hover:border-[#34394A] pxs-sheen text-[#9CA3AF] hover:text-white active:scale-[0.96] transition"
              aria-label="Back to Home"
            >
              <ArrowLeft className="h-[18px] w-[18px]" />
            </button>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold tracking-tight text-white">
                {sessionMeta.splitDayLabel || "Active Workout"}
              </h1>
              <p className="font-mono text-[10px] font-medium uppercase tracking-[0.12em] tabular-nums text-[#9CA3AF]">
                {isFinishCard
                  ? "Final Recap"
                  : `Exercise ${currentIndex + 1} of ${exercises.length}`}
              </p>
            </div>
          </div>

                  <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setManualTimerModalOpen(true)}
              className="flex h-10 w-10 items-center justify-center rounded-xl bg-[#171920] hover:bg-[#1E212B] border border-[#252833] hover:border-pxs-accent/45 pxs-sheen text-[#9CA3AF] hover:text-pxs-accent active:scale-[0.96] transition"
              title="Start manual rest timer"
              aria-label="Start manual rest timer"
            >
              <Timer className="h-[18px] w-[18px]" />
            </button>

            <button
              type="button"
              onClick={() => openSwapOrAdd("add", null)}
              className="flex h-10 items-center gap-1.5 rounded-xl bg-pxs-accent/14 border border-pxs-accent/40 hover:bg-pxs-accent/22 pxs-sheen px-3 text-[13px] font-semibold text-pxs-accent active:scale-[0.96] transition"
            >
              <Plus className="h-4 w-4" />
              <span>Add</span>
            </button>

            <button
              type="button"
              onClick={() => {
                setSaveError("");
                setEndSessionModalOpen(true);
              }}
              className="flex h-10 items-center gap-1.5 rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 hover:border-[#EF4444]/50 hover:bg-[#EF4444]/18 pxs-sheen px-3 text-[13px] font-semibold text-[#EF4444] active:scale-[0.96] transition"
              title="End session early"
              aria-label="End session early"
            >
              <LogOut className="h-4 w-4" />
              <span>End</span>
            </button>
          </div>

        </div>

        {/* Progress Indicator Bar */}
        <div className="mx-auto max-w-lg px-4 pb-3">
          <div className="flex items-center gap-1.5">
            {Array.from({ length: totalCards }).map((_, idx) => {
              const isCurrent = idx === currentIndex;
              const isDoneEx =
                idx < exercises.length &&
                exercises[idx]?.sets?.length > 0 &&
                exercises[idx].sets.every((s) => s.done);
              return (
                <button
                  key={idx}
                  type="button"
                  onClick={() => setCurrentIndex(idx)}
                  aria-label={
                    idx === exercises.length
                      ? "Go to Finish Workout"
                      : `Go to exercise ${idx + 1}`
                  }
                  className={`h-1.5 flex-1 rounded-full transition-all ${
                    isCurrent
                      ? "bg-pxs-accent shadow-[0_0_8px_rgba(var(--pxs-accent-rgb),0.65)]"
                      : isDoneEx
                        ? "bg-[#34D399]/80"
                        : "bg-[#22252F]"
                  }`}
                />
              );
            })}
          </div>
        </div>
      </header>

      {/* Swipeable Deck Container */}
      <main
        className="mx-auto max-w-lg px-4 pt-4"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      >
        {/* Slim Current Weekly Rule Pill */}
        {meso?.enabled && currentMesoWeek && (
          <div className="mb-3 flex justify-center">
            <div
              className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 font-mono text-[10px] font-semibold uppercase tracking-[0.1em] tabular-nums ${getRirBadgeClasses(
                currentMesoWeek,
              )}`}
            >
              <span>
                Meso {meso.cycleNumber || 1} · Wk{" "}
                {(Number(meso.currentWeekIndex) || 0) + 1} · Target:{" "}
                {currentMesoWeek.label}
              </span>
            </div>
          </div>
        )}

        <div
          className="transition-transform duration-150 ease-out"
          style={{
            transform: dragOffsetX
              ? `translateX(${dragOffsetX}px)`
              : "translateX(0px)",
          }}
        >
          {isFinishCard ? (
            <FinishWorkoutCard
              splitDayLabel={sessionMeta.splitDayLabel}
              exercises={exercises}
              isSaving={isSaving}
              saveError={saveError}
              onAddExercise={() => openSwapOrAdd("add", null)}
              onFinishWorkout={handleFinishWorkout}
            />
          ) : (
            activeExercise && (
              <ExerciseCard
                exercise={activeExercise}
                previousSession={previousByUid[activeExercise.uid] || null}
                isLoadingPrevious={loadingPrev}
                onOpenVideo={handleOpenVideo}
                onOpenRestConfig={() => setRestConfigTargetIdx(currentIndex)}
                onOpenSwap={() => openSwapOrAdd("swap", currentIndex)}
                onDeleteExercise={() => handleDeleteExercise(currentIndex)}
                onUpdateSet={(setIdx, field, val) =>
                  handleUpdateSet(currentIndex, setIdx, field, val)
                }
                onToggleSetDone={(setIdx) =>
                  handleToggleSetDone(currentIndex, setIdx)
                }
                onAddSet={() => handleAddSet(currentIndex)}
                onDeleteSet={(setIdx) => handleDeleteSet(currentIndex, setIdx)}
                onUpdateNote={(val) => handleUpdateNote(currentIndex, val)}
              />
            )
          )}
        </div>

        {/* Prev / Next Navigation Controls */}
        <div className="mt-4 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={goPrev}
            disabled={currentIndex === 0}
            className="flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border border-[#282B36] bg-[#171920] hover:border-[#3A3F50] hover:bg-[#1E2028] pxs-sheen text-xs font-semibold text-[#D1D5DB] hover:text-white active:scale-[0.98] disabled:opacity-35 disabled:pointer-events-none transition"
          >
            <ChevronLeft className="h-4 w-4" />
            <span>Prev</span>
          </button>

          <span className="shrink-0 rounded-lg bg-[#0F1014] border border-[#22252F] px-2.5 py-1 font-mono text-[11px] font-semibold tabular-nums text-[#9CA3AF]">
            {currentIndex + 1} / {totalCards}
          </span>

          <button
            type="button"
            onClick={goNext}
            disabled={currentIndex === totalCards - 1}
            className={`flex min-h-[44px] flex-1 items-center justify-center gap-1.5 rounded-xl border pxs-sheen text-xs font-semibold active:scale-[0.98] disabled:opacity-35 disabled:pointer-events-none transition ${
              currentIndex === exercises.length - 1
                ? "border-pxs-accent/40 bg-pxs-accent/14 text-pxs-accent hover:bg-pxs-accent/22"
                : "border-[#282B36] bg-[#171920] hover:border-pxs-accent/45 hover:bg-[#1E2028] text-white"
            }`}
          >
            <span>
              {currentIndex === exercises.length - 1 ? "Finish" : "Next"}
            </span>
            <ChevronRight className="h-4 w-4" />
          </button>
        </div>
      </main>

      {/* Per-Exercise Rest Time Config Modal */}
      <RestTimeModal
        isOpen={restConfigTargetIdx !== null}
        onClose={() => setRestConfigTargetIdx(null)}
        initialSeconds={
          restConfigTargetIdx !== null
            ? exercises[restConfigTargetIdx]?.defaultRestSeconds || 0
            : 0
        }
        title="Exercise Rest Timer"
        subtitle="Auto-starts whenever you tick a set ✓"
        confirmLabel="Save Rest Time"
        mode="save"
        onConfirm={handleSaveExerciseRest}
      />

      {/* Manual Global Rest Timer Setter Modal */}
      <RestTimeModal
        isOpen={manualTimerModalOpen}
        onClose={() => setManualTimerModalOpen(false)}
        initialSeconds={timerStore.durationSeconds || 0}
        title="Start Rest Timer"
        subtitle="Manual MM:SS countdown"
        confirmLabel="Start Timer"
        mode="start"
        onConfirm={(secs) => triggerGlobalRestTimer(secs, "Manual Rest")}
      />

      {/* Swap or Add Exercise Modal */}
      <SwapOrAddExerciseModal
        isOpen={swapOrAddModal.open}
        mode={swapOrAddModal.mode}
        currentExerciseName={
          swapOrAddModal.targetIdx !== null
            ? exercises[swapOrAddModal.targetIdx]?.name || ""
            : ""
        }
        libraryExercises={libraryExercises}
        onClose={() =>
          setSwapOrAddModal({ open: false, mode: "add", targetIdx: null })
        }
        onSelect={handleSwapOrAddSelect}
      />

      {/* Emergency End Session Modal */}
      <EndSessionModal
        isOpen={endSessionModalOpen}
        onClose={() => setEndSessionModalOpen(false)}
        exercises={exercises}
        isSaving={isSaving}
        saveError={saveError}
        onSaveCompleted={handleSaveCompletedOnly}
        onDiscardSession={handleDiscardSession}
      />
    </div>
  );
}
