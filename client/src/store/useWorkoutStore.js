import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export const WORKOUT_DRAFT_EXPIRATION_MS = 20 * 60 * 60 * 1000;
const STORAGE_KEY = 'fitness-pwa-workout-draft';

function createClientId(prefix = 'id') {
  return `${prefix}_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`;
}

function buildInitialSets(previousSets = []) {
  if (Array.isArray(previousSets) && previousSets.length > 0) {
    return previousSets.map((s) => ({
      id: createClientId('set'),
      reps: s.reps ?? '',
      weight: s.weight ?? '',
      done: false,
    }));
  }

  return [
    {
      id: createClientId('set'),
      reps: '',
      weight: '',
      done: false,
    },
  ];
}

const initialDraftState = {
  isActive: false,
  splitId: null,
  splitDayId: null,
  splitDayLabel: '',
  startedAt: null,
  activeExerciseIndex: 0,
  exercises: [],
};

export const useWorkoutStore = create(
  persist(
    (set, get) => ({
      ...initialDraftState,

      checkExpiration: () => {
        const { startedAt, isActive } = get();
        if (!isActive || !startedAt) return false;

        const isExpired = Date.now() - startedAt > WORKOUT_DRAFT_EXPIRATION_MS;
        if (isExpired) {
          set({ ...initialDraftState });
          return true;
        }
        return false;
      },

      startWorkout: ({
        splitId = null,
        splitDayId = null,
        splitDayLabel = '',
        exercises = [],
      }) => {
        const formattedExercises = exercises.map((ex) => ({
          id: createClientId('ex'),
          exerciseId: ex.exerciseId || ex._id || null,
          name: ex.name || 'Untitled Exercise',
          muscleGroup: ex.muscleGroup || 'General',
          videoType: ex.videoType || 'none',
          videoUrl: ex.videoUrl || '',
          defaultRestSeconds:
            typeof ex.defaultRestSeconds === 'number'
              ? ex.defaultRestSeconds
              : null,
          wasSwapped: false,
          swappedFromName: null,
          isAddedMidSession: Boolean(ex.isAddedMidSession),
          note: '',
          sets: buildInitialSets(ex.previousSets),
        }));

        set({
          isActive: true,
          splitId,
          splitDayId,
          splitDayLabel,
          startedAt: Date.now(),
          activeExerciseIndex: 0,
          exercises: formattedExercises,
        });
      },

      setActiveExerciseIndex: (index) => set({ activeExerciseIndex: index }),

      addSet: (exerciseIndex, initialSet = null) =>
        set((state) => {
          const exercises = state.exercises.map((ex, idx) => {
            if (idx !== exerciseIndex) return ex;
            const lastSet = ex.sets[ex.sets.length - 1];
            const nextSet = {
              id: createClientId('set'),
              reps: initialSet?.reps ?? lastSet?.reps ?? '',
              weight: initialSet?.weight ?? lastSet?.weight ?? '',
              done: false,
            };
            return { ...ex, sets: [...ex.sets, nextSet] };
          });
          return { exercises };
        }),

      updateSet: (exerciseIndex, setIndex, patch) =>
        set((state) => {
          const exercises = state.exercises.map((ex, idx) => {
            if (idx !== exerciseIndex) return ex;
            const sets = ex.sets.map((s, sIdx) =>
              sIdx === setIndex ? { ...s, ...patch } : s
            );
            return { ...ex, sets };
          });
          return { exercises };
        }),

      toggleSetDone: (exerciseIndex, setIndex) =>
        set((state) => {
          const exercises = state.exercises.map((ex, idx) => {
            if (idx !== exerciseIndex) return ex;
            const sets = ex.sets.map((s, sIdx) =>
              sIdx === setIndex ? { ...s, done: !s.done } : s
            );
            return { ...ex, sets };
          });
          return { exercises };
        }),

      removeSet: (exerciseIndex, setIndex) =>
        set((state) => {
          const exercises = state.exercises.map((ex, idx) => {
            if (idx !== exerciseIndex) return ex;
            const sets = ex.sets.filter((_, sIdx) => sIdx !== setIndex);
            return {
              ...ex,
              sets: sets.length > 0 ? sets : buildInitialSets(),
            };
          });
          return { exercises };
        }),

      updateExerciseNote: (exerciseIndex, note) =>
        set((state) => {
          const exercises = state.exercises.map((ex, idx) =>
            idx === exerciseIndex ? { ...ex, note } : ex
          );
          return { exercises };
        }),

      updateExerciseRestTimer: (exerciseIndex, defaultRestSeconds) =>
        set((state) => {
          const exercises = state.exercises.map((ex, idx) =>
            idx === exerciseIndex ? { ...ex, defaultRestSeconds } : ex
          );
          return { exercises };
        }),

      swapExercise: (exerciseIndex, replacementExercise, previousSets = []) =>
        set((state) => {
          const exercises = state.exercises.map((ex, idx) => {
            if (idx !== exerciseIndex) return ex;
            const originalName = ex.wasSwapped ? ex.swappedFromName : ex.name;
            return {
              ...ex,
              exerciseId:
                replacementExercise.exerciseId ||
                replacementExercise._id ||
                null,
              name: replacementExercise.name || 'Swapped Exercise',
              muscleGroup: replacementExercise.muscleGroup || ex.muscleGroup,
              videoType: replacementExercise.videoType || 'none',
              videoUrl: replacementExercise.videoUrl || '',
              defaultRestSeconds:
                typeof replacementExercise.defaultRestSeconds === 'number'
                  ? replacementExercise.defaultRestSeconds
                  : null,
              wasSwapped: true,
              swappedFromName: originalName,
              note: '',
              sets: buildInitialSets(previousSets),
            };
          });
          return { exercises };
        }),

      addExerciseMidWorkout: (exercise, previousSets = []) =>
        set((state) => {
          const nextExercise = {
            id: createClientId('ex'),
            exerciseId: exercise.exerciseId || exercise._id || null,
            name: exercise.name || 'Added Exercise',
            muscleGroup: exercise.muscleGroup || 'General',
            videoType: exercise.videoType || 'none',
            videoUrl: exercise.videoUrl || '',
            defaultRestSeconds:
              typeof exercise.defaultRestSeconds === 'number'
                ? exercise.defaultRestSeconds
                : null,
            wasSwapped: false,
            swappedFromName: null,
            isAddedMidSession: true,
            note: '',
            sets: buildInitialSets(previousSets),
          };
          return {
            exercises: [...state.exercises, nextExercise],
          };
        }),

      removeExerciseMidWorkout: (exerciseIndex) =>
        set((state) => {
          const target = state.exercises[exerciseIndex];
          if (!target || !target.isAddedMidSession) return state;

          const exercises = state.exercises.filter(
            (_, idx) => idx !== exerciseIndex
          );
          const maxValidIndex = Math.max(0, exercises.length - 1);
          const activeExerciseIndex = Math.min(
            state.activeExerciseIndex,
            maxValidIndex
          );

          return {
            exercises,
            activeExerciseIndex,
            draft: state.draft
              ? { ...state.draft, exercises }
              : state.draft,
          };
        }),

      clearDraft: () => set({ ...initialDraftState }),
    }),
    {
      name: STORAGE_KEY,
      storage: createJSONStorage(() => localStorage),
      onRehydrateStorage: () => (state) => {
        if (state) {
          state.checkExpiration();
        }
      },
    }
  )
);

export default useWorkoutStore;
