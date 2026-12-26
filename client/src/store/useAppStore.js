import { create } from 'zustand';
import api from '../api/axios';
import { getMondayYYYYMMDD } from '../utils/mesocycle';

function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, '0');
  const day = String(now.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export const useAppStore = create((set) => ({
  activeSplit: null,
  todayCompleted: false,
  todayWorkoutLog: null,
  exercises: [],
  journeyStats: null,
  isLoadingJourney: false,
  dismissedMesoBannerKey: null,
  isHydratingApp: false,
  appHydrated: false,

  videoPopup: {
    isOpen: false,
    videoType: 'none',
    videoUrl: '',
    title: '',
  },

  setActiveSplit: (split) => set({ activeSplit: split }),

  setTodayCompletion: (isCompleted, workoutLog = null) =>
    set({
      todayCompleted: Boolean(isCompleted),
      todayWorkoutLog: workoutLog,
    }),

  setExercises: (exercises) =>
    set({ exercises: Array.isArray(exercises) ? exercises : [] }),

  addExerciseToCache: (exercise) =>
    set((state) => ({
      exercises: [exercise, ...state.exercises],
    })),

  updateExerciseInCache: (updatedExercise) =>
    set((state) => ({
      exercises: state.exercises.map((item) =>
        item._id === updatedExercise._id ? updatedExercise : item
      ),
    })),

  removeExerciseFromCache: (exerciseId) =>
    set((state) => ({
      exercises: state.exercises.filter((item) => item._id !== exerciseId),
    })),

  setJourneyStats: (journeyStats) => set({ journeyStats: journeyStats || null }),

  dismissMesoBanner: (splitId) => {
    const key = `${splitId || 'none'}_${getMondayYYYYMMDD(new Date())}`;
    set({ dismissedMesoBannerKey: key });
  },

  fetchJourneyStats: async () => {
    set({ isLoadingJourney: true });
    try {
      const res = await api.get('/journey');
      const stats = res.data?.data ?? res.data ?? null;
      set({ journeyStats: stats, isLoadingJourney: false });
      return stats;
    } catch {
      set({ isLoadingJourney: false });
      return null;
    }
  },

  updateJourneyConfig: async (payload) => {
    set({ isLoadingJourney: true });
    try {
      const res = await api.put('/journey', payload);
      const stats = res.data?.data ?? res.data ?? null;
      set({ journeyStats: stats, isLoadingJourney: false });
      return stats;
    } catch (error) {
      set({ isLoadingJourney: false });
      throw error;
    }
  },

  advanceSplitMesocycle: async (splitId, payload) => {
    const res = await api.patch(`/splits/${splitId}/mesocycle/advance`, payload);
    const updatedSplit = res.data?.data ?? res.data ?? null;
    if (updatedSplit?._id) {
      set((state) => ({
        activeSplit:
          state.activeSplit?._id === updatedSplit._id ? updatedSplit : state.activeSplit,
      }));
    }
    return updatedSplit;
  },

  openVideoPopup: ({ videoType, videoUrl, title = '' }) => {
    if (!videoUrl || videoType === 'none') return;
    set({
      videoPopup: {
        isOpen: true,
        videoType,
        videoUrl,
        title,
      },
    });
  },

  closeVideoPopup: () =>
    set({
      videoPopup: {
        isOpen: false,
        videoType: 'none',
        videoUrl: '',
        title: '',
      },
    }),

  hydrateApp: async () => {
    set({ isHydratingApp: true });
    const today = getTodayDateString();

    try {
      const [splitsRes, exercisesRes, todayWorkoutRes, journeyRes] =
        await Promise.allSettled([
          api.get('/splits'),
          api.get('/exercises'),
          api.get('/workouts', { params: { date: today } }),
          api.get('/journey'),
        ]);

      let activeSplit = null;
      if (splitsRes.status === 'fulfilled') {
        const splitsData = splitsRes.value.data;
        const splitsList = Array.isArray(splitsData)
          ? splitsData
          : splitsData?.splits || splitsData?.data || [];
        activeSplit = splitsList.find((s) => s.isActive) || null;
      }

      let exercises = [];
      if (exercisesRes.status === 'fulfilled') {
        const exData = exercisesRes.value.data;
        exercises = Array.isArray(exData)
          ? exData
          : exData?.exercises || exData?.data || [];
      }

      let todayCompleted = false;
      let todayWorkoutLog = null;
      if (todayWorkoutRes.status === 'fulfilled') {
        const wData = todayWorkoutRes.value.data;
        const logs = Array.isArray(wData)
          ? wData
          : wData?.workouts || wData?.data || (wData?._id ? [wData] : []);
        if (logs.length > 0) {
          todayCompleted = true;
          todayWorkoutLog = logs[0];
        }
      }

      let journeyStats = null;
      if (journeyRes.status === 'fulfilled') {
        const jData = journeyRes.value.data;
        journeyStats = jData?.data ?? jData ?? null;
      }

      set({
        activeSplit,
        exercises,
        todayCompleted,
        todayWorkoutLog,
        journeyStats,
        isHydratingApp: false,
        appHydrated: true,
      });
    } catch {
      set({
        isHydratingApp: false,
        appHydrated: true,
      });
    }
  },
}));

export default useAppStore;
