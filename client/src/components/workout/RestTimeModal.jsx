import { useState, useEffect } from 'react';
import { Clock, X, Play, Check } from 'lucide-react';

export default function RestTimeModal({
  isOpen,
  onClose,
  initialSeconds = 0,
  title = 'Set Rest Timer',
  subtitle = 'Enter manual minutes and seconds',
  confirmLabel = 'Save Timer',
  mode = 'save', // 'save' | 'start'
  onConfirm,
}) {
  const [minutes, setMinutes] = useState('00');
  const [seconds, setSeconds] = useState('00');
  const [error, setError] = useState('');

  useEffect(() => {
    if (!isOpen) return;
    const safeTotal = Math.max(0, Number(initialSeconds) || 0);
    const mins = Math.floor(safeTotal / 60);
    const secs = safeTotal % 60;
    setMinutes(mins > 0 ? String(mins) : '');
    setSeconds(secs > 0 ? String(secs).padStart(2, '0') : '');
    setError('');
  }, [isOpen, initialSeconds]);

  if (!isOpen) return null;

  const sanitizeDigits = (val) => val.replace(/\D/g, '').slice(0, 2);

  const handleSubmit = (e) => {
    e.preventDefault();
    const parsedMin = parseInt(minutes || '0', 10);
    const parsedSec = parseInt(seconds || '0', 10);

    if (Number.isNaN(parsedMin) || Number.isNaN(parsedSec)) {
      setError('Enter valid numbers for minutes and seconds.');
      return;
    }

    if (parsedSec > 59) {
      setError('Seconds must be between 00 and 59.');
      return;
    }

    const totalSeconds = parsedMin * 60 + parsedSec;

    if (mode === 'start' && totalSeconds <= 0) {
      setError('Enter a duration greater than 00:00.');
      return;
    }

    onConfirm(totalSeconds);
    onClose();
  };

  const handleClear = () => {
    onConfirm(0);
    onClose();
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-[#060608]/80 backdrop-blur-md p-0 sm:p-4"
      onClick={onClose}
    >
      <div
        className="relative w-full max-w-sm overflow-hidden rounded-t-3xl sm:rounded-2xl bg-gradient-to-b from-[#1A1C22] to-[#13141A] border border-[#282B36] pxs-sheen p-5 pb-safe shadow-[0_24px_64px_rgba(0,0,0,0.85)]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Top Accent Telemetry Rail */}
        <div
          className="pointer-events-none absolute inset-x-0 top-0 z-10 h-[2px]"
          style={{
            background:
              'linear-gradient(90deg, transparent 0%, var(--pxs-accent) 50%, transparent 100%)',
            boxShadow: '0 0 14px rgba(var(--pxs-accent-rgb), 0.6)',
          }}
        />
        <div className="pointer-events-none absolute inset-x-0 top-0 h-24 bg-[radial-gradient(rgba(255,255,255,0.045)_1px,transparent_1px)] [background-size:14px_14px] [mask-image:linear-gradient(to_bottom,black,transparent)]" />
        <div
          className="pointer-events-none absolute -top-12 -left-10 h-32 w-32 rounded-full opacity-[0.18] blur-3xl"
          style={{ backgroundColor: 'var(--pxs-accent)' }}
        />

        <div className="relative z-[1] flex items-start justify-between gap-3 mb-5">
          <div className="flex items-center gap-3 min-w-0">
            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-pxs-accent/15 border border-pxs-accent/35 pxs-sheen text-pxs-accent">
              <Clock className="h-5 w-5" />
            </div>
            <div className="min-w-0">
              <h3 className="text-base font-bold tracking-tight text-white">
                {title}
              </h3>
              <p className="text-xs text-[#9CA3AF]">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1E2028] hover:bg-[#242732] border border-[#2C303D] hover:border-[#3A3F50] pxs-sheen text-[#9CA3AF] hover:text-white active:scale-[0.98] transition"
            aria-label="Close rest timer modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="relative z-[1] space-y-4 pb-1 sm:pb-0">
          <div className="rounded-2xl bg-[#0F1015] border border-[#252833] px-4 py-4">
            <div className="flex items-center justify-center gap-3">
              <div className="flex flex-col items-center">
                <label
                  htmlFor="rest-minutes"
                  className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF] mb-2"
                >
                  Min
                </label>
                <input
                  id="rest-minutes"
                  type="text"
                  inputMode="numeric"
                  placeholder="00"
                  value={minutes}
                  onChange={(e) => {
                    setMinutes(sanitizeDigits(e.target.value));
                    setError('');
                  }}
                  className="w-24 rounded-xl bg-[#1E2028] border border-[#2E3240] px-3 py-3 text-center text-3xl font-mono font-extrabold tabular-nums text-white placeholder-[#4B5563] hover:border-[#3B4052] focus:border-pxs-accent focus:bg-[#22252F] focus:outline-none transition"
                />
              </div>

              <span className="mt-6 text-3xl font-mono font-bold text-[#6B7280]">
                :
              </span>

              <div className="flex flex-col items-center">
                <label
                  htmlFor="rest-seconds"
                  className="font-mono text-[10px] font-semibold uppercase tracking-[0.14em] text-[#9CA3AF] mb-2"
                >
                  Sec
                </label>
                <input
                  id="rest-seconds"
                  type="text"
                  inputMode="numeric"
                  placeholder="00"
                  value={seconds}
                  onChange={(e) => {
                    setSeconds(sanitizeDigits(e.target.value));
                    setError('');
                  }}
                  className="w-24 rounded-xl bg-[#1E2028] border border-[#2E3240] px-3 py-3 text-center text-3xl font-mono font-extrabold tabular-nums text-white placeholder-[#4B5563] hover:border-[#3B4052] focus:border-pxs-accent focus:bg-[#22252F] focus:outline-none transition"
                />
              </div>
            </div>
          </div>

          {error && (
            <p className="rounded-xl bg-[#EF4444]/10 border border-[#EF4444]/30 px-3 py-2 text-center text-xs text-[#EF4444]">
              {error}
            </p>
          )}

          <div className="flex items-center gap-2.5 pt-1">
            {mode === 'save' && initialSeconds > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="min-h-[48px] rounded-xl bg-[#0F1015] hover:bg-[#1E2028] border border-[#282B36] hover:border-[#3A3F50] px-4 font-mono text-[10px] font-semibold uppercase tracking-[0.12em] text-[#9CA3AF] hover:text-white active:scale-[0.98] transition"
              >
                Disable
              </button>
            )}

            <button
              type="submit"
              className="flex flex-1 min-h-[48px] items-center justify-center gap-2 rounded-xl bg-pxs-accent hover:brightness-110 px-4 text-sm font-semibold text-white shadow-[0_8px_24px_rgba(var(--pxs-accent-rgb),0.28),inset_0_1px_0_rgba(255,255,255,0.2)] active:scale-[0.98] transition"
            >
              {mode === 'start' ? (
                <Play className="h-4 w-4 fill-current" />
              ) : (
                <Check className="h-4 w-4" />
              )}
              <span>{confirmLabel}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
