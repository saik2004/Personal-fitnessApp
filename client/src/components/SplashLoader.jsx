import { useEffect, useState } from 'react';
import AppLoader from './AppLoader';

export default function SplashLoader({
  isReady = false,
  appName = 'IRONLOG',
  minDurationMs = 700,
}) {
  const [minElapsed, setMinElapsed] = useState(false);
  const [shouldRender, setShouldRender] = useState(true);

  useEffect(() => {
    const timer = setTimeout(() => {
      setMinElapsed(true);
    }, minDurationMs);

    return () => clearTimeout(timer);
  }, [minDurationMs]);

  const isFadingOut = isReady && minElapsed;

  useEffect(() => {
    if (!isFadingOut) return undefined;

    const unmountTimer = setTimeout(() => {
      setShouldRender(false);
    }, 320);

    return () => clearTimeout(unmountTimer);
  }, [isFadingOut]);

  if (!shouldRender) return null;

  return (
    <div
      className={`fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#121212] transition-opacity duration-300 ${
        isFadingOut ? 'opacity-0 pointer-events-none' : 'opacity-100'
      }`}
    >
      <div className="flex flex-col items-center">
        <div className="flex items-center gap-2 mb-4" aria-hidden="true">
          <span className="w-1.5 h-8 rounded-full bg-[#007BFF]" />
          <span className="w-1.5 h-11 rounded-full bg-[#007BFF]" />
          <span className="w-1.5 h-8 rounded-full bg-[#007BFF]" />
        </div>

        <h1 className="text-2xl font-bold tracking-[0.22em] text-white">
          {appName}
        </h1>
        <p className="mt-1.5 text-xs tracking-widest uppercase text-[#9CA3AF]">
          Personal Fitness Tracker
        </p>

        <div className="mt-8">
          <AppLoader size="sm" />
        </div>
      </div>
    </div>
  );
}
