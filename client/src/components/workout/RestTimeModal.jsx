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
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-sm rounded-2xl bg-[#1E1E1E] border border-[#2A2A2A] p-5 shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-start justify-between gap-3 mb-4">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#007BFF]/15 text-[#007BFF]">
              <Clock className="h-5 w-5" />
            </div>
            <div>
              <h3 className="text-base font-semibold text-white">{title}</h3>
              <p className="text-xs text-[#9CA3AF]">{subtitle}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-[#9CA3AF] hover:bg-[#2A2A2A] hover:text-white transition-colors"
            aria-label="Close rest timer modal"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center justify-center gap-3 py-2">
            <div className="flex flex-col items-center">
              <label
                htmlFor="rest-minutes"
                className="text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-1.5"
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
                className="w-24 rounded-xl bg-[#121212] border border-[#2A2A2A] px-3 py-3 text-center text-3xl font-mono font-bold text-white placeholder-[#4B5563] focus:border-[#007BFF] focus:outline-none"
              />
            </div>

            <span className="mt-5 text-3xl font-mono font-bold text-[#9CA3AF]">:</span>

            <div className="flex flex-col items-center">
              <label
                htmlFor="rest-seconds"
                className="text-[11px] uppercase tracking-wider text-[#9CA3AF] mb-1.5"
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
                className="w-24 rounded-xl bg-[#121212] border border-[#2A2A2A] px-3 py-3 text-center text-3xl font-mono font-bold text-white placeholder-[#4B5563] focus:border-[#007BFF] focus:outline-none"
              />
            </div>
          </div>

          {error && (
            <p className="text-center text-xs text-red-400">{error}</p>
          )}

          <div className="flex items-center gap-2 pt-1">
            {mode === 'save' && initialSeconds > 0 && (
              <button
                type="button"
                onClick={handleClear}
                className="rounded-xl border border-[#2A2A2A] bg-[#121212] px-3.5 py-3 text-xs font-medium text-[#9CA3AF] hover:text-white transition-colors"
              >
                Disable
              </button>
            )}

            <button
              type="submit"
              className="flex flex-1 items-center justify-center gap-2 rounded-xl bg-[#007BFF] px-4 py-3 text-sm font-semibold text-white hover:bg-[#0069D9] active:scale-[0.99] transition-all"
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
