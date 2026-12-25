import { create } from 'zustand';

let tickIntervalId = null;

function clearTickInterval() {
  if (tickIntervalId !== null) {
    clearInterval(tickIntervalId);
    tickIntervalId = null;
  }
}

function playFallbackTone() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.18, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.65);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.65);
  } catch {
    // Ignore audio context restrictions when device is muted or locked
  }
}

function playEndChime(chimeUrl) {
  try {
    const audio = new Audio(chimeUrl);
    audio.volume = 1.0;
    const playPromise = audio.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch(() => {
        playFallbackTone();
      });
    }
  } catch {
    playFallbackTone();
  }
}

export const useTimerStore = create((set, get) => ({
  isRunning: false,
  isPaused: false,
  isExpanded: false,
  durationSeconds: 0,
  remainingSeconds: 0,
  endTime: null,
  chimeUrl: '/sounds/chime.mp3',

  startTimer: (seconds, { expand = true } = {}) => {
    const safeSeconds = Math.max(1, Math.floor(Number(seconds) || 0));
    if (!safeSeconds) return;

    clearTickInterval();
    const endTime = Date.now() + safeSeconds * 1000;

    set({
      isRunning: true,
      isPaused: false,
      isExpanded: expand,
      durationSeconds: safeSeconds,
      remainingSeconds: safeSeconds,
      endTime,
    });

    tickIntervalId = setInterval(() => {
      get().tick();
    }, 250);
  },

  tick: () => {
    const { isRunning, endTime, chimeUrl } = get();
    if (!isRunning || !endTime) return;

    const msLeft = endTime - Date.now();
    if (msLeft <= 0) {
      clearTickInterval();
      set({
        isRunning: false,
        isPaused: false,
        remainingSeconds: 0,
        endTime: null,
      });
      playEndChime(chimeUrl);
      return;
    }

    const nextRemaining = Math.ceil(msLeft / 1000);
    if (nextRemaining !== get().remainingSeconds) {
      set({ remainingSeconds: nextRemaining });
    }
  },

  pauseTimer: () => {
    const { isRunning, endTime } = get();
    if (!isRunning) return;

    clearTickInterval();
    const remaining = endTime
      ? Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
      : get().remainingSeconds;

    set({
      isRunning: false,
      isPaused: true,
      remainingSeconds: remaining,
      endTime: null,
    });
  },

  resumeTimer: () => {
    const { isPaused, remainingSeconds } = get();
    if (!isPaused || remainingSeconds <= 0) return;

    clearTickInterval();
    const endTime = Date.now() + remainingSeconds * 1000;

    set({
      isRunning: true,
      isPaused: false,
      endTime,
    });

    tickIntervalId = setInterval(() => {
      get().tick();
    }, 250);
  },

  resetTimer: () => {
    const { durationSeconds } = get();
    clearTickInterval();
    set({
      isRunning: false,
      isPaused: durationSeconds > 0,
      remainingSeconds: durationSeconds,
      endTime: null,
    });
  },

  stopTimer: () => {
    clearTickInterval();
    set({
      isRunning: false,
      isPaused: false,
      isExpanded: false,
      durationSeconds: 0,
      remainingSeconds: 0,
      endTime: null,
    });
  },

  setExpanded: (expanded) => set({ isExpanded: Boolean(expanded) }),

  setChimeUrl: (url) => {
    if (typeof url === 'string' && url.trim()) {
      set({ chimeUrl: url.trim() });
    }
  },

  syncFromClock: () => {
    const { isRunning, endTime } = get();
    if (isRunning && endTime) {
      get().tick();
    }
  },
}));

export default useTimerStore
