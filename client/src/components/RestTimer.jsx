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
      <div className="fixed bottom-[calc(5.75rem+env(safe-area-inset-bottom,0px))] right-4 z-40">
        <div
          className={`flex items-center gap-2 rounded-full bg-[#14161D]/95 backdrop-blur-md border pl-3.5 pr-1.5 py-1.5 pxs-sheen shadow-[0_14px_36px_rgba(0,0,0,0.75)] ${
            isRunning
              ? 'border-pxs-accent/45 shadow-[0_14px_36px_rgba(0,0,0,0.75),0_0_20px_rgba(var(--pxs-accent-rgb),0.18)]'
              : 'border-[#F59E0B]/45'
          }`}
        >
          <button
            type="button"
            onClick={handleExpand}
            className="flex min-h-[34px] items-center gap-2 text-left active:scale-[0.97] transition"
            aria-label="Expand rest timer"
          >
            <span
              className={`h-2 w-2 rounded-full ${
                isRunning
                  ? 'bg-pxs-accent animate-pulse shadow-[0_0_8px_rgba(var(--pxs-accent-rgb),0.8)]'
                  : 'bg-[#F59E0B]'
              }`}
            />
            <Timer
              className={`h-4 w-4 ${
                isRunning ? 'text-pxs-accent' : 'text-[#F59E0B]'
              }`}
            />
            <span className="font-mono text-sm font-bold tabular-nums text-white">
              {formatClock(remainingSeconds)}
            </span>
          </button>

          <button
            type="button"
            onClick={handleStop}
            className="flex h-8 w-8 items-center justify-center rounded-full bg-[#1E2028] border border-[#2C303D] text-[#9CA3AF] hover:border-[#EF4444]/40 hover:bg-[#EF4444]/12 hover:text-[#EF4444] active:scale-[0.94] transition"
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
    durationSeconds > 0
      ? Math.min(1, Math.max(0, remainingSeconds / durationSeconds))
      : 0;
  const radius = 104;
  const circumference = 2 * Math.PI * radius;
  const strokeDashoffset = circumference * (1 - progressRatio);

  return (
    <>
      <div className="fixed inset-0 z-50 flex flex-col justify-between overflow-hidden bg-[#060608] text-white px-5 py-6 pb-safe">
        {/* Subtle Telemetry Background Atmosphere */}
        <div className="pointer-events-none absolute inset-x-0 top-0 h-44 bg-[radial-gradient(rgba(255,255,255,0.04)_1px,transparent_1px)] [background-size:16px_16px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div
          className="pointer-events-none absolute left-1/2 top-1/2 h-72 w-72 -translate-x-1/2 -translate-y-1/2 rounded-full opacity-[0.14] blur-3xl transition-colors duration-300"
          style={{
            backgroundColor: isRunning ? 'var(--pxs-accent)' : '#F59E0B',
          }}
        />

        {/* Top Bar */}
        <div className="relative z-[1] mx-auto flex w-full max-w-md items-center justify-between">
          <button
            type="button"
            onClick={handleMinimize}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#171920] hover:bg-[#1E212B] border border-[#252833] hover:border-[#34394A] pxs-sheen px-3.5 text-xs font-semibold text-white active:scale-[0.98] transition"
          >
            <ArrowLeft className="h-4 w-4 text-[#9CA3AF]" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={() => setEditModalOpen(true)}
            className="inline-flex min-h-[44px] items-center gap-1.5 rounded-xl bg-[#171920] hover:bg-[#1E212B] border border-[#252833] hover:border-[#34394A] pxs-sheen px-3.5 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF] hover:text-white active:scale-[0.98] transition"
          >
            <SlidersHorizontal className="h-3.5 w-3.5 text-pxs-accent" />
            <span>Edit Time</span>
          </button>
        </div>

        {/* Center Countdown Ring */}
        <div className="relative z-[1] flex flex-col items-center justify-center my-auto">
          <p className="font-mono text-[10px] font-semibold uppercase tracking-[0.16em] text-[#9CA3AF] mb-4">
            {label || 'Rest Timer'}
          </p>

          <div className="relative flex h-64 w-64 items-center justify-center">
            <svg className="h-full w-full -rotate-90" viewBox="0 0 240 240">
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke="#1E2028"
                strokeWidth="10"
              />
              <circle
                cx="120"
                cy="120"
                r={radius}
                fill="none"
                stroke={isRunning ? 'var(--pxs-accent)' : '#F59E0B'}
                strokeWidth="10"
                strokeLinecap="round"
                strokeDasharray={circumference}
                strokeDashoffset={strokeDashoffset}
                style={{
                  filter: isRunning
                    ? 'drop-shadow(0 0 10px rgba(var(--pxs-accent-rgb), 0.55))'
                    : 'drop-shadow(0 0 10px rgba(245, 158, 11, 0.45))',
                }}
                className="transition-[stroke-dashoffset] duration-200 ease-linear"
              />
            </svg>

            <div className="absolute inset-0 flex flex-col items-center justify-center">
              <span className="font-mono text-6xl font-extrabold tracking-tight tabular-nums text-white">
                {formatClock(remainingSeconds)}
              </span>
              <span
                className={`mt-3 inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 font-mono text-[10px] font-semibold uppercase tracking-[0.14em] ${
                  isRunning
                    ? 'bg-pxs-accent/12 border-pxs-accent/35 text-pxs-accent'
                    : 'bg-[#F59E0B]/15 border-[#F59E0B]/35 text-[#F59E0B]'
                }`}
              >
                <span
                  className={`h-1.5 w-1.5 rounded-full ${
                    isRunning ? 'bg-pxs-accent animate-pulse' : 'bg-[#F59E0B]'
                  }`}
                />
                {isRunning ? 'Resting' : 'Paused'}
              </span>
            </div>
          </div>
        </div>

        {/* Bottom Controls */}
        <div className="relative z-[1] mx-auto w-full max-w-md space-y-3 pb-4">
          <div className="grid grid-cols-3 gap-3">
            <button
              type="button"
              onClick={handleReset}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#171920] hover:bg-[#1E212B] border border-[#252833] hover:border-[#34394A] pxs-sheen py-4 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#D1D5DB] hover:text-white active:scale-[0.97] transition"
            >
              <RotateCcw className="h-5 w-5 text-[#9CA3AF]" />
              <span>Reset</span>
            </button>

            <button
              type="button"
              onClick={handlePauseResume}
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-pxs-accent hover:brightness-110 py-4 font-mono text-[10px] font-bold uppercase tracking-[0.12em] text-white shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.32),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.97] transition"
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
              className="flex flex-col items-center justify-center gap-1.5 rounded-2xl bg-[#EF4444]/10 hover:bg-[#EF4444]/16 border border-[#EF4444]/30 hover:border-[#EF4444]/50 pxs-sheen py-4 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#EF4444] active:scale-[0.97] transition"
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
