import { useEffect, useRef, useState } from 'react';
import {
  Pause,
  Play,
  RotateCcw,
  Square,
  ArrowLeft,
  Timer,
  SlidersHorizontal,
} from 'lucide-react';
import useTimerStore from '../store/useTimerStore';
import RestTimeModal from './workout/RestTimeModal';

const formatClock = (totalSeconds) => {
  const safe = Math.max(0, Math.ceil(totalSeconds || 0));
  const mins = Math.floor(safe / 60);
  const secs = safe % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
};

const playFallbackBeep = () => {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(880, ctx.currentTime);
    gain.gain.setValueAtTime(0.2, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.6);
    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.6);
  } catch {
    // Ignore audio context restrictions
  }
};

export default function RestTimer() {
  const isRunning = useTimerStore((s) => s.isRunning);
  const isExpanded = useTimerStore((s) => s.isExpanded);
  const durationSeconds = useTimerStore((s) => s.durationSeconds);
  const remainingSeconds = useTimerStore((s) => s.remainingSeconds);
  const endTime = useTimerStore((s) => s.endTime);
  const label = useTimerStore((s) => s.label);

  const [editModalOpen, setEditModalOpen] = useState(false);
  const chimePlayedRef = useRef(false);

  const playEndChime = () => {
    try {
      const audio = new Audio('/sounds/chime.mp3');
      audio.play().catch(() => {
        playFallbackBeep();
      });
    } catch {
      playFallbackBeep();
    }
  };

  // Accurate timestamp-based countdown (survives screen lock & background tabs)
  useEffect(() => {
    if (!isRunning || !endTime) return;
    chimePlayedRef.current = false;

    const syncRemaining = () => {
      const diffMs = endTime - Date.now();
      const nextRemaining = Math.max(0, Math.ceil(diffMs / 1000));

      if (nextRemaining <= 0) {
        if (!chimePlayedRef.current) {
          chimePlayedRef.current = true;
          playEndChime();
        }
        const store = useTimerStore.getState();
        if (typeof store.stopTimer === 'function') {
          store.stopTimer();
        } else {
          useTimerStore.setState({
            isRunning: false,
            isExpanded: false,
            remainingSeconds: 0,
            endTime: null,
          });
        }
      } else {
        useTimerStore.setState({ remainingSeconds: nextRemaining });
      }
    };

    syncRemaining();
    const intervalId = setInterval(syncRemaining, 250);
    const handleVisibility = () => {
      if (document.visibilityState === 'visible') {
        syncRemaining();
      }
    };

    document.addEventListener('visibilitychange', handleVisibility);
    return () => {
      clearInterval(intervalId);
      document.removeEventListener('visibilitychange', handleVisibility);
    };
  }, [isRunning, endTime]);

  const hasActiveSession = isRunning || remainingSeconds > 0;
  if (!hasActiveSession && !isExpanded) return null;

  const handlePauseResume = () => {
    const store = useTimerStore.getState();
    if (isRunning) {
      if (typeof store.pauseTimer === 'function') {
        store.pauseTimer();
      } else {
        const left = endTime
          ? Math.max(0, Math.ceil((endTime - Date.now()) / 1000))
          : remainingSeconds;
        useTimerStore.setState({
          isRunning: false,
          remainingSeconds: left,
          endTime: null,
        });
      }
    } else if (remainingSeconds > 0) {
      if (typeof store.resumeTimer === 'function') {
        store.resumeTimer();
      } else {
        useTimerStore.setState({
          isRunning: true,
          endTime: Date.now() + remainingSeconds * 1000,
        });
      }
    }
  };

  const handleReset = () => {
    const targetDuration = durationSeconds > 0 ? durationSeconds : remainingSeconds;
    if (!targetDuration) return;
    const store = useTimerStore.getState();
    if (typeof store.resetTimer === 'function') {
      store.resetTimer();
    } else {
      useTimerStore.setState({
        isRunning: true,
        remainingSeconds: targetDuration,
        endTime: Date.now() + targetDuration * 1000,
      });
    }
  };

  const handleStop = () => {
    const store = useTimerStore.getState();
    if (typeof store.stopTimer === 'function') {
      store.stopTimer();
    } else {
      useTimerStore.setState({
        isRunning: false,
        isExpanded: false,
        remainingSeconds: 0,
        endTime: null,
      });
    }
  };

  const handleMinimize = () => {
    const store = useTimerStore.getState();
    if (typeof store.setExpanded === 'function') {
      store.setExpanded(false);
    } else {
      useTimerStore.setState({ isExpanded: false });
    }
  };

  const handleExpand = () => {
    const store = useTimerStore.getState();
    if (typeof store.setExpanded === 'function') {
      store.setExpanded(true);
    } else {
      useTimerStore.setState({ isExpanded: true });
    }
  };

  const handleStartNewDuration = (secs) => {
    if (!secs || secs <= 0) return;
    const store = useTimerStore.getState();
    if (typeof store.startTimer === 'function') {
      store.startTimer(secs, label || 'Rest Timer');
    } else {
      useTimerStore.setState({
        isRunning: true,
        isExpanded: true,
        durationSeconds: secs,
        remainingSeconds: secs,
        endTime: Date.now() + secs * 1000,
      });
    }
  };

  // Minimized Floating Pill above <BottomNav />
  if (!isExpanded) {
    return (
      <div className="fixed bottom-24 right-4 z-40">
        <div className="flex items-center gap-2 rounded-full bg-[#1E1E1E] border border-[#007BFF]/60 pl-3.5 pr-2 py-2 shadow-xl shadow-black/60">
          <button
            type="button"
            onClick={handleExpand}
            className="flex items-center gap-2 text-left"
            aria-label="Expand rest timer"
          >
            <span
              className={`h-2.5 w-2.5 rounded-full ${
                isRunning ? 'bg-[#007BFF] animate-pulse' : 'bg-amber-400'
              }`}
            />
            <Timer className="h-4 w-4 text-[#007BFF]" />
            <span className="font-mono text-sm font-bold text-white">
              {formatClock(remainingSeconds)}
            </span>
          </button>

          <button
            type="button"
            onClick={handleStop}
            className="flex h-7 w-7 items-center justify-center rounded-full bg-[#121212] text-[#9CA3AF] hover:text-red-400 transition-colors"
            aria-label="Stop rest timer"
          >
            <Square className="h-3 w-3 fill-current" />
          </button>
        </div>
      </div>
    );
  }

  // Full-Page Countdown View
  const progressRatio =
    durationSeconds > 0 ? Math.min(1, Math.max(0, remainingSeconds / durationSeconds)) : 0;
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <>
      <div className="fixed inset-0 z-50 flex flex-col justify-between bg-[#121212] text-white px-5 py-6">
        {/* Top Bar */}
        <div className="mx-auto flex w-full max-w-md items-center justify-between">
          <button
            type="button"
            onClick={handleMinimize}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] px-3.5 py-2 text-xs font-semibold text-white hover:border-[#007BFF] transition-colors"
          >
            <ArrowLeft className="h-4 w-4" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={() => setEditModalOpen(true)}
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#1E1E1E] border border-[#2A2A2A] px-3 py-2 text-xs font-medium text-[#9CA3AF] hover:text-white transition-colors"
          >
            <SlidersHorizontal className="h-3.5 w-3.5" />
            <span>Edit Time</span>
          </button>
        </div>

        {/* Center Countdown Ring */}
        <div className="flex flex-col items-center justify-center my-auto">
          <p className="text-xs uppercase tracking-widest text-[#9CA3AF] mb-2">
            {label || 'Rest Timer'}
          </p>

          <div className="relative flex h-64 w-64 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 240 240">
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="#2A2A2A"
                strokeWidth="10"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="#007BFF"
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                className="transition-[stroke-dashoffset] duration-200 ease-linear"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-6xl font-bold tracking-tight text-white">
                {formatClock(remainingSeconds)}
              </span>
              <span className="mt-2 text-xs font-medium text-[#9CA3AF]">
                {isRunning ? 'Resting...' : 'Paused'}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="mx-auto w-full max-w-md space-y-3 pb-4">
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] py-4 text-xs font-semibold text-white hover:border-[#3A3A3A] transition-colors"
            >
              <RotateCcw className="h-5 w-5 text-[#9CA3AF]" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={handlePauseResume}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#007BFF] py-4 text-xs font-bold text-white shadow-lg shadow-[#007BFF]/25 hover:bg-[#0069D9] transition-colors"
            >
              {isRunning ? (
                <>
                  <Pause className="h-5 w-5 fill-current" />
                  <span>Pause</span>
                </>
              ) : (
                <>
                  <Play className="h-5 w-5 fill-current" />
                  <span>Resume</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleStop}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] py-4 text-xs font-semibold text-red-400 hover:border-red-500/40 transition-colors"
            >
              <Square className="h-5 w-5 fill-current" />
              <span>Stop</span>
            </button>
          </div>
        </div>
      </div>

      <RestTimeModal
        isOpen={editModalOpen}
        onClose={() => setEditModalOpen(false)}
        initialSeconds={durationSeconds || remainingSeconds}
        title="Change Rest Duration"
        subtitle="Enter manual minutes and seconds"
        confirmLabel="Start New Timer"
        mode="start"
        onConfirm={handleStartNewDuration}
      />
    </>
  );
}
